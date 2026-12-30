// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package db

import (
	"context"
	"database/sql"
	"time"

	"podnest/internal/logger"
	"podnest/internal/models"
)

// CreateSession inserts a new session token
func CreateSession(db *sql.DB, s *models.Session) error {

	// create a new session record with the provided ID, user ID, and expiry time
	_, err := db.Exec(`
    INSERT INTO kppn_sessions (id, uid, expires_at, csrf_token)
    VALUES (?, ?, ?, ?)`,
		hashToken(s.ID), s.UID, s.ExpiresAt.UTC(), s.CSRFToken,
	)
	if err != nil {
		logger.Error("Failed to create session: %v", err)
	}

	// log the creation of the session for debugging purposes
	logger.Debug("Created session for user %d", s.UID)
	return err
}

// CreatePasswordSession issues a session only if the credentials just checked
// are still current when the session is written.
func CreatePasswordSession(database *sql.DB, session *models.Session, passwordHash string) error {
	res, err := database.Exec(`INSERT INTO kppn_sessions (id, uid, expires_at, csrf_token)
		SELECT ?, id, ?, ? FROM kppn_users
		WHERE id=? AND pword=? AND totp_enabled=0 AND blocked=0`,
		hashToken(session.ID), session.ExpiresAt.UTC(), session.CSRFToken, session.UID, passwordHash)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err == nil && n != 1 {
		return sql.ErrNoRows
	}
	return err
}

// GetSession retrieves a session by token, returns nil if not found or expired
func GetSession(db *sql.DB, id string) (*models.Session, error) {

	// setup a new Session struct to hold the retrieved session data
	s := &models.Session{}

	// query the database for a session matching the provided ID that has not yet expired
	err := db.QueryRow(`
		SELECT uid, expires_at, csrf_token
		FROM kppn_sessions
		WHERE id = ? AND expires_at > datetime('now')`, hashToken(id),
	).Scan(&s.UID, &s.ExpiresAt, &s.CSRFToken)

	// carry the raw token back rather than the stored hash, so callers that
	// round-trip s.ID into ExtendSession or DeleteSession hash it once, not twice
	s.ID = id

	// handle the case where no session was found or it has expired
	if err == sql.ErrNoRows {
		logger.Debug("session not found or expired")
		return nil, nil
	}
	if err != nil {
		logger.Error("Failed to retrieve session: %v", err)
		return nil, err
	}

	// log the successful retrieval of the session for debugging purposes
	logger.Debug("Retrieved session for user %d", s.UID)
	return s, err
}

// SessionCanAccessSite checks the current session and site grant in one snapshot.
func SessionCanAccessSite(ctx context.Context, database *sql.DB, sessionID string, siteID int64, siteName string) (bool, error) {
	var allowed bool
	err := database.QueryRowContext(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM kppn_sessions AS session
			JOIN kppn_users AS user ON user.id = session.uid
			JOIN kppn_sites AS site ON site.id = ? AND site.name = ?
			WHERE session.id = ? AND session.expires_at > datetime('now') AND user.blocked = 0
				AND (user.role = ? OR site.uid = user.id OR EXISTS (
					SELECT 1 FROM kppn_site_managers WHERE site_id = site.id AND uid = user.id
				))
		)`, siteID, siteName, hashToken(sessionID), models.RoleAdmin).Scan(&allowed)
	return allowed, err
}

// DeleteSession removes a session by token (logout)
func DeleteSession(db *sql.DB, id string) error {

	// execute a delete statement to remove the session with the specified ID from the database
	_, err := db.Exec(`DELETE FROM kppn_sessions WHERE id = ?`, hashToken(id))
	if err != nil {
		logger.Error("Failed to delete session: %v", err)
		return err
	}

	// log the successful deletion of the session for debugging purposes
	logger.Debug("Deleted session")
	return err
}

// DeleteExpiredSessions purges all expired sessions — call periodically
func DeleteExpiredSessions(db *sql.DB) error {

	// execute a delete statement to remove all sessions from the database that have an expiry time less than or equal to the current time
	_, err := db.Exec(`DELETE FROM kppn_sessions WHERE expires_at <= datetime('now')`)
	if err != nil {
		logger.Error("Failed to delete expired sessions: %v", err)
		return err
	}

	// log the successful deletion of expired sessions for debugging purposes
	logger.Debug("Deleted expired sessions")
	return err
}

// DeleteUserSessions removes all sessions for a given user (force logout)
func DeleteUserSessions(db *sql.DB, uid int64) error {

	// execute a delete statement to remove all sessions from the database that are associated with the specified user ID
	_, err := db.Exec(`DELETE FROM kppn_sessions WHERE uid = ?`, uid)
	if err != nil {
		logger.Error("Failed to delete user sessions: %v", err)
		return err
	}

	// log the successful deletion of the user's sessions for debugging purposes
	logger.Debug("Deleted sessions for user %d", uid)
	return err
}

// ExtendSession pushes the expiry forward from now
func ExtendSession(db *sql.DB, id string, duration time.Duration) error {

	// execute an update statement to set the expiry time of the session with the specified ID to the current time plus the provided duration
	_, err := db.Exec(`
		UPDATE kppn_sessions SET expires_at = ? WHERE id = ?`,
		time.Now().UTC().Add(duration), hashToken(id),
	)
	if err != nil {
		logger.Error("Failed to extend session: %v", err)
		return err
	}

	// log the successful extension of the session for debugging purposes
	logger.Debug("Extended session")
	return err
}
