// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"sync"
	"time"

	"podnest/internal/models"
	"podnest/internal/podman"
)

// PodHealth holds health states for all containers in a pod.
type PodHealth struct {
	Containers []models.ContainerHealth
	UpdatedAt  time.Time
}

// statsCache is the shared in-memory store for container states and resource stats.
// States come from the pod state watcher and stats from the background poller;
// both are read by the WebSocket handler and resource watcher.
type statsCache struct {
	mu             sync.RWMutex
	health         map[string]PodHealth              // keyed by pod name
	podOf          map[string]string                 // container name → pod name
	stats          map[string][]podman.ContainerStat // keyed by pod name
	statsSampledAt time.Time

	// changed is closed and replaced on every state update, waking streams
	changed chan struct{}
}

// newStatsCache returns an initialised statsCache.
func newStatsCache() *statsCache {
	return &statsCache{
		health:  make(map[string]PodHealth),
		podOf:   make(map[string]string),
		stats:   make(map[string][]podman.ContainerStat),
		changed: make(chan struct{}),
	}
}

// setStates replaces every pod's container states in one swap, so pods that
// no longer exist drop out, and rebuilds the container-to-pod index.
func (c *statsCache) setStates(states map[string][]models.ContainerHealth) {
	health := make(map[string]PodHealth, len(states))
	podOf := make(map[string]string)
	now := time.Now()
	for pod, containers := range states {
		health[pod] = PodHealth{Containers: containers, UpdatedAt: now}
		for _, ct := range containers {
			podOf[ct.Name] = pod
		}
	}

	c.mu.Lock()
	c.health = health
	c.podOf = podOf
	close(c.changed)
	c.changed = make(chan struct{})
	c.mu.Unlock()
}

// podFor returns the pod a container belongs to.
func (c *statsCache) podFor(container string) (string, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	pod, ok := c.podOf[container]
	return pod, ok
}

// getHealth returns the last-known health state for a pod.
func (c *statsCache) getHealth(podName string) (PodHealth, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	h, ok := c.health[podName]
	return h, ok
}

// setAllStats replaces the stats for every pod in one swap, so stopped pods
// stop counting toward host usage.
func (c *statsCache) setAllStats(stats map[string][]podman.ContainerStat, sampledAt time.Time) {
	c.mu.Lock()
	c.stats = stats
	c.statsSampledAt = sampledAt
	c.mu.Unlock()
}

// getStats returns the last-known resource stats for a pod.
func (c *statsCache) getStats(podName string) ([]podman.ContainerStat, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	s, ok := c.stats[podName]
	return s, ok
}

// freshStats returns a snapshot for resource decisions when it is recent enough.
func (c *statsCache) freshStats(maxAge time.Duration) map[string][]podman.ContainerStat {
	c.mu.RLock()
	defer c.mu.RUnlock()
	if c.statsSampledAt.IsZero() || time.Since(c.statsSampledAt) > maxAge {
		return nil
	}
	out := make(map[string][]podman.ContainerStat, len(c.stats))
	for k, v := range c.stats {
		out[k] = v
	}
	return out
}

// ContainerHealthWatch returns a pod's container states along with a channel
// that is closed the next time the states are replaced.
// Used to satisfy the health.HealthCache interface in the handler package.
func (c *statsCache) ContainerHealthWatch(podName string) ([]models.ContainerHealth, <-chan struct{}) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.health[podName].Containers, c.changed
}
