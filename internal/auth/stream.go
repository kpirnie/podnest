// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package auth

import (
	"context"
	"database/sql"
	"net/http"
	"time"

	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/models"
)

// WatchSiteStream cancels a site stream and closes its connection when access
// ends, including when an idle stream has no data to send.
func WatchSiteStream(database *sql.DB, r *http.Request, site *models.Site, closeConn func() error) (context.Context, context.CancelFunc) {
	const interval = 5 * time.Second

	ctx, cancel := context.WithCancel(r.Context())
	context.AfterFunc(ctx, func() { _ = closeConn() })

	// Recheck against the database without extending the session. Match the
	// site name as well as its ID because the stream uses name-based resources.
	sessionID := SessionFromRequest(r)
	allowed := func() bool {
		check, stop := context.WithTimeout(ctx, interval)
		defer stop()
		ok, err := db.SessionCanAccessSite(check, database, sessionID, site.ID, site.Name)
		if err != nil && ctx.Err() == nil {
			logger.Warn("site stream: access check failed for site %d: %v", site.ID, err)
		}
		return err == nil && ok
	}

	if !allowed() {
		cancel()
		return ctx, cancel
	}

	go func() {
		defer cancel()
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if !allowed() {
					return
				}
			}
		}
	}()
	return ctx, cancel
}
