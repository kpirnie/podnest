// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"mime"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/backup"
	"podnest/internal/db"
	"podnest/internal/logger"

	"github.com/gorilla/websocket"
)

const defaultDRSchedule = "0 4 * * *"

type drSettings struct {
	Disabled bool   `json:"disabled"`
	Schedule string `json:"schedule"`
}

type drStatus struct {
	Result       string                      `json:"result"`
	Started      time.Time                   `json:"started"`
	LastVerified time.Time                   `json:"last_verified"`
	Error        string                      `json:"error,omitempty"`
	SiteTotal    int                         `json:"site_total,omitempty"`
	Sites        []backup.DRSiteBackupStatus `json:"site_backups,omitempty"`
}

func (s *Server) drSettings() (drSettings, error) {
	settings := drSettings{Schedule: defaultDRSchedule}
	raw, err := db.GetSetting(s.cfg.DB, "dr_configuration")
	if err != nil || raw == "" {
		return settings, err
	}
	err = json.Unmarshal([]byte(raw), &settings)
	return settings, err
}

func (s *Server) drStatus() (drStatus, error) {
	var status drStatus
	raw, err := db.GetSetting(s.cfg.DB, "dr_status")
	if err == nil && raw != "" {
		err = json.Unmarshal([]byte(raw), &status)
	}
	return status, err
}

func (s *Server) writeDRStatus(status drStatus) error {
	raw, err := json.Marshal(status)
	if err != nil {
		return err
	}
	if err := db.SetSetting(s.cfg.DB, "dr_status", string(raw)); err != nil {
		return err
	}
	s.drStatusMu.Lock()
	if s.drChanged != nil {
		close(s.drChanged)
		s.drChanged = nil
	}
	s.drStatusMu.Unlock()
	return nil
}

func (s *Server) apiDisasterRecovery(w http.ResponseWriter, r *http.Request) {
	settings, err := s.drSettings()
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not read disaster recovery settings")
		return
	}
	status, err := s.drStatus()
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not read disaster recovery status")
		return
	}
	configured, enrolled, err := s.backup.DRReadiness(r.Context())
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not check disaster recovery readiness")
		return
	}
	apiutil.JSON(w, http.StatusOK, struct {
		drSettings
		drStatus
		S3Configured bool `json:"s3_configured"`
		KeyEnrolled  bool `json:"key_enrolled"`
	}{settings, status, configured, enrolled})
}

func (s *Server) apiSetDisasterRecovery(w http.ResponseWriter, r *http.Request) {
	var settings drSettings
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&settings); err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid disaster recovery configuration")
		return
	}
	settings.Schedule = strings.Join(strings.Fields(settings.Schedule), " ")
	if len(settings.Schedule) > 128 {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "disaster recovery schedule is too long")
		return
	}
	if _, err := backup.NextScheduledRun(settings.Schedule, time.Now()); err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "enter a valid five-field cron schedule")
		return
	}
	raw, err := json.Marshal(settings)
	if err != nil || db.SetSetting(s.cfg.DB, "dr_configuration", string(raw)) != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not save disaster recovery settings")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) apiRunDisasterRecovery(w http.ResponseWriter, r *http.Request) {
	select {
	case s.drRun <- struct{}{}:
		w.WriteHeader(http.StatusAccepted)
	default:
		apiutil.ErrorMsg(w, http.StatusConflict, "disaster recovery is busy")
	}
}

func (s *Server) disasterRecoveryWorker() {
	if status, err := s.drStatus(); err == nil && status.Result == "running" {
		status.Result = "failed"
		status.Error = "previous disaster recovery run was interrupted"
		s.finishDisasterRecovery(status)
	}
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	last := time.Now().Truncate(time.Minute)
	pending := false
	for {
		select {
		case <-s.ctx.Done():
			return
		case <-s.drRun:
			if published, _ := s.runDisasterRecovery(false); published {
				pending = false
				// The verified manual point satisfies schedule times through this run.
				last = time.Now().Truncate(time.Minute)
			}
		case tick := <-ticker.C:
			minute := tick.Truncate(time.Minute)
			if !minute.After(last) {
				continue
			}
			previous := last
			last = minute
			settings, err := s.drSettings()
			if err != nil {
				continue
			}
			if settings.Disabled {
				pending = false
				continue
			}
			if !pending {
				due, err := backup.NextScheduledRun(settings.Schedule, previous)
				pending = err == nil && !due.After(minute)
			}
			if !pending || s.restoreBusy.Load() {
				continue
			}
			configured, enrolled, err := s.backup.DRReadiness(s.ctx)
			if err != nil {
				continue
			}
			pending = false
			if configured && enrolled {
				_, pending = s.runDisasterRecovery(true)
			}
		}
	}
}

