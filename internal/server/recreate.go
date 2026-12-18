// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"bufio"
	"context"
	"fmt"
	"net"
	"net/http"
	"strconv"
	"strings"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/db"
	"podnest/internal/handlers/sites"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/modules"
	"podnest/internal/sftp"
)

func (s *Server) siteHandler() *sites.Handler {
	return &sites.Handler{
		DB: s.cfg.DB, AppPath: s.cfg.AppPath, HostAppPath: s.cfg.HostAppPath,
		PodmanSock: s.cfg.PodmanSock, Podman: s.podman, PodmanClient: s.podman,
		WPUpdate: s.wpupdate, SFTP: s.sftp, Proxy: s.proxy, Backup: s.backup,
		StartupReady: s.siteMutationsReady,
	}
}

func (s *Server) siteMutationsReady() bool {
	return s.panelReady.Load() && s.siteStartupReady.Load() && s.ctx.Err() == nil
}

// RecreateResult reports the outcome of one site in a local recreation request.
type RecreateResult struct {
	Name   string `json:"name"`
	Status string `json:"status,omitempty"`
	Error  string `json:"error,omitempty"`
}

func (s *Server) checkRecreateReadiness(w http.ResponseWriter) bool {
	active, err := s.backup.InDRRecovery()
	switch {
	case err != nil:
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not read initial recovery status")
	case active:
		apiutil.ErrorMsg(w, http.StatusConflict, "complete initial recovery before recreating sites")
	case !s.siteMutationsReady():
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "PodNest is still restoring site state")
	default:
		return true
	}
	return false
}

func (s *Server) recreateReadiness(w http.ResponseWriter, _ *http.Request) {
	if s.checkRecreateReadiness(w) {
		w.WriteHeader(http.StatusNoContent)
	}
}

func (s *Server) recreateAllSites(w http.ResponseWriter, r *http.Request) {
	if !s.checkRecreateReadiness(w) {
		return
	}
	if !s.recreateBusy.CompareAndSwap(false, true) {
		apiutil.ErrorMsg(w, http.StatusConflict, "a bulk site recreation is already running")
		return
	}
	defer s.recreateBusy.Store(false)

	all, err := db.GetAllSites(s.cfg.DB)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not list sites")
		return
	}
	handler := s.siteHandler()
	results := make([]RecreateResult, 0, len(all))
	failed := false
	for _, site := range all {
		if s.ctx.Err() != nil {
			apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "PodNest stopped before recreating every site")
			return
		}
		if !modules.TypeModule(site.SiteType).HasPod() {
			continue
		}

		logger.Info("recreating site %s", site.Name)
		status, err := handler.RecreateSite(s.ctx, site.ID, nil)
		result := RecreateResult{Name: site.Name, Status: status}
		if err != nil {
			logger.Error("recreate %s failed: %v", site.Name, err)
			result.Error = err.Error()
			failed = true
		}
		results = append(results, result)
	}
	if s.ctx.Err() != nil {
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, "PodNest stopped during site recreation")
		return
	}
	if !failed && r.URL.Query().Get("refresh-globals") == "true" {
		if err := s.refreshGlobalImages(); err != nil {
			logger.Error("upgrade globals: %v", err)
			apiutil.ErrorMsg(w, http.StatusServiceUnavailable, err.Error())
			return
		}
	}
	if !failed && r.URL.Query().Get("cleanup") == "true" {
		ctx, cancel := context.WithTimeout(s.ctx, time.Minute)
		defer cancel()
		if err := s.malware.CleanupExitedScanner(ctx); err != nil {
			logger.Warn("recreate: scanner cleanup failed after site recreation: %v", err)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "sites recreated but scanner cleanup failed")
			return
		}
	}
	apiutil.JSON(w, http.StatusOK, results)
}

func (s *Server) refreshGlobalImages() error {
	ctx, cancel := context.WithTimeout(s.ctx, 2*time.Minute)
	defer cancel()
	sftpImage, err := s.podman.LocalImageID(ctx, models.ImgSFTP)
	if err != nil {
		return err
	}
	fail2banImage, err := s.podman.LocalImageID(ctx, models.ImgFail2Ban)
	if err != nil {
		return err
	}
	if err := s.sftp.RefreshImage(ctx, sftpImage); err != nil {
		return fmt.Errorf("refresh SFTP: %w", err)
	}
	if err := s.fail2ban.RefreshImage(ctx, fail2banImage); err != nil {
		return fmt.Errorf("refresh Fail2Ban: %w", err)
	}

	address := net.JoinHostPort(s.cfg.HostGateway, strconv.Itoa(sftp.GlobalPort))
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	for {
		dialer := net.Dialer{Timeout: time.Second}
		conn, err := dialer.DialContext(ctx, "tcp", address)
		if err == nil {
			_ = conn.SetReadDeadline(time.Now().Add(time.Second))
			banner, err := bufio.NewReaderSize(conn, 256).ReadSlice('\n')
			conn.Close()
			if err == nil && strings.HasPrefix(string(banner), "SSH-2.0-") {
				return nil
			}
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("SFTP did not present an SSH banner: %w", ctx.Err())
		case <-ticker.C:
		}
	}
}
