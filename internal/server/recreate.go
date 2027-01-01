// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/db"
	"podnest/internal/handlers/sites"
	"podnest/internal/logger"
	"podnest/internal/models"
	"podnest/internal/modules"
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
	varnish, err := db.GetAllConfigsByType(s.cfg.DB, models.ConfigVarnish)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not load site image requirements")
		return
	}
	refreshGlobals := r.URL.Query().Get("refresh-globals") == "true"
	var refs []string
	if refreshGlobals {
		refs = append(refs, models.ImgSFTP, models.ImgFail2Ban)
	}
	blocked := make(map[int64]error)
	for _, site := range all {
		if modules.TypeModule(site.SiteType).HasPod() {
			if err := db.ResolveActiveRuntime(s.cfg.DB, site); err != nil {
				blocked[site.ID] = err
				continue
			}
			refs = append(refs, modules.SiteImages(site, varnish[site.ID])...)
		}
	}
	// protect prepared images throughout the bulk recreation
	release := sync.OnceFunc(s.podman.HoldImages())
	defer release()

	// prep the images
	prepared, err := s.podman.PrepareImages(s.ctx, refs)
	if err != nil {
		logger.Error("recreate: prepare images: %v", err)
		apiutil.ErrorMsg(w, http.StatusServiceUnavailable, err.Error())
		return
	}
	handler := s.siteHandler()
	handler.PreparedImages = prepared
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

		if err := blocked[site.ID]; err != nil {
			results = append(results, RecreateResult{Name: site.Name, Error: err.Error()})
			failed = true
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
	if !failed && refreshGlobals {
		if err := s.refreshGlobalImages(prepared[models.ImgSFTP], prepared[models.ImgFail2Ban]); err != nil {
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

	// release prepared images before attempting cleanup
	release()

	// prune dangling images only after a successful bulk recreation
	if !failed {
		ctx, cancel := context.WithTimeout(s.ctx, 2*time.Minute)
		defer cancel()

		if _, err := s.podman.PruneImages(ctx); err != nil {
			logger.Warn("recreate: image prune failed: %v", err)
		}
	}

	// return the results
	apiutil.JSON(w, http.StatusOK, results)
}

// pruneImages handles dangling image cleanup requested by the local pdnctl command.
func (s *Server) pruneImages(w http.ResponseWriter, r *http.Request) {
	if !s.checkRecreateReadiness(w) {
		return
	}

	ctx, cancel := context.WithTimeout(s.ctx, 2*time.Minute)
	defer cancel()

	if _, err := s.podman.PruneImages(ctx); err != nil {
		logger.Warn("image cleanup: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// refreshGlobalImages
func (s *Server) refreshGlobalImages(sftpImage, fail2banImage string) error {
	s.globalServicesMu.Lock()
	defer s.globalServicesMu.Unlock()
	ctx, cancel := context.WithTimeout(s.ctx, 2*time.Minute)
	defer cancel()
	if err := s.sftp.RefreshImage(ctx, sftpImage); err != nil {
		return fmt.Errorf("refresh SFTP: %w", err)
	}
	if err := s.fail2ban.RefreshImage(ctx, fail2banImage); err != nil {
		return fmt.Errorf("refresh Fail2Ban: %w", err)
	}
	return waitForSFTP(ctx, s.cfg.HostGateway)
}
