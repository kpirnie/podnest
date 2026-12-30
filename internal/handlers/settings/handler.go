// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package settings

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net"
	"net/http"
	"net/mail"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/auth"
	"podnest/internal/backup"
	"podnest/internal/db"
	"podnest/internal/handlers/domains"
	"podnest/internal/logger"
	"podnest/internal/models"
)

// SettingsProxy is the subset of proxy.Proxy consumed by this handler.
type SettingsProxy interface {
	SetAdminDomain(domain string)
	ObtainCert(domain string)
	WarmCaches(justTrustedProxies bool) error
}

// BackupRescheduler is the subset of backup.Manager consumed by this handler.
type BackupRescheduler interface {
	Reschedule(expr string)
}

// WarningProvider is the subset of the server resource state consumed by this handler.
type WarningProvider interface {
	GetWarning() *models.ResourceWarning
}

// Handler handles settings and trusted proxy management API routes.
type Handler struct {
	DB      *sql.DB
	Proxy   SettingsProxy
	Backup  BackupRescheduler
	Warning WarningProvider
}

// settingGroups maps each settings-page card to the keys it exports and imports.
var settingGroups = map[string][]string{
	"general": {
		"admin_domain",
		"resource_ram_reserve_gb", "resource_poll_interval",
		"resource_throttle_pct", "resource_webhook_url", "shutdown_job_timeout",
	},
	"backups": {
		"backup_retain_days", "backup_schedule",
		"s3_endpoint", "s3_bucket", "s3_region", "s3_access_key", "s3_secret_key",
	},
	"notifications": {
		"smtp_host", "smtp_port", "smtp_username", "smtp_password", "smtp_from", "smtp_tls",
		"aws_access_key", "aws_secret_key", "aws_region", "aws_sns_sender_id",
	},
	"malware": {
		"malware_retain_days", "malware_memory_mb", "malware_cpus",
	},
}

// malwareSettingBounds holds each malware setting's allowed range; the caps exist
// to protect the host, so a typo must not be able to lift or zero them
var malwareSettingBounds = map[string][2]float64{
	"malware_retain_days": {1, 3650},
	"malware_memory_mb":   {512, 65536},
	"malware_cpus":        {0.1, 64},
}

// RegisterRoutes mounts settings and trusted proxy routes onto api.
func (h *Handler) RegisterRoutes(api *http.ServeMux) {
	admin := func(fn http.HandlerFunc) http.Handler {
		return auth.RequireAPIAdmin(http.HandlerFunc(fn))
	}

	api.Handle("GET /settings/runtimes", admin(h.apiListRuntimes))
	api.Handle("POST /settings/runtimes/{family}", admin(h.apiAddRuntime))
	api.Handle("PUT /settings/runtimes/{family}/{id}", admin(h.apiUpdateRuntime))
	api.Handle("DELETE /settings/runtimes/{family}/{id}", admin(h.apiRemoveRuntime))
	api.Handle("GET /settings", admin(h.apiGetSettings))
	api.Handle("PUT /settings", admin(h.apiUpdateSettings))
	api.Handle("POST /settings/export", admin(h.apiExportSettings))
	api.Handle("POST /settings/import", admin(h.apiImportSettings))
	api.Handle("GET /settings/backup", admin(h.apiGetBackupSettings))
	api.Handle("PUT /settings/backup", admin(h.apiUpdateBackupSettings))
	api.Handle("GET /settings/trusted-proxies", admin(h.apiGetTrustedProxies))
	api.Handle("PUT /settings/trusted-proxies", admin(h.apiUpdateTrustedProxies))
	api.Handle("GET /settings/trusted-proxies/export", admin(h.apiExportTrustedProxies))
	api.Handle("POST /settings/trusted-proxies/import", admin(h.apiImportTrustedProxies))
	api.Handle("GET /settings/notifications", admin(h.apiGetNotificationSettings))
	api.Handle("PUT /settings/notifications", admin(h.apiUpdateNotificationSettings))
	api.Handle("GET /settings/resource-warning", admin(h.apiGetResourceWarning))
	api.Handle("GET /settings/resources", admin(h.apiGetResourceSettings))
	api.Handle("PUT /settings/resources", admin(h.apiUpdateResourceSettings))
	api.Handle("GET /settings/malware", admin(h.apiGetMalwareSettings))
	api.Handle("PUT /settings/malware", admin(h.apiUpdateMalwareSettings))
	api.Handle("GET /settings/malware/deep", admin(h.apiGetDeepMalwareSettings))
	api.Handle("PUT /settings/malware/deep", admin(h.apiUpdateDeepMalwareSettings))
}

