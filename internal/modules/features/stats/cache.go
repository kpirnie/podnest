// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package stats

import (
	"context"
	"sync"
	"time"
)

const cacheTTL = 60 * time.Second

// Cap retained per-log counters while allowing oversized scans to remain exact.
const trafficSourceCacheBytes = 32 << 20

type trafficCacheKey struct {
	window time.Time
	scope  string
	source trafficSource
}

type trafficCache[T any] struct {
	mu      sync.Mutex
	entries map[trafficCacheKey]trafficCacheEntry[T]
	pending map[trafficCacheKey]*trafficScan[T]
	window  time.Time
	bytes   int
	limit   int
}

type trafficCacheEntry[T any] struct {
	data T
	size int
}

type trafficScan[T any] struct {
	done chan struct{}
	data T
	err  error
}

func newTrafficCache[T any](limit int) *trafficCache[T] {
	return &trafficCache[T]{
		entries: make(map[trafficCacheKey]trafficCacheEntry[T]),
		pending: make(map[trafficCacheKey]*trafficScan[T]),
		limit:   limit,
	}
}

var globalCache = newTrafficCache[*TrafficStats](0)
var sourceCache = newTrafficCache[*trafficCounts](trafficSourceCacheBytes)

// load returns the current snapshot or joins an in-flight calculation of it.
// A negative size indicates a usable partial result that must not be cached.
func (c *trafficCache[T]) load(ctx context.Context, key trafficCacheKey, compute func(context.Context) (T, int, error)) (T, error) {
	c.mu.Lock()
	window := time.Now().UTC().Truncate(cacheTTL)
	if window.After(c.window) {
		clear(c.entries)
		c.bytes = 0
		c.window = window
	}
	if entry, ok := c.entries[key]; ok {
		c.mu.Unlock()
		return entry.data, nil
	}
	scan := c.pending[key]
	if scan == nil {
		scan = &trafficScan[T]{done: make(chan struct{})}
		c.pending[key] = scan
		// Each waiter can leave independently. Bound the shared scan's lifetime.
		scanCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), cacheTTL)
		go func() {
			defer cancel()
			data, size, err := compute(scanCtx)
			if err == nil {
				err = scanCtx.Err()
			}
			c.mu.Lock()
			defer c.mu.Unlock()
			scan.data, scan.err = data, err
			if c.pending[key] == scan {
				if err == nil && size >= 0 && key.window.Equal(c.window) &&
					(c.limit == 0 || size <= c.limit-c.bytes) {
					c.entries[key] = trafficCacheEntry[T]{data: data, size: size}
					c.bytes += size
				}
				delete(c.pending, key)
			}
			close(scan.done)
		}()
	}
	c.mu.Unlock()

	select {
	case <-ctx.Done():
		var zero T
		return zero, ctx.Err()
	case <-scan.done:
		return scan.data, scan.err
	}
}

// evictSite discards per-site snapshots and prevents an older flight from
// repopulating them. Dashboard keys already reflect the current site set.
func (c *trafficCache[T]) evictSite(siteID int64) {
	c.mu.Lock()
	defer c.mu.Unlock()
	for key, entry := range c.entries {
		if key.source.siteID == siteID {
			delete(c.entries, key)
			c.bytes -= entry.size
		}
	}
	for key := range c.pending {
		if key.source.siteID == siteID {
			delete(c.pending, key)
		}
	}
}
