// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package stats

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"
	"time"

	"podnest/internal/logger"
)

type trafficCounts struct {
	hours     [24]StatusBreakdown
	status    StatusBreakdown
	bandwidth int64
	rankings  trafficRankings
}

func (counts *StatusBreakdown) addCode(code int) {
	switch {
	case code >= 200 && code < 300:
		counts.S2xx++
	case code >= 300 && code < 400:
		counts.S3xx++
	case code >= 400 && code < 500:
		counts.S4xx++
	case code >= 500:
		counts.S5xx++
	}
}

func (counts *StatusBreakdown) merge(other StatusBreakdown) {
	counts.S2xx += other.S2xx
	counts.S3xx += other.S3xx
	counts.S4xx += other.S4xx
	counts.S5xx += other.S5xx
}

func (counts *trafficCounts) merge(ctx context.Context, other *trafficCounts) error {
	counts.status.merge(other.status)
	counts.bandwidth += other.bandwidth
	for i, hour := range other.hours {
		counts.hours[i].merge(hour)
	}
	for kind, values := range other.rankings.values {
		for key, n := range values {
			if err := counts.rankings.add(ctx, kind, key, n, true); err != nil {
				return err
			}
		}
	}
	return nil
}

func (counts *trafficCounts) stats(ctx context.Context, window time.Time, includeHosts bool) (*TrafficStats, error) {
	rankings, err := counts.rankings.top(ctx)
	if err != nil {
		return nil, err
	}
	stats := &TrafficStats{
		HitsPerHour: make([]HourBucket, len(counts.hours)),
		StatusCodes: counts.status, TotalBandwidth: counts.bandwidth,
		TopIPs: rankings[rankIP], TopUAs: rankings[rankAgent],
	}
	start := window.Truncate(time.Hour).Add(-23 * time.Hour)
	for i, hour := range counts.hours {
		stats.HitsPerHour[i] = HourBucket{
			Hour: start.Add(time.Duration(i) * time.Hour).Format(time.RFC3339),
			S2xx: hour.S2xx, S3xx: hour.S3xx, S4xx: hour.S4xx, S5xx: hour.S5xx,
		}
	}
	if includeHosts {
		stats.TopSites = rankings[rankHost]
	}
	return stats, nil
}

func loadTrafficStats(ctx context.Context, scope string, sources []trafficSource, includeHosts bool) (*TrafficStats, error) {
	window := time.Now().UTC().Truncate(cacheTTL)
	key := trafficCacheKey{window: window, scope: scope}
	if !includeHosts {
		key.source = sources[0]
	}
	return globalCache.load(ctx, key, func(ctx context.Context) (*TrafficStats, int, error) {
		total := &trafficCounts{}
		defer total.rankings.close()
		complete := true
		var files []trafficSource
		for _, source := range sources {
			files = append(files, trafficLogFiles(source, window.Add(-24*time.Hour))...)
		}
		for _, source := range files {
			if err := ctx.Err(); err != nil {
				return nil, 0, err
			}
			sourceKey := trafficCacheKey{window: window, source: source}
			counts, err := sourceCache.load(ctx, sourceKey, func(ctx context.Context) (*trafficCounts, int, error) {
				counts := &trafficCounts{}
				err := scanTrafficSource(ctx, source, window, counts, false)
				if errors.Is(err, errRankingBudget) {
					return nil, 0, err
				}
				return counts, 1024 + counts.rankings.bytes, err
			})
			if errors.Is(err, errRankingBudget) {
				// A source too large for a reusable snapshot is scanned directly
				// into the scope's disk-backed accumulator.
				err = scanTrafficSource(ctx, source, window, total, true)
				counts = nil
				if total.rankings.err != nil {
					return nil, 0, fmt.Errorf("spill traffic rankings: %w", total.rankings.err)
				}
			}
			if err != nil {
				if ctx.Err() != nil {
					return nil, 0, ctx.Err()
				}
				complete = false
				logger.Error("stats: traffic parse %s: %v", source.path, err)
			}
			if counts == nil {
				continue
			}
			if len(files) == 1 {
				size := 0
				if !complete {
					size = -1
				}
				stats, err := counts.stats(ctx, window, includeHosts)
				return stats, size, err
			}
			if err := total.merge(ctx, counts); err != nil {
				return nil, 0, fmt.Errorf("merge traffic rankings: %w", err)
			}
		}
		size := 0
		if !complete {
			size = -1
		}
		stats, err := total.stats(ctx, window, includeHosts)
		return stats, size, err
	})
}

// scanTrafficSource reads into private counters before publishing an immutable snapshot.
func scanTrafficSource(ctx context.Context, src trafficSource, window time.Time, counts *trafficCounts, allowSpill bool) error {
	cutoff := window.Add(-24 * time.Hour)
	firstHour := window.Truncate(time.Hour).Add(-23 * time.Hour)
	f, err := os.Open(src.path)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	defer f.Close()

	// skip past everything older than the window before scanning
	if err := seekToCutoff(ctx, f, cutoff); err != nil {
		if ctx.Err() != nil {
			return err
		}
		logger.Debug("scanTrafficSource: seek failed on %s, scanning from start: %v", src.path, err)
		if _, serr := f.Seek(0, io.SeekStart); serr != nil {
			return serr
		}
	}

	scanner := bufio.NewScanner(f)

	scanned := 0
	for scanner.Scan() {
		scanned++
		if scanned&8191 == 0 {
			if err := ctx.Err(); err != nil {
				return err
			}
		}
		line := scanner.Text()
		if line == "" {
			continue
		}

		fields := strings.Fields(line)
		// format: timestamp method host path status bytes duration clientIP "ua"
		// minimum 8 fields; WAF lines begin with a WAF action, not a timestamp
		if len(fields) < 8 {
			continue
		}

		// skip WAF log lines — they don't start with an RFC3339 timestamp
		ts, err := time.Parse(time.RFC3339, fields[0])
		if err != nil {
			continue
		}

		// skip PodNest-blocked requests — they carry a trailing "reason=" token
		// after the quoted UA; only non-blocked traffic counts toward stats
		if last := fields[len(fields)-1]; strings.HasPrefix(last, "reason=") && !strings.HasSuffix(last, "\"") {
			continue
		}

		host := fields[2]

		// skip static asset requests
		if isStaticAsset(fields[3]) {
			continue
		}

		statusCode, err := strconv.Atoi(fields[4])
		if err != nil {
			continue
		}
		bytes, err := strconv.ParseInt(fields[5], 10, 64)
		if err != nil {
			continue
		}

		clientIP := fields[7]
		ua := ""
		if len(fields) >= 9 {
			// ua field is quoted; join remaining fields and strip quotes
			raw := strings.Join(fields[8:], " ")
			ua = strings.Trim(raw, "\"")
		}

		// skip anything outside the 24h window
		if !ts.After(cutoff) {
			continue
		}

		counts.bandwidth += bytes
		if err := counts.rankings.add(ctx, rankIP, clientIP, 1, allowSpill); err != nil {
			return err
		}
		if ua != "" {
			if err := counts.rankings.add(ctx, rankAgent, ua, 1, allowSpill); err != nil {
				return err
			}
		}
		if src.siteID != 0 {
			if err := counts.rankings.add(ctx, rankHost, host, 1, allowSpill); err != nil {
				return err
			}
		}

		counts.status.addCode(statusCode)
		slot := int(ts.UTC().Truncate(time.Hour).Sub(firstHour) / time.Hour)
		if slot >= 0 && slot < len(counts.hours) {
			counts.hours[slot].addCode(statusCode)
		}

	}
	return scanner.Err()
}
