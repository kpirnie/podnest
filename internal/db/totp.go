// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package db

import (
	"database/sql"
	"strings"
	"time"

	"podnest/internal/logger"
	"podnest/internal/models"

	"golang.org/x/crypto/bcrypt"
)

// CreateTOTPPending inserts a short-lived pending token for the TOTP login step.
func CreateTOTPPending(database *sql.DB, token string, user *models.User, ttl time.Duration) error {
	expires := time.Now().UTC().Add(ttl)
	res, err := database.Exec(`INSERT INTO kppn_totp_pending (token, uid, expires_at)
		SELECT ?, id, ? FROM kppn_users WHERE id=? AND pword=? AND totp_secret=?
		AND totp_enabled=1 AND blocked=0`, hashToken(token), expires, user.ID, user.PWord, user.TOTPSecret)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err == nil && n != 1 {
		return sql.ErrNoRows
	}
	return err
}

// GetTOTPPending retrieves a non-expired pending token.
func GetTOTPPending(db *sql.DB, token string) (*models.TOTPPending, error) {
	p := &models.TOTPPending{}
	err := db.QueryRow(`SELECT uid, expires_at FROM kppn_totp_pending WHERE token=? AND expires_at > datetime('now')`,
		hashToken(token)).Scan(&p.UID, &p.ExpiresAt)

	// hand back the raw token, not the stored hash
	p.Token = token
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		logger.Error("GetTOTPPending: %v", err)
		return nil, err
	}
	return p, nil
}

// CompleteTOTPLogin consumes the pending token and issues a session together.
// A concurrent password or factor reset either revokes the new session or
// removes the pending token before this transaction can use it.
func CompleteTOTPLogin(database *sql.DB, token string, user *models.User, session *models.Session) (bool, error) {
	tx, err := database.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	res, err := tx.Exec(`DELETE FROM kppn_totp_pending
		WHERE token=? AND uid=? AND expires_at > datetime('now') AND EXISTS (
			SELECT 1 FROM kppn_users WHERE id=? AND pword=? AND totp_secret=?
			AND totp_enabled=1 AND blocked=0
		)`, hashToken(token), user.ID, user.ID, user.PWord, user.TOTPSecret)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	if err != nil || n != 1 {
		return false, err
	}
	if _, err := tx.Exec(`INSERT INTO kppn_sessions (id, uid, expires_at, csrf_token)
		VALUES (?, ?, ?, ?)`, hashToken(session.ID), user.ID, session.ExpiresAt.UTC(), session.CSRFToken); err != nil {
		return false, err
	}
	if err := tx.Commit(); err != nil {
		return false, err
	}
	return true, nil
}

// DeleteExpiredTOTPPendings purges stale pending records.
func DeleteExpiredTOTPPendings(db *sql.DB) error {
	_, err := db.Exec(`DELETE FROM kppn_totp_pending WHERE expires_at <= datetime('now')`)
	if err != nil {
		logger.Error("DeleteExpiredTOTPPendings: %v", err)
	}
	return err
}

// ConfirmTOTP consumes the verified counter and enables the unchanged pending
// secret only if all recovery codes can be installed in the same transaction.
func ConfirmTOTP(database *sql.DB, user *models.User, secret string, counter uint64, codes []string) (bool, error) {
	hashes := make([]string, 0, len(codes))
	for _, code := range codes {
		hash, err := bcrypt.GenerateFromPassword([]byte(strings.ToUpper(code)), 8)
		if err != nil {
			return false, err
		}
		hashes = append(hashes, string(hash))
	}

	tx, err := database.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()
	res, err := tx.Exec(`UPDATE kppn_users SET totp_enabled=1, totp_secret=?, totp_last_counter=?,
		updated=datetime('now') WHERE id=? AND totp_enabled=0 AND totp_secret=?
		AND totp_last_counter<? AND pword=? AND blocked=0`,
		secret, counter, user.ID, user.TOTPSecret, counter, user.PWord)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	if err != nil || n != 1 {
		return false, err
	}
	if err := clearTOTPRecovery(tx, user.ID); err != nil {
		return false, err
	}
	for _, hash := range hashes {
		if _, err := tx.Exec(`INSERT INTO kppn_totp_backup_codes (uid, code_hash) VALUES (?, ?)`, user.ID, hash); err != nil {
			return false, err
		}
	}
	if err := tx.Commit(); err != nil {
		return false, err
	}
	return true, nil
}

// UseBackupCode checks unused backup codes for the user, marks the matching one
// as used, and returns true. Returns false if no code matches.
func UseBackupCode(database *sql.DB, uid int64, code string) (bool, error) {
	rows, err := database.Query(`SELECT id, code_hash FROM kppn_totp_backup_codes WHERE uid=? AND used=0`, uid)
	if err != nil {
		return false, err
	}
	defer rows.Close()

	upper := strings.ToUpper(code)
	for rows.Next() {
		var id int64
		var hash string
		if err := rows.Scan(&id, &hash); err != nil {
			continue
		}
		if bcrypt.CompareHashAndPassword([]byte(hash), []byte(upper)) == nil {
			rows.Close()
			// guard on used=0 so concurrent requests with the same code can't
			// both consume it; only the caller whose UPDATE lands wins
			res, err := database.Exec(`UPDATE kppn_totp_backup_codes SET used=1 WHERE id=? AND used=0`, id)
			if err != nil {
				logger.Error("UseBackupCode: uid %d: %v", uid, err)
				return false, err
			}
			n, err := res.RowsAffected()
			if err != nil {
				logger.Error("UseBackupCode: uid %d: %v", uid, err)
				return false, err
			}
			return n == 1, nil
		}
	}
	if err := rows.Err(); err != nil {
		return false, err
	}
	return false, nil
}
