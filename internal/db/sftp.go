// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package db

import (
	"database/sql"
	"time"

	"podnest/internal/logger"
	"podnest/internal/models"
)

// CreateSFTPCred inserts a new SFTP credential record for a site
func CreateSFTPCred(db *sql.DB, c *models.SFTPCred) error {
	res, err := db.Exec(`
		INSERT INTO kppn_sftp_creds (site_id, username, password, uid)
		VALUES (?, ?, ?, ?)`,
		c.SiteID, c.Username, c.Password, c.UID,
	)
	if err != nil {
		logger.Error("CreateSFTPCred: %v", err)
		return err
	}
	c.ID, _ = res.LastInsertId()
	logger.Debug("SFTP cred created for site %d", c.SiteID)
	return nil
}

// GetSFTPCredBySite retrieves the SFTP credential for a site
func GetSFTPCredBySite(db *sql.DB, siteID int64) (*models.SFTPCred, error) {
	c := &models.SFTPCred{}
	err := db.QueryRow(`
		SELECT id, site_id, username, password, uid, created, updated
		FROM kppn_sftp_creds WHERE site_id = ?`, siteID,
	).Scan(&c.ID, &c.SiteID, &c.Username, &c.Password, &c.UID, &c.Created, &c.Updated)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		logger.Error("GetSFTPCredBySite: %v", err)
		return nil, err
	}
	return c, nil
}

// UpdateSFTPCredUsername repoints a site's SFTP credential at a new username
func UpdateSFTPCredUsername(db *sql.DB, siteID int64, username string) error {
	_, err := db.Exec(`
		UPDATE kppn_sftp_creds SET username = ?, updated = ?
		WHERE site_id = ?`, username, time.Now().UTC(), siteID,
	)
	if err != nil {
		logger.Error("UpdateSFTPCredUsername: %v", err)
		return err
	}
	logger.Debug("SFTP cred username updated for site %d", siteID)
	return nil
}

// ListSFTPCreds retrieves every SFTP credential record
func ListSFTPCreds(db *sql.DB) ([]*models.SFTPCred, error) {
	rows, err := db.Query(`
		SELECT id, site_id, username, password, uid, created, updated
		FROM kppn_sftp_creds ORDER BY site_id`)
	if err != nil {
		logger.Error("ListSFTPCreds: %v", err)
		return nil, err
	}
	defer rows.Close()

	var out []*models.SFTPCred
	for rows.Next() {
		c := &models.SFTPCred{}
		if err := rows.Scan(&c.ID, &c.SiteID, &c.Username, &c.Password, &c.UID, &c.Created, &c.Updated); err != nil {
			logger.Error("ListSFTPCreds scan: %v", err)
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

// UpdateSFTPPassword saves a rotation only if the resolved credential is unchanged.
func UpdateSFTPPassword(db *sql.DB, cred *models.SFTPCred, password string) error {
	res, err := db.Exec(`
		UPDATE kppn_sftp_creds SET password=?, updated=?
		WHERE site_id=? AND username=? AND password=?`,
		password, time.Now().UTC(), cred.SiteID, cred.Username, cred.Password,
	)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err == nil && n != 1 {
		return sql.ErrNoRows
	}
	return err
}

// DeleteSFTPCred removes the SFTP credential for a site
func DeleteSFTPCred(db *sql.DB, siteID int64) error {
	_, err := db.Exec(`DELETE FROM kppn_sftp_creds WHERE site_id=?`, siteID)
	if err != nil {
		logger.Error("DeleteSFTPCred: %v", err)
	}
	logger.Debug("SFTP cred deleted for site %d", siteID)
	return err
}