func (h *Handler) apiGetSettings(w http.ResponseWriter, r *http.Request) {
	keys := []string{"admin_domain", "trusted_proxies_custom"}
	out := make(map[string]string, len(keys))
	for _, k := range keys {
		val, err := db.GetSetting(h.DB, k)
		if err != nil {
			logger.Error("apiGetSettings: failed to retrieve setting '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		out[k] = val
	}
	logger.Debug("retrieved settings")
	apiutil.JSON(w, http.StatusOK, out)
}

func (h *Handler) apiUpdateSettings(w http.ResponseWriter, r *http.Request) {
	var incoming map[string]string
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		logger.Error("apiUpdateSettings: failed to decode request body: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	allowed := map[string]bool{"admin_domain": true, "trusted_proxies_custom": true}
	for k, v := range incoming {
		if !allowed[k] {
			logger.Warn("apiUpdateSettings: rejected unknown setting key '%s'", k)
			continue
		}
		if err := db.SetSetting(h.DB, k, v); err != nil {
			logger.Error("apiUpdateSettings: failed to persist setting '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		h.applySettingLive(k, v)
	}

	logger.Debug("updated settings")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func migrationSettings(group string) ([]string, string, string) {
	if group != "" {
		return settingGroups[group], "settings:" + group, "podnest-settings-" + group + ".pnm"
	}
	var keys []string
	for _, groupKeys := range settingGroups {
		keys = append(keys, groupKeys...)
	}
	return keys, "settings", "podnest-settings.pnm"
}

func (h *Handler) apiExportSettings(w http.ResponseWriter, r *http.Request) {
	group := r.URL.Query().Get("group")
	keys, scope, filename := migrationSettings(group)
	if keys == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "unknown settings group")
		return
	}

	values, runtimes, err := db.ExportSettings(h.DB, keys, group == "")
	if err != nil {
		logger.Error("apiExportSettings: %v", err)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not read settings")
		return
	}
	if group == "" {
		catalog, err := json.Marshal(runtimes)
		if err != nil {
			runtimeSettingsError(w, err)
			return
		}
		values["runtimes"] = string(catalog)
	}

	apiutil.ExportMigration(w, r, filename, scope, values)
}

func (h *Handler) apiImportSettings(w http.ResponseWriter, r *http.Request) {
	group := r.URL.Query().Get("group")
	keys, scope, _ := migrationSettings(group)
	if keys == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "unknown settings group")
		return
	}

	values, err := apiutil.ImportMigration(w, r, scope)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
		return
	}
	var runtimes []models.Runtime
	if group == "" {
		runtimes, err = decodeRuntimeCatalog(values["runtimes"])
		if err != nil {
			apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
			return
		}
		delete(values, "runtimes")
	}
	for key, value := range values {
		if !slices.Contains(keys, key) {
			apiutil.ErrorMsg(w, http.StatusBadRequest, "migration package contains an unknown setting")
			return
		}
		if maskedSetting(value) {
			delete(values, key)
			continue
		}
		clean, err := validateImportedSetting(key, value)
		if err != nil {
			apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
			return
		}
		values[key] = clean
	}

	if err := db.ImportSettings(h.DB, values, runtimes); err != nil {
		if errors.Is(err, db.ErrRuntimeConflict) {
			apiutil.ErrorMsg(w, http.StatusConflict, err.Error())
			return
		}
		logger.Error("apiImportSettings: failed to persist settings: %v", err)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not save settings")
		return
	}
	for key, value := range values {
		h.applySettingLive(key, value)
	}

	logger.Debug("apiImportSettings: imported %d settings", len(values))
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func validateImportedSetting(key, value string) (string, error) {
	if value == "" {
		return value, nil
	}
	invalid := fmt.Errorf("invalid value for %s", key)
	if _, ok := malwareSettingBounds[key]; ok {
		return validateMalwareSetting(key, value)
	}

	switch key {
	case "admin_domain":
		domain, err := domains.NormalizeDomain(value)
		if err != nil {
			return "", invalid
		}
		return domain, nil
	case "backup_schedule":
		if _, err := backup.NextScheduledRun(value, time.Now()); err != nil {
			return "", invalid
		}
	case "resource_webhook_url", "s3_endpoint":
		endpoint, err := url.Parse(value)
		if err != nil || endpoint.Hostname() == "" || (endpoint.Scheme != "http" && endpoint.Scheme != "https") {
			return "", invalid
		}
	case "smtp_from":
		if _, err := mail.ParseAddress(value); err != nil {
			return "", invalid
		}
	case "smtp_tls":
		if value != "true" && value != "false" && value != "1" && value != "0" {
			return "", invalid
		}
	case "backup_retain_days", "resource_ram_reserve_gb", "resource_poll_interval", "resource_throttle_pct", "shutdown_job_timeout", "smtp_port":
		bounds := map[string][2]float64{
			"backup_retain_days": {1, 365}, "resource_ram_reserve_gb": {0.5, 64},
			"resource_poll_interval": {5, 300}, "resource_throttle_pct": {10, 90},
			"shutdown_job_timeout": {1, 60}, "smtp_port": {1, 65535},
		}[key]
		n, err := strconv.ParseFloat(value, 64)
		if err != nil || math.IsNaN(n) || n < bounds[0] || n > bounds[1] {
			return "", invalid
		}
		if key != "resource_ram_reserve_gb" && key != "resource_throttle_pct" {
			if _, err := strconv.Atoi(value); err != nil {
				return "", invalid
			}
		}
	default:
		if strings.ContainsAny(value, "\x00\r\n") {
			return "", invalid
		}
	}
	return value, nil
}

func (h *Handler) apiGetBackupSettings(w http.ResponseWriter, r *http.Request) {
	settings, err := db.GetAllSettings(h.DB)
	if err != nil {
		logger.Error("apiGetBackupSettings: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	keys := settingGroups["backups"]
	out := make(map[string]string, len(keys))
	for _, key := range keys {
		out[key] = settings[key]
	}
	maskSettings(out, "s3_access_key", "s3_secret_key")
	logger.Debug("apiGetBackupSettings: retrieved backup settings")
	apiutil.JSON(w, http.StatusOK, out)
}

func (h *Handler) apiUpdateBackupSettings(w http.ResponseWriter, r *http.Request) {
	var incoming map[string]string
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		logger.Error("apiUpdateBackupSettings: decode: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	allowed := settingGroups["backups"]
	values := make(map[string]string, len(allowed))
	for k, v := range incoming {
		if !slices.Contains(allowed, k) {
			logger.Warn("apiUpdateBackupSettings: rejected unknown key '%s'", k)
			continue
		}
		if (k == "s3_access_key" || k == "s3_secret_key") && maskedSetting(v) {
			continue
		}
		values[k] = v
	}
	if err := db.SetSettings(h.DB, values); err != nil {
		logger.Error("apiUpdateBackupSettings: persist settings: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	for k, v := range values {
		h.applySettingLive(k, v)
	}

	logger.Debug("apiUpdateBackupSettings: updated backup settings")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *Handler) apiGetTrustedProxies(w http.ResponseWriter, r *http.Request) {
	val, err := db.GetTrustedProxiesCustom(h.DB)
	if err != nil {
		logger.Error("apiGetTrustedProxies: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	apiutil.JSON(w, http.StatusOK, map[string]string{"trusted_proxies_custom": val})
}

func (h *Handler) apiUpdateTrustedProxies(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Value string `json:"trusted_proxies_custom"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		logger.Error("apiUpdateTrustedProxies: decode: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	for _, line := range strings.Split(body.Value, "\n") {
		cidr := strings.TrimSpace(line)
		if cidr == "" {
			continue
		}
		if _, _, err := net.ParseCIDR(cidr); err != nil {
			if net.ParseIP(cidr) == nil {
				apiutil.ErrorMsg(w, http.StatusBadRequest, fmt.Sprintf("invalid IP or CIDR: %s", cidr))
				return
			}
		}
	}

	if err := db.SetTrustedProxiesCustom(h.DB, body.Value); err != nil {
		logger.Error("apiUpdateTrustedProxies: persist: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	h.applySettingLive("trusted_proxies_custom", body.Value)
	logger.Debug("apiUpdateTrustedProxies: saved custom proxy CIDRs")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *Handler) apiExportTrustedProxies(w http.ResponseWriter, r *http.Request) {
	val, err := db.GetTrustedProxiesCustom(h.DB)
	if err != nil {
		logger.Error("apiExportTrustedProxies: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	var rows [][]string
	for _, line := range strings.Split(val, "\n") {
		cidr := strings.TrimSpace(line)
		if cidr != "" {
			rows = append(rows, []string{cidr})
		}
	}
	apiutil.ExportCSV(w, "podnest-trusted-proxies.csv", []string{"cidr"}, rows)
	logger.Debug("apiExportTrustedProxies: exported %d CIDRs", len(rows))
}

func (h *Handler) apiImportTrustedProxies(w http.ResponseWriter, r *http.Request) {
	records, err := apiutil.ImportCSV(r)
	if err != nil {
		logger.Error("apiImportTrustedProxies: %v", err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
		return
	}

	var lines []string
	for _, rec := range records {
		cidr := strings.TrimSpace(rec[0])
		if cidr != "" {
			lines = append(lines, cidr)
		}
	}

	val := strings.Join(lines, "\n")
	if err := db.SetTrustedProxiesCustom(h.DB, val); err != nil {
		logger.Error("apiImportTrustedProxies: persist: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	h.applySettingLive("trusted_proxies_custom", val)
	logger.Debug("apiImportTrustedProxies: imported %d CIDRs", len(lines))
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *Handler) apiGetResourceWarning(w http.ResponseWriter, r *http.Request) {
	if h.Warning == nil {
		apiutil.JSON(w, http.StatusOK, map[string]any{"active": false})
		return
	}
	warning := h.Warning.GetWarning()
	if warning == nil {
		apiutil.JSON(w, http.StatusOK, map[string]any{"active": false})
		return
	}
	logger.Debug("apiGetResourceWarning: returning active warning for resource %s", warning.Resource)
	apiutil.JSON(w, http.StatusOK, warning)
}

func (h *Handler) apiGetResourceSettings(w http.ResponseWriter, r *http.Request) {
	keys := []string{
		"resource_ram_reserve_gb", "resource_poll_interval",
		"resource_throttle_pct", "resource_webhook_url",
	}
	out := make(map[string]string, len(keys))
	for _, k := range keys {
		val, err := db.GetSetting(h.DB, k)
		if err != nil {
			logger.Error("apiGetResourceSettings: failed to retrieve '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		out[k] = val
	}
	maskSettings(out, "resource_webhook_url")
	logger.Debug("apiGetResourceSettings: retrieved resource watcher settings")
	apiutil.JSON(w, http.StatusOK, out)
}

func (h *Handler) apiUpdateResourceSettings(w http.ResponseWriter, r *http.Request) {
	var incoming map[string]string
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		logger.Error("apiUpdateResourceSettings: decode: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	allowed := map[string]bool{
		"resource_ram_reserve_gb": true,
		"resource_poll_interval":  true,
		"resource_throttle_pct":   true,
		"resource_webhook_url":    true,
		"shutdown_job_timeout":    true,
	}
	for k, v := range incoming {
		if !allowed[k] {
			logger.Warn("apiUpdateResourceSettings: rejected unknown key '%s'", k)
			continue
		}
		if k == "resource_webhook_url" && maskedSetting(v) {
			continue
		}
		if err := db.SetSetting(h.DB, k, v); err != nil {
			logger.Error("apiUpdateResourceSettings: persist '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	logger.Debug("apiUpdateResourceSettings: updated resource watcher settings")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *Handler) apiGetMalwareSettings(w http.ResponseWriter, r *http.Request) {
	keys := []string{"malware_retain_days", "malware_memory_mb", "malware_cpus"}
	out := make(map[string]string, len(keys))
	for _, k := range keys {
		val, err := db.GetSetting(h.DB, k)
		if err != nil {
			logger.Error("apiGetMalwareSettings: failed to retrieve '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		out[k] = val
	}
	logger.Debug("apiGetMalwareSettings: retrieved malware scan settings")
	apiutil.JSON(w, http.StatusOK, out)
}

func (h *Handler) apiUpdateMalwareSettings(w http.ResponseWriter, r *http.Request) {
	var incoming map[string]string
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		logger.Error("apiUpdateMalwareSettings: decode: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// validate everything before persisting anything so a bad value saves nothing
	clean := make(map[string]string, len(incoming))
	for k, v := range incoming {
		if _, ok := malwareSettingBounds[k]; !ok {
			logger.Warn("apiUpdateMalwareSettings: rejected unknown key '%s'", k)
			continue
		}
		v, err := validateMalwareSetting(k, v)
		if err != nil {
			apiutil.ErrorMsg(w, http.StatusBadRequest, err.Error())
			return
		}
		clean[k] = v
	}

	for k, v := range clean {
		if err := db.SetSetting(h.DB, k, v); err != nil {
			logger.Error("apiUpdateMalwareSettings: persist '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	logger.Debug("apiUpdateMalwareSettings: updated malware scan settings")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func validateMalwareSetting(key, value string) (string, error) {
	bounds := malwareSettingBounds[key]
	value = strings.TrimSpace(value)
	n, err := strconv.ParseFloat(value, 64)
	if err != nil || math.IsNaN(n) || n < bounds[0] || n > bounds[1] {
		return "", fmt.Errorf("%s must be between %g and %g", key, bounds[0], bounds[1])
	}
	if key != "malware_cpus" && n != math.Trunc(n) {
		return "", fmt.Errorf("%s must be a whole number", key)
	}
	return value, nil
}

func (h *Handler) applySettingLive(k, v string) {
	switch k {
	case "admin_domain":
		h.Proxy.SetAdminDomain(v)
		if v != "" {
			h.Proxy.ObtainCert(v)
		}
	case "backup_schedule":
		h.Backup.Reschedule(v)
	case "trusted_proxies_custom":
		if err := h.Proxy.WarmCaches(false); err != nil {
			logger.Error("settings: failed to rewarm caches after settings update: %v", err)
		}
	}
}

func (h *Handler) apiGetNotificationSettings(w http.ResponseWriter, r *http.Request) {
	keys := []string{
		"smtp_host", "smtp_port", "smtp_username", "smtp_password", "smtp_from", "smtp_tls",
		"aws_access_key", "aws_secret_key", "aws_region", "aws_sns_sender_id",
	}
	out := make(map[string]string, len(keys))
	for _, k := range keys {
		val, err := db.GetSetting(h.DB, k)
		if err != nil {
			logger.Error("apiGetNotificationSettings: failed to retrieve '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		out[k] = val
	}

	maskSettings(out, "smtp_password", "aws_access_key", "aws_secret_key")

	logger.Debug("apiGetNotificationSettings: retrieved notification settings")
	apiutil.JSON(w, http.StatusOK, out)
}

func (h *Handler) apiUpdateNotificationSettings(w http.ResponseWriter, r *http.Request) {
	var incoming map[string]string
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		logger.Error("apiUpdateNotificationSettings: decode: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	allowed := map[string]bool{
		"smtp_host": true, "smtp_port": true, "smtp_username": true,
		"smtp_password": true, "smtp_from": true, "smtp_tls": true,
		"aws_access_key": true, "aws_secret_key": true,
		"aws_region": true, "aws_sns_sender_id": true,
	}
	for k, v := range incoming {
		if !allowed[k] {
			logger.Warn("apiUpdateNotificationSettings: rejected unknown key '%s'", k)
			continue
		}
		// skip masked placeholder values — preserve the existing secret in DB
		if (k == "smtp_password" || k == "aws_access_key" || k == "aws_secret_key") && maskedSetting(v) {
			continue
		}
		if err := db.SetSetting(h.DB, k, v); err != nil {
			logger.Error("apiUpdateNotificationSettings: persist '%s': %v", k, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	logger.Debug("apiUpdateNotificationSettings: updated notification settings")
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func maskSettings(values map[string]string, keys ...string) {
	for _, key := range keys {
		if values[key] != "" {
			values[key] = "••••••••"
		}
	}
}

func maskedSetting(value string) bool {
	return value == "••••••••" || value == "*****"
}