func (s *Server) runDisasterRecovery(scheduled bool) (published, deferred bool) {
	if s.ctx.Err() != nil {
		return false, false
	}
	status, err := s.drStatus()
	if err != nil {
		logger.Error("disaster recovery status: %v", err)
		return false, false
	}
	status.Result, status.Error, status.Started = "running", "", time.Now().UTC()
	status.Sites, status.SiteTotal = nil, 0

	ctx, cancel := context.WithTimeout(s.ctx, 12*time.Hour)
	defer cancel()
	siteIndex := make(map[int64]int)
	id, err := s.backup.SnapshotDisasterRecovery(ctx, func() error {
		return s.writeDRStatus(status)
	}, func(progress backup.DRSiteBackupStatus) {
		status.SiteTotal = progress.Total
		if index, ok := siteIndex[progress.ID]; ok {
			status.Sites[index] = progress
		} else {
			siteIndex[progress.ID] = len(status.Sites)
			status.Sites = append(status.Sites, progress)
		}
		if err := s.writeDRStatus(status); err != nil {
			logger.Error("write site disaster recovery progress: %v", err)
		}
	})
	if scheduled && errors.Is(err, backup.ErrDRStorageBusy) {
		return false, true
	}
	published = id != ""
	status.complete(published, err)
	s.finishDisasterRecovery(status)
	return published, false
}

// complete records published recovery points even when subsequent cleanup fails.
func (status *drStatus) complete(published bool, err error) {
	if published {
		status.LastVerified = time.Now().UTC()
	}
	switch {
	case err == nil:
		status.Result, status.Error = "succeeded", ""
	case published:
		status.Result, status.Error = "warning", err.Error()
	default:
		status.Result, status.Error = "failed", err.Error()
	}
}

func (s *Server) finishDisasterRecovery(status drStatus) {
	if err := s.writeDRStatus(status); err != nil {
		logger.Error("write disaster recovery result: %v", err)
	}
	var title, message string
	switch status.Result {
	case "failed":
		logger.Error("disaster recovery: %s", status.Error)
		title = "PodNest disaster recovery failed"
		message = "PodNest disaster recovery failed. Check the recovery status for details."
	case "warning":
		logger.Warn("disaster recovery: %s", status.Error)
		title = "PodNest recovery point published with warnings"
		message = "PodNest published a verified recovery point. Check the recovery status for cleanup details."
	default:
		return
	}
	hostname, _ := os.Hostname()
	s.notifyAdmins(title, fmt.Sprintf("Server: %s\n\n%s", hostname, status.Error), message)
}

func (s *Server) apiDRSiteArchives(w http.ResponseWriter, r *http.Request) {
	archives, err := s.backup.ListDRSiteArchives(r.Context())
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "could not read the latest recovery manifest")
		return
	}
	apiutil.JSON(w, http.StatusOK, archives)
}

type drDownloadWriter struct {
	http.ResponseWriter
	filename string
	started  bool
}

func (w *drDownloadWriter) ExportReady() {
	w.Header().Set("Content-Type", "application/gzip")
	w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": w.filename}))
	w.Header().Set("Cache-Control", "no-store")
	w.started = true
}

func (s *Server) apiDRDownload(w http.ResponseWriter, r *http.Request) {
	download := &drDownloadWriter{ResponseWriter: w, filename: "podnest-application.tar.gz"}
	var err error
	if raw := r.PathValue("site"); raw != "" {
		id, parseErr := strconv.ParseInt(raw, 10, 64)
		if parseErr != nil || id <= 0 {
			apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site ID")
			return
		}
		download.filename = fmt.Sprintf("podnest-site-%d.tar.gz", id)
		err = s.backup.ExportDRSite(r.Context(), id, download)
	} else {
		err = s.backup.ExportDRApplication(r.Context(), download)
	}
	if err != nil {
		logger.Warn("disaster recovery archive export: %v", err)
		if download.started {
			panic(http.ErrAbortHandler)
		}
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "the recovery archive could not be prepared")
	}
}

func (s *Server) apiEnrollDisasterRecovery(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Passphrase string `json:"passphrase"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&input); err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid recovery enrollment request")
		return
	}
	if !s.drEnrollMu.TryLock() {
		apiutil.ErrorMsg(w, http.StatusConflict, "recovery key enrollment is already running")
		return
	}
	defer s.drEnrollMu.Unlock()

	if _, err := s.backup.EnrollDRKey(r.Context(), input.Passphrase); err != nil {
		if errors.Is(err, backup.ErrDRPassphraseLength) || errors.Is(err, backup.ErrDRKeyUnlock) {
			apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
			return
		}
		logger.Warn("disaster recovery key enrollment failed: %v", err)
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "Could not enroll the recovery key. Check the S3 settings and server log.")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

var drProgressUpgrader websocket.Upgrader

func (s *Server) apiDRProgress(w http.ResponseWriter, r *http.Request) {
	conn, err := drProgressUpgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	const pongWait = 60 * time.Second
	conn.SetReadLimit(1024)
	_ = conn.SetReadDeadline(time.Now().Add(pongWait))
	conn.SetPongHandler(func(string) error {
		return conn.SetReadDeadline(time.Now().Add(pongWait))
	})
	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				return
			}
		}
	}()

	ping := time.NewTicker(25 * time.Second)
	defer ping.Stop()
	for {
		s.drStatusMu.Lock()
		if s.drChanged == nil {
			s.drChanged = make(chan struct{})
		}
		changed := s.drChanged
		s.drStatusMu.Unlock()
		status, err := s.drStatus()
		if err != nil {
			return
		}
		_ = conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
		if err := conn.WriteJSON(status); err != nil {
			return
		}
		select {
		case <-done:
			return
		case <-s.ctx.Done():
			return
		case <-changed:
		case <-ping.C:
			if err := conn.WriteControl(websocket.PingMessage, nil, time.Now().Add(10*time.Second)); err != nil {
				return
			}
		}
	}
}
