// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package sites

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"maps"
	"net/http"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"time"

	"podnest/internal/apiutil"
	"podnest/internal/audit"
	"podnest/internal/auth"
	"podnest/internal/backup"
	"podnest/internal/config"
	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/handlers/domains"
	"podnest/internal/logger"
	"podnest/internal/malware"
	"podnest/internal/models"
	"podnest/internal/modules"
	"podnest/internal/modules/types/wordpress"
	"podnest/internal/podman"
	"podnest/internal/sftp"
	"podnest/internal/wpupdate"
)

// SitesPodman is the subset of podman.Client consumed by this handler.
type SitesPodman interface {
	StartPod(ctx context.Context, name string) error
	StopPod(ctx context.Context, name string) error
	RemoveSitePod(ctx context.Context, siteName string) error
	InspectPod(ctx context.Context, name string) (*podman.PodInspect, error)
	SiteStatus(ctx context.Context, siteName string) (*podman.PodInspect, error)
	FlushPHPCache(ctx context.Context, containerName string) error
	FlushRedisCache(ctx context.Context, containerName, password string) error
	FlushCache(ctx context.Context, containerName string, cachePath string) error
	FlushVarnishCache(ctx context.Context, containerName string) error
	PruneImages(ctx context.Context) (int, error)
}

// SitesProxy is the subset of proxy.Proxy consumed by this handler.
type SitesProxy interface {
	AddDomain(domain string, port int, siteID int64, siteName string)
	ObtainCert(domain string)
	RemoveDomains(domains []string)
	ForgetSite(siteID int64, port int)
	PurgeRespCache(siteID int64)
	WarmCaches(justTrustedProxies bool) error
	SetSiteHybridTLS(siteID int64, required bool) error
	InvalidateUpstreamGuard()
}

// SFTPManager is the subset of sftp.Manager consumed by this handler.
type SFTPManager interface {
	AddUser(ctx context.Context, siteName, password string, uid int) error
	RemoveUser(ctx context.Context, siteName string) error
	RenameUser(ctx context.Context, siteID int64, oldName, newName string) error
}

// Handler handles site CRUD, lifecycle, and clone API routes.
type Handler struct {
	DB             *sql.DB
	AppPath        string
	HostAppPath    string
	PodmanSock     string
	Podman         SitesPodman
	Proxy          SitesProxy
	SFTP           SFTPManager
	PodmanClient   *podman.Client
	Backup         *backup.Manager
	WPUpdate       *wpupdate.Manager
	StartupReady   func() bool
	PreparedImages map[string]string
}

// errPodNotRunning reports a recreated pod that never reached a running state.
var errPodNotRunning = errors.New("pod failed to reach running state")

// RegisterRoutes mounts all site routes onto api.
func (h *Handler) RegisterRoutes(api *http.ServeMux) {
	api.HandleFunc("GET /sites/runtimes", h.apiListActiveRuntimes)
	api.HandleFunc("GET /sites", h.apiListSites)
	api.HandleFunc("POST /sites", h.apiCreateSite)
	api.HandleFunc("GET /sites/{id}", h.apiGetSite)
	api.HandleFunc("PUT /sites/{id}", h.apiUpdateSite)
	api.HandleFunc("PUT /sites/{id}/tls", h.apiSetSiteTLS)
	api.HandleFunc("DELETE /sites/{id}", h.apiDeleteSite)
	api.HandleFunc("POST /sites/{id}/start", h.apiSiteStart)
	api.HandleFunc("POST /sites/{id}/stop", h.apiSiteStop)
	api.HandleFunc("POST /sites/{id}/restart", h.apiSiteRestart)
	api.HandleFunc("POST /sites/{id}/fix-permissions", h.apiSiteFixPermissions)
	api.HandleFunc("POST /sites/{id}/flush", h.apiSiteFlush)
	api.HandleFunc("GET /sites/{id}/status", h.apiSiteStatus)
	api.HandleFunc("POST /sites/{id}/recreate", h.apiSiteRecreate)
	// image pruning is system-wide, not scoped to a single site — admin only
	api.Handle("POST /sites/prune-images", auth.RequireAPIAdmin(http.HandlerFunc(h.apiPruneImages)))
	api.HandleFunc("POST /sites/{id}/clone", h.apiSiteClone)
	api.HandleFunc("POST /sites/{id}/push", h.apiSitePush)
	api.HandleFunc("GET /sites/{id}/push-status", h.apiSitePushStatus)
	api.HandleFunc("POST /sites/{id}/rename", h.apiRenameSite)
	api.Handle("GET /sites/{id}/managers", auth.RequireAPIAdmin(http.HandlerFunc(h.apiGetSiteManagers)))
	api.Handle("PUT /sites/{id}/managers", auth.RequireAPIAdmin(http.HandlerFunc(h.apiSetSiteManagers)))
}

// sitesBase returns the base path for site directories on the host.
func (h *Handler) sitesBase() string { return h.AppPath + "/sites" }

// hostSitesBase returns the base path for site directories on the host
// which may differ from sitesBase if the app is running in a container.
func (h *Handler) hostSitesBase() string {
	if h.HostAppPath != "" {
		return h.HostAppPath + "/sites"
	}
	return h.sitesBase()
}

// ResolveSite is exported so routes.go can pass it as a modules.SiteResolver.
func (h *Handler) ResolveSite(w http.ResponseWriter, r *http.Request) (*models.Site, bool) {

	// retrieve the authenticated user from the request context
	user := auth.UserFromContext(r.Context())

	// parse the site ID from the request path and validate it
	idStr := r.PathValue("id")
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		logger.Error("invalid site id in path: %s", idStr)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site id")
		return nil, false
	}

	// retrieve the site from the database
	site, err := db.GetSiteByID(h.DB, id)
	if err != nil {
		logger.Error("failed to retrieve site %d: %v", id, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return nil, false
	}
	if site == nil {
		logger.Error("site %d not found", id)
		apiutil.ErrorMsg(w, http.StatusNotFound, "site not found")
		return nil, false
	}

	// enforce access: only admins, the site owner, or an assigned manager can access this site
	if user.Role != models.RoleAdmin {
		allowed, err := db.CanAccessSite(h.DB, site.ID, user.ID)
		if err != nil {
			logger.Error("failed to check access for user %d on site %d: %v", user.ID, site.ID, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return nil, false
		}
		if !allowed {
			logger.Error("user %d cannot access site %d", user.ID, site.ID)
			apiutil.ErrorMsg(w, http.StatusForbidden, "forbidden")
			return nil, false
		}
	}

	if r.Method != http.MethodGet && r.Method != http.MethodHead &&
		h.SiteRecovering(site.ID) {
		apiutil.ErrorMsg(w, http.StatusConflict, "site recovery is active")
		return nil, false
	}

	// log the resolved site for debugging purposes and return it
	logger.Debug("resolved site %d: %s", site.ID, site.Name)
	return site, true
}

// SiteRecovering reports whether disaster recovery currently owns the site.
func (h *Handler) SiteRecovering(siteID int64) bool {
	return h.Backup != nil && h.Backup.IsDRSiteRestoring(siteID)
}

// ErrSiteStartup reports that the panel is still restoring site state.
var ErrSiteStartup = errors.New("PodNest is still restoring site state")

func (h *Handler) claimMutableSite(ctx context.Context, id int64, kind backup.ClaimKind) (*backup.SiteClaim, *models.Site, error) {
	if h.StartupReady != nil && !h.StartupReady() {
		return nil, nil, ErrSiteStartup
	}
	return h.Backup.ClaimMutableSite(ctx, id, kind)
}

func siteMutationError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrSiteStartup):
		apiutil.Error(w, http.StatusServiceUnavailable, err)
	case errors.Is(err, backup.ErrSiteBusy), errors.Is(err, backup.ErrSiteRecovery):
		apiutil.Error(w, http.StatusConflict, err)
	case errors.Is(err, backup.ErrSiteMissing):
		apiutil.Error(w, http.StatusNotFound, err)
	default:
		apiutil.Error(w, http.StatusInternalServerError, err)
	}
}

// ResolveSiteMutation authorizes the request and holds the site until the caller releases it.
func (h *Handler) ResolveSiteMutation(w http.ResponseWriter, r *http.Request) (*models.Site, func(), bool) {
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return nil, nil, false
	}
	claim, fresh, err := h.claimMutableSite(r.Context(), site.ID, backup.ClaimSiteMutation)
	if err != nil {
		siteMutationError(w, err)
		return nil, nil, false
	}
	return fresh, claim.Release, true
}

// apiListSites returns a list of sites accessible to the authenticated user.
func (h *Handler) apiListActiveRuntimes(w http.ResponseWriter, r *http.Request) {
	runtimes, err := db.ListRuntimes(h.DB, true)
	if err != nil {
		siteRuntimeError(w, err)
		return
	}
	apiutil.JSON(w, http.StatusOK, runtimes)
}

func (h *Handler) apiListSites(w http.ResponseWriter, r *http.Request) {

	// retrieve the authenticated user from the request context
	user := auth.UserFromContext(r.Context())

	// declare variables for the list of sites and any potential error
	var (
		sites []*models.Site
		err   error
	)

	// fetch sites based on the user's role: admins get all sites, others get only their own
	if user.Role == models.RoleAdmin {
		sites, err = db.GetAllSites(h.DB)
	} else {
		sites, err = db.GetSitesByUser(h.DB, user.ID)
	}
	if err != nil {
		logger.Error("failed to retrieve sites for user %d: %v", user.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// ensure that the sites slice is not nil to avoid JSON marshalling issues
	if sites == nil {
		sites = []*models.Site{}
	}

	// fetch all domains grouped by site ID to include in the response
	domainMap, err := db.GetAllDomainsGrouped(h.DB)
	if err != nil {
		logger.Error("failed to retrieve domains for site list: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// define a struct to combine site data with its associated domains for the API response
	type siteWithDomains struct {
		*models.Site
		Domains []string `json:"Domains"`
		HostUID *int64   `json:"HostUID,omitempty"`
	}

	// host UIDs are best-effort; an unreadable uid_map just leaves the column blank
	uidRanges, err := readUIDMap()
	if err != nil {
		logger.Warn("failed to read uid_map for site list: %v", err)
	}

	// construct the response by combining each site with its corresponding domains
	out := make([]siteWithDomains, 0, len(sites))
	for _, s := range sites {
		s.Runtime, err = db.SiteRuntime(h.DB, s)
		if err != nil {
			siteRuntimeError(w, err)
			return
		}
		domains := domainMap[s.ID]
		if domains == nil {
			domains = []string{}
		}
		row := siteWithDomains{Site: s, Domains: domains}
		if s.SiteType != models.SiteTypeReverseProxy {
			if uid, ok := h.hostUIDFor(uidRanges, s.Name); ok {
				row.HostUID = &uid
			}
		}
		out = append(out, row)
	}

	// log the number of sites retrieved for the user and return the JSON response
	logger.Debug("retrieved %d sites for user %d", len(sites), user.ID)
	apiutil.JSON(w, http.StatusOK, out)
}

// apiGetSite returns detailed information about a specific site, including its domains and SFTP credentials if applicable.
func (h *Handler) apiGetSite(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	runtime, err := db.SiteRuntime(h.DB, site)
	if err != nil {
		siteRuntimeError(w, err)
		return
	}
	site.Runtime = runtime

	// fetch all domains associated with the site from the database
	domains, err := db.GetDomainsBySite(h.DB, site.ID)
	if err != nil {
		logger.Error("failed to fetch domains for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// if the site type supports SFTP, fetch the credential for the site. The
	// password is stripped before it leaves this handler — it travels only via
	// the dedicated reveal endpoint so it is not in the payload of every
	// site-detail page load
	var sftpCred *models.SFTPCred
	if modules.TypeModule(site.SiteType).HasSFTP() {
		sftpCred, err = db.GetSFTPCredBySite(h.DB, site.ID)
		if err != nil {
			logger.Error("failed to fetch SFTP cred for site %d: %v", site.ID, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		if sftpCred != nil {
			redacted := *sftpCred
			redacted.Password = ""
			sftpCred = &redacted
		}
	}

	// log the number of domains retrieved for the site and return the JSON response with site details, domains, and SFTP credentials
	logger.Debug("retrieved site %d with %d domains", site.ID, len(domains))
	apiutil.JSON(w, http.StatusOK, map[string]any{
		"site":    site,
		"domains": domains,
		"sftp":    sftpCred,
	})
}

// apiCreateSite handles the creation of a new site, including database record creation, directory scaffolding, pod provisioning, and domain configuration.
func (h *Handler) apiCreateSite(w http.ResponseWriter, r *http.Request) {

	// retrieve the authenticated user from the request context
	user := auth.UserFromContext(r.Context())

	// define a struct to capture the expected JSON payload for site creation
	var req struct {
		Name             string   `json:"name"`
		PHPVersion       int      `json:"php_version"`
		SiteType         int      `json:"site_type"`
		RuntimeVersion   *int     `json:"runtime_version"`
		StartCommand     string   `json:"start_command"`
		Domains          []string `json:"domains"`
		InstallWordPress bool     `json:"install_wordpress"`
	}

	// decode the JSON request body into the req struct and handle any decoding errors
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		logger.Error("failed to decode request body for site creation: %v", err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// an omitted type means WordPress — resolve it before anything dereferences
	// the module, and reject a type or version the registry cannot provision
	if req.SiteType == 0 {
		req.SiteType = models.SiteTypeWordPress
	}
	if modules.TypeModule(req.SiteType) == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site type")
		return
	}

	// find the next available port for the new site and handle any errors in port allocation
	port, err := db.NextAvailablePort(h.DB)
	if err != nil {
		logger.Error("failed to find available port for site '%s': %v", req.Name, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// if the site type supports a database, assign a PMA port offset by 10000 from the main site port
	pmaPort := 0
	if modules.TypeModule(req.SiteType).HasDatabase() {
		pmaPort = port + 10000
	}

	// validate required fields for site creation and return a bad request error if missing
	if req.Name == "" || port == 0 {
		logger.Error("missing required fields for site creation: name=%s port=%d", req.Name, port)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "name and port are required")
		return
	}
	if req.SiteType == models.SiteTypePython && strings.TrimSpace(req.StartCommand) == "" {
		logger.Error("missing start command for python site creation: name=%s", req.Name)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "start command is required for Python sites")
		return
	}
	name, err := NormalizeSiteName(req.Name)
	if err != nil {
		logger.Error("invalid site name for creation: %v", err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site name")
		return
	}
	req.Name = name
	if req.PHPVersion == 0 {
		req.PHPVersion = 3
	}

	// check if a site with the same name already exists in the database to enforce uniqueness
	existing, err := db.GetSiteByName(h.DB, req.Name)
	if err != nil {
		logger.Error("failed to check site name uniqueness for '%s': %v", req.Name, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if existing != nil {
		logger.Error("site name '%s' already exists", req.Name)
		apiutil.ErrorMsg(w, http.StatusConflict, "site name already exists")
		return
	}

	// validate every requested domain before anything is created
	siteDomains, status, err := h.normalizeRequestDomains(req.Domains)
	if err != nil {
		logger.Error("invalid domains for site creation '%s': %v", req.Name, err)
		apiutil.ErrorMsg(w, status, err.Error())
		return
	}
	req.Domains = siteDomains

	// setup the site model
	site := &models.Site{
		UID:            user.ID,
		Name:           req.Name,
		Port:           port,
		PHPVersion:     req.PHPVersion,
		SiteStatus:     models.StatusStopped,
		SiteType:       req.SiteType,
		RuntimeVersion: req.RuntimeVersion,
		StartCommand:   req.StartCommand,
		PMAPort:        pmaPort,
	}
	if site.SiteType == models.SiteTypeWordPress && !req.InstallWordPress {
		site.SiteType = models.SiteTypePHP
	}

	if err := db.ResolveActiveRuntime(h.DB, site); err != nil {
		siteRuntimeError(w, err)
		return
	}

	// create the site record in the database and handle any errors during creation
	claim, err := h.Backup.CreateClaimedSite(site)
	if err != nil {
		logger.Error("failed to create site record for '%s': %v", req.Name, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	defer claim.Release()

	// if the site type is a reverse proxy, handle domain creation and certificate obtaining
	if site.SiteType == models.SiteTypeReverseProxy {

		// create domains in the database and add them to the proxy configuration
		var rpDomains []string
		for _, d := range req.Domains {

			// create the domain record in the database, rolling the whole site back if it fails, then try to get a cert
			if err := db.CreateDomain(h.DB, &models.Domain{SiteID: site.ID, Domain: d}); err != nil {
				logger.Error("saving domain %s for reverse proxy site %s: %v", d, site.Name, err)
				if len(rpDomains) > 0 {
					h.Proxy.RemoveDomains(rpDomains)
					h.Proxy.ForgetSite(site.ID, site.Port)
				}
				_ = db.DeleteSite(h.DB, site.ID)
				apiutil.Error(w, http.StatusInternalServerError, err)
				return
			}
			h.Proxy.AddDomain(d, site.Port, site.ID, site.Name)
			h.Proxy.ObtainCert(d)
			rpDomains = append(rpDomains, d)
		}

		// update the site status to running since reverse proxy sites do not require pod creation
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRunning)
		site.SiteStatus = models.StatusRunning

		// log the successful creation of the reverse proxy site and return the site details in the response
		logger.Debug("reverse proxy site '%s' created", site.Name)
		apiutil.JSON(w, http.StatusCreated, site)
		return
	}

	// generate a random password for the SFTP user associated with the site and handle any errors
	sftpPass, err := auth.GeneratePassword()
	if err != nil {
		logger.Error("failed to generate SFTP password for site %d: %v", site.ID, err)
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	sftpCred := &models.SFTPCred{
		SiteID:   site.ID,
		Username: site.Name,
		Password: sftpPass,
		UID:      sftp.UIDForSite(site.ID),
	}

	// create the SFTP credentials in the database and handle any errors, rolling back site creation if necessary
	if err := db.CreateSFTPCred(h.DB, sftpCred); err != nil {
		logger.Error("failed to create SFTP cred for site %d: %v", site.ID, err)
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if err := h.SFTP.AddUser(r.Context(), site.Name, sftpPass, sftp.UIDForSite(site.ID)); err != nil {
		logger.Error("failed to add SFTP user for site %d: %v", site.ID, err)
		_ = db.DeleteSFTPCred(h.DB, site.ID)
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// the SFTP user and the proxy's cached domains live outside the site row's
	// cascade — every failure from here on must remove them too
	provisioned := false
	var addedDomains []string
	defer func() {
		if provisioned {
			return
		}
		if len(addedDomains) > 0 {
			h.Proxy.RemoveDomains(addedDomains)
			h.Proxy.ForgetSite(site.ID, port)
		}
		rbCtx, rbCancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer rbCancel()
		if err := h.SFTP.RemoveUser(rbCtx, site.Name); err != nil {
			logger.Warn("rollback: failed to remove SFTP user for site %s: %v", site.Name, err)
		}
	}()

	// seed default configuration values for the site based on its type and handle any errors during configuration
	m := modules.TypeModule(site.SiteType)
	configs := m.SeedConfigs()
	if defaults := configs[models.ConfigMariaDB]; defaults != nil {
		// Full-scan logging is opt-in for new sites. Keep the shared fallback for existing sites.
		settings := maps.Clone(defaults)
		settings["log_queries_not_using_indexes"] = "0"
		configs[models.ConfigMariaDB] = settings
	}
	for t, kv := range configs {
		if err := db.SetConfigs(h.DB, site.ID, t, kv); err != nil {
			logger.Error("failed to set config type %d for site %s: %v", t, site.Name, err)
			_ = db.DeleteSite(h.DB, site.ID)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	// create domain records in the database and add them to the proxy configuration, rolling the site back if any fails
	for _, d := range req.Domains {
		if err := db.CreateDomain(h.DB, &models.Domain{SiteID: site.ID, Domain: d}); err != nil {
			logger.Error("saving domain %s for site %s: %v", d, site.Name, err)
			_ = db.DeleteSite(h.DB, site.ID)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		h.Proxy.AddDomain(d, port, site.ID, site.Name)
		addedDomains = append(addedDomains, d)
	}

	// obtain SSL certificates for the specified domains using the proxy's certificate management functionality
	for _, d := range req.Domains {
		h.Proxy.ObtainCert(d)
	}

	// generate random passwords for the database user, password, and database root user
	dbUser, err := auth.GenerateDBUser() // alphanum only
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	dbPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	dbRootPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// generate a random password for the Redis user associated with the site and handle any errors during generation
	redisPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// define the site directory paths for scaffolding and pod creation, and retrieve the SFTP UID for the site
	siteDir, err := fileutil.SiteDir(h.sitesBase(), site.Name)
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}
	hostSiteDir, err := fileutil.SiteDir(h.hostSitesBase(), site.Name)
	if err != nil {
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}
	sftpUID := sftp.UIDForSite(site.ID)

	// scaffold the site directory structure and configuration files based on the site type and handle any errors during scaffolding
	if err := m.ScaffoldDir(siteDir, modules.ScaffoldConfig{
		Site:       site,
		Configs:    configs,
		SiteUID:    sftpUID,
		DBUser:     dbUser,
		DBPass:     dbPass,
		DBRootPass: dbRootPass,
		RedisPass:  redisPass,
	}); err != nil {
		logger.Error("scaffolding site dir for %s: %v", site.Name, err)
		_ = db.DeleteSite(h.DB, site.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// create a context with a timeout for pod creation to ensure it does not hang indefinitely
	podCtx, podCancel := context.WithTimeout(context.Background(), 10*time.Minute)
	defer podCancel()

	// create the pod for the site using the Podman client adapter and handle any errors during pod creation
	if err := m.Create(podCtx, &modules.PodmanClientAdapter{Client: h.PodmanClient}, modules.PodConfig{
		Site:       site,
		SiteUID:    sftpUID,
		SiteDir:    hostSiteDir,
		LocalDir:   siteDir,
		Configs:    configs,
		DBUser:     dbUser,
		DBPass:     dbPass,
		DBRootPass: dbRootPass,
		RedisPass:  redisPass,
	}); err != nil {

		// if pod creation fails, log the error, stop and remove the pod, delete the site record from the database, remove the site directory, and return an internal server error response
		logger.Error("creating pod for site %s: %v", site.Name, err)
		rbCtx, rbCancel := context.WithTimeout(context.Background(), 5*time.Minute)
		_ = h.Podman.StopPod(rbCtx, podman.PodName(site.Name))
		_ = h.Podman.RemoveSitePod(rbCtx, site.Name)
		rbCancel()
		_ = db.DeleteSite(h.DB, site.ID)
		_ = os.RemoveAll(siteDir)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// invoke any registered feature hooks for site creation, logging warnings for any errors encountered during feature execution
	for _, f := range modules.FeaturesFor(site.SiteType) {
		if err := f.OnSiteCreate(r.Context(), site); err != nil {
			logger.Warn("OnSiteCreate feature %s for site %s: %v", f.FeatureID(), site.Name, err)
		}
	}

	// log the successful creation of the site and its associated pod, update the site status to running in the database, and return the site details in the response
	logger.Debug("site '%s' created and pod provisioned successfully", site.Name)
	provisioned = true
	_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRunning)
	site.SiteStatus = models.StatusRunning
	apiutil.JSON(w, http.StatusCreated, site)
}

// apiUpdateSite handles updates to an existing site's properties — PHP version, site type, runtime version, and start command. The name is not updatable here; renames go through apiRenameSite.
func (h *Handler) apiUpdateSite(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, release, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	defer release()

	// define a struct to capture the expected JSON payload for site updates
	var req struct {
		PHPVersion     int    `json:"php_version"`
		SiteType       int    `json:"site_type"`
		RuntimeVersion *int   `json:"runtime_version"`
		StartCommand   string `json:"start_command"`
	}

	// decode the JSON request body into the req struct and handle any decoding errors
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		logger.Error("failed to decode request body for site update on site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// resolve the effective values first — a partial update must not be
	// validated against fields the request did not carry
	newType := site.SiteType
	if req.SiteType != 0 {
		newType = req.SiteType
	}
	newPHP := site.PHPVersion
	if req.PHPVersion != 0 {
		newPHP = req.PHPVersion
	}
	newRuntime := site.RuntimeVersion
	if req.RuntimeVersion != nil {
		newRuntime = req.RuntimeVersion
	}
	if modules.TypeModule(newType) == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site type")
		return
	}
	proposed := models.Site{SiteType: newType, PHPVersion: newPHP, RuntimeVersion: newRuntime}
	oldFamily, oldID := models.RuntimeSelection(site)
	newFamily, newID := models.RuntimeSelection(&proposed)
	if newFamily != oldFamily && newFamily != "" &&
		((newFamily == "php" && req.PHPVersion == 0) || (newFamily != "php" && req.RuntimeVersion == nil)) {
		siteRuntimeError(w, db.ErrRuntimeUnavailable)
		return
	}
	if newType != site.SiteType || newFamily != oldFamily || newID != oldID {
		if err := db.ResolveActiveRuntime(h.DB, &proposed); err != nil {
			siteRuntimeError(w, err)
			return
		}
	}

	if proposed.Runtime == nil && newFamily != "" {
		runtime, err := db.SiteRuntime(h.DB, &proposed)
		if err != nil {
			siteRuntimeError(w, err)
			return
		}
		proposed.Runtime = runtime
	}

	// Prepare WordPress before committing the PHP-to-WordPress type change.
	if site.SiteType == models.SiteTypePHP && newType == models.SiteTypeWordPress {
		siteDir, err := fileutil.SiteDir(h.sitesBase(), site.Name)
		if err != nil {
			apiutil.Error(w, http.StatusBadRequest, err)
			return
		}

		if err := wordpress.PrepareConversion(siteDir, site, sftp.UIDForSite(site.ID)); err != nil {
			if errors.Is(err, wordpress.ErrConversionNotEmpty) {
				apiutil.Error(w, http.StatusConflict, err)
				return
			}

			logger.Error("failed to prepare WordPress conversion for site %s: %v", site.Name, err)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not prepare WordPress conversion")
			return
		}
	}

	site.SiteType = newType
	site.PHPVersion = newPHP
	site.RuntimeVersion = newRuntime
	site.Runtime = proposed.Runtime

	if req.StartCommand != "" {
		site.StartCommand = req.StartCommand
	}

	if site.SiteType == models.SiteTypePython && strings.TrimSpace(site.StartCommand) == "" {
		logger.Error("missing start command for python site update on site %d", site.ID)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "start command is required for Python sites")
		return
	}

	// capture prior state before mutating
	prior := db.SnapshotSite(h.DB, site.ID)

	// update the site record in the database and handle any errors during the update
	if err := db.UpdateSite(h.DB, site); err != nil {
		logger.Error("failed to update site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// attach state snapshots for the audit middleware
	*r = *r.WithContext(audit.WithStateContext(r.Context(), prior, db.SnapshotSite(h.DB, site.ID)))

	// log the successful update of the site and return the updated site details in the response
	logger.Debug("updated site %d: %s", site.ID, site.Name)
	apiutil.JSON(w, http.StatusOK, site)
}

// apiSetSiteTLS changes the inbound TLS policy for an authorized site.
func (h *Handler) apiSetSiteTLS(w http.ResponseWriter, r *http.Request) {
	site, release, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	defer release()

	var req struct {
		HybridTLSRequired *bool `json:"hybrid_tls_required"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.HybridTLSRequired == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "hybrid_tls_required must be a boolean")
		return
	}

	prior := db.SnapshotSite(h.DB, site.ID)
	if err := h.Proxy.SetSiteHybridTLS(site.ID, *req.HybridTLSRequired); err != nil {
		logger.Error("apiSetSiteTLS: failed to update site %d: %v", site.ID, err)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not save site TLS policy")
		return
	}
	*r = *r.WithContext(audit.WithStateContext(r.Context(), prior, db.SnapshotSite(h.DB, site.ID)))
	apiutil.JSON(w, http.StatusOK, req)
}

// apiDeleteSite handles the deletion of a site, including stopping and removing its pod, creating a final backup if configured, removing associated resources, and cleaning up the site directory.
func (h *Handler) apiDeleteSite(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	user := auth.UserFromContext(r.Context())
	if user.Role != models.RoleAdmin && site.UID != user.ID {
		apiutil.ErrorMsg(w, http.StatusForbidden, "only the site owner or an administrator can delete this site")
		return
	}

	// log the deletion action and prepare the context and site directory path for cleanup operations
	log.Printf("Deleting site %s — stopping and removing pod", site.Name)
	bgCtx := context.Background()
	siteDir, err := fileutil.SiteDir(h.sitesBase(), site.Name)
	if err != nil {
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// hold the site until it is gone so no backup, restore, import, push or
	// rename can run against it mid-delete
	if h.Backup != nil {
		claim, err := h.Backup.TryClaim(site.ID, backup.ClaimDelete)
		if err != nil {
			apiutil.ErrorMsg(w, http.StatusConflict, err.Error())
			return
		}
		defer claim.Release()
	}

	// create the final backup while the pod is still running
	var archiveFile *os.File
	var backupDest string
	if h.Backup != nil {
		var berr error
		backupDest, archiveFile, berr = h.Backup.CreateFinalBackup(bgCtx, site)
		if berr != nil {
			logger.Warn("apiDeleteSite: final backup failed for site %s (deletion continues): %v", site.Name, berr)
		}
		if archiveFile != nil {
			defer func() {
				archiveFile.Close()
				os.Remove(archiveFile.Name())
			}()
		}
	}

	// Revoke SFTP access before deleting the pod or its credentials.
	if modules.TypeModule(site.SiteType).HasPod() {
		sftpCtx, sftpCancel := context.WithTimeout(bgCtx, time.Minute)
		err := h.SFTP.RemoveUser(sftpCtx, site.Name)
		sftpCancel()
		if err != nil {
			logger.Error("failed to remove SFTP user for site %s: %v", site.Name, err)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not remove SFTP access")
			return
		}
	}

	// stop the pod after the backup is complete
	if modules.TypeModule(site.SiteType).HasPod() {
		stopCtx, stopCancel := context.WithTimeout(bgCtx, 2*time.Minute)
		if err := h.Podman.StopPod(stopCtx, podman.PodName(site.Name)); err != nil {
			logger.Warn("stop pod %s: %v", site.Name, err)
		}
		stopCancel()
	}

	// remove the pod and its associated resources within a bounded context
	if modules.TypeModule(site.SiteType).HasPod() {
		podCtx, podCancel := context.WithTimeout(bgCtx, 5*time.Minute)
		if err := h.Podman.RemoveSitePod(podCtx, site.Name); err != nil {
			logger.Warn("remove pod %s: %v", site.Name, err)
		}
		podCancel()
	}

	// fetch all domains associated with the site for cache eviction and log any errors encountered during retrieval
	siteDomains, err := db.GetDomainsBySite(h.DB, site.ID)
	if err != nil {
		logger.Warn("could not fetch domains for cache eviction on site %d: %v", site.ID, err)
	}

	// invoke any registered feature hooks for site deletion, logging warnings for any errors encountered during feature execution
	for _, f := range modules.FeaturesFor(site.SiteType) {
		featCtx, featCancel := context.WithTimeout(bgCtx, 2*time.Minute)
		if err := f.OnSiteDelete(featCtx, site); err != nil {
			logger.Warn("OnSiteDelete feature %s for site %s: %v", f.FeatureID(), site.Name, err)
		}
		featCancel()
	}

	// capture full site state before deletion for the audit trail
	*r = *r.WithContext(audit.WithStateContext(r.Context(), db.SnapshotSite(h.DB, site.ID), ""))

	// delete the site record from the database and handle any errors during deletion
	if err := db.DeleteSite(h.DB, site.ID); err != nil {
		logger.Error("failed to delete site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// remove the site's domains from the proxy configuration and log any warnings for errors encountered during domain removal
	if len(siteDomains) > 0 {
		domainStrs := make([]string, 0, len(siteDomains))
		for _, d := range siteDomains {
			domainStrs = append(domainStrs, d.Domain)
		}
		h.Proxy.RemoveDomains(domainStrs)
	}

	// drop every cached artifact for this site — reverse proxies, basic auth,
	// redirects, upstream TLS verdicts, and the open log handles
	h.Proxy.ForgetSite(site.ID, site.Port)

	// remove the site directory from the filesystem and log any warnings for errors encountered during removal
	if err := os.RemoveAll(siteDir); err != nil {
		logger.Warn("failed to remove site directory %s: %v", siteDir, err)
	}

	// quarantined files live outside the site directory, so they go separately
	_ = malware.RemoveQuarantine(h.AppPath, site.ID)

	log.Printf("Site %s deleted successfully", site.Name)

	// if S3 is not configured, stream the archive as a one-time browser download
	if archiveFile != nil {
		filename := strings.TrimPrefix(backupDest, "browser:")
		w.Header().Set("Content-Type", "application/gzip")
		w.Header().Set("Content-Disposition", "attachment; filename=\""+filename+"\"")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Accel-Buffering", "no")
		w.WriteHeader(http.StatusOK)
		if _, err := io.Copy(w, archiveFile); err != nil {
			logger.Warn("apiDeleteSite: write final backup to browser for site %s: %v", site.Name, err)
		}
		return
	}

	// write a 204 No Content response to indicate successful deletion without returning any content
	w.WriteHeader(http.StatusNoContent)
}

// requirePod rejects pod actions for site types that do not provision a pod (reverse proxies).
func requirePod(w http.ResponseWriter, site *models.Site) bool {
	if !modules.TypeModule(site.SiteType).HasPod() {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "site type has no pod")
		return false
	}
	return true
}

// apiSiteStart handles the starting of a site's pod, ensuring it reaches a running state and warming proxy caches for optimal performance.
func (h *Handler) apiSiteStart(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, release, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	handedOff := false
	defer func() {
		if !handedOff {
			release()
		}
	}()

	if !requirePod(w, site) {
		return
	}

	// update the site status to restarting in the database to reflect the start operation
	if err := h.Podman.StartPod(r.Context(), podman.PodName(site.Name)); err != nil {
		logger.Error("failed to start pod for site %d: %v", site.ID, err)
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// update the site status to restarting in the database to reflect the start operation
	if !h.confirmPodRunning(r.Context(), site) {
		logger.Error("pod for site %d did not reach running state after start", site.ID)
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "pod failed to reach running state")
		return
	}

	// update the site status to running in the database and return a JSON response indicating the running status
	_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRunning)
	handedOff = true
	h.Backup.Go(func(ctx context.Context) {
		defer release()
		h.maybeUpgradeMariaDB(ctx, site)
	})
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "running"})
}

func (h *Handler) apiSiteStop(w http.ResponseWriter, r *http.Request) {
	site, release, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	defer release()
	if !requirePod(w, site) {
		return
	}
	if err := h.Podman.StopPod(r.Context(), podman.PodName(site.Name)); err != nil {
		logger.Error("failed to stop pod for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusStopped)
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "stopped"})
}

// apiSiteRestart handles the restarting of a site's pod, ensuring it is stopped and started cleanly, and warming proxy caches for optimal performance.
func (h *Handler) apiSiteRestart(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, release, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	defer release()

	if !requirePod(w, site) {
		return
	}

	// update the site status to restarting in the database to reflect the restart operation
	_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRestarting)

	// stop the pod before restarting, logging a warning if stopping fails but continuing with the restart process
	stopCtx, stopCancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer stopCancel()
	if err := h.Podman.StopPod(stopCtx, podman.PodName(site.Name)); err != nil {
		logger.Warn("could not stop pod before restart for site %d: %v", site.ID, err)
	}

	// start the pod after stopping, logging an error and returning an internal server error response if starting fails
	startCtx, startCancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer startCancel()
	if err := h.Podman.StartPod(startCtx, podman.PodName(site.Name)); err != nil {
		logger.Error("failed to restart pod for site %d: %v", site.ID, err)
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// update the site status to running in the database and return a JSON response indicating the running status
	_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRunning)
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "running"})
}

// apiSiteFixPermissions repairs the filesystem of a hosted site the user can access.
func (h *Handler) apiSiteFixPermissions(w http.ResponseWriter, r *http.Request) {
	site, ok := h.ResolveSite(w, r)
	if !ok || !requirePod(w, site) {
		return
	}

	if h.Backup != nil {
		claim, err := h.Backup.TryClaim(site.ID, backup.ClaimPermissionRepair)
		if err != nil {
			apiutil.Error(w, http.StatusConflict, err)
			return
		}
		defer claim.Release()
	}

	err := fileutil.RepairSitePermissions(r.Context(), h.DB, h.sitesBase(), site, true)
	if errors.Is(err, fileutil.ErrPermissionRepairBusy) {
		apiutil.Error(w, http.StatusConflict, err)
		return
	}
	if err != nil {
		logger.Error("failed to fix permissions for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "repaired"})
}

// apiSiteFlush handles the flushing of caches for a specific site, including PHP opcache and Redis cache if applicable.
func (h *Handler) apiSiteFlush(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	// purge the proxy response cache first so it is cleared even if a later flush fails
	h.Proxy.PurgeRespCache(site.ID)

	// flush PHP opcache if the site type supports PHP-FPM, logging an error and returning an internal server error response if flushing fails
	if modules.TypeModule(site.SiteType).HasPHPFPM() {
		if err := h.Podman.FlushPHPCache(r.Context(), podman.ContainerName(site.Name, "php")); err != nil {
			logger.Error("failed to flush php opcache for site %d: %v", site.ID, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	// flush Redis cache if the site type supports Redis, reading the REDIS_PASS from the site's .env file and logging warnings for any errors encountered during flushing
	if modules.TypeModule(site.SiteType).HasRedis() {
		redisPass, err := fileutil.ReadEnvValue(h.sitesBase(), site.Name, "REDIS_PASS")
		if err != nil {
			logger.Warn("apiSiteFlush: could not read REDIS_PASS for site %d: %v", site.ID, err)
		} else {
			if err := h.Podman.FlushRedisCache(r.Context(), podman.ContainerName(site.Name, "redis"), redisPass); err != nil {
				logger.Warn("redis flush failed for site %d (pod may be stopped): %v", site.ID, err)
			}
		}
	}

	// flush the nginx fastcgi page cache for PHP-FPM site types
	if modules.TypeModule(site.SiteType).HasPHPFPM() {
		if err := h.Podman.FlushCache(r.Context(), podman.ContainerName(site.Name, "nginx"), models.FastCGICachePath); err != nil {
			logger.Warn("fastcgi cache flush failed for site %d (pod may be stopped): %v", site.ID, err)
		}
	}

	// ban everything in varnish when it is enabled for the site
	if varnishKV, _ := db.GetConfigsBySiteAndType(h.DB, site.ID, models.ConfigVarnish); strings.ToLower(varnishKV["enabled"]) == "true" {
		if err := h.Podman.FlushVarnishCache(r.Context(), podman.ContainerName(site.Name, "varnish")); err != nil {
			logger.Warn("varnish flush failed for site %d (pod may be stopped): %v", site.ID, err)
		}
	}

	// log the successful flushing of caches for the site and return a JSON response indicating the flushed status
	logger.Debug("flushed all caches for site %d", site.ID)
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": "flushed"})
}

// apiSiteStatus retrieves the current status of a site's pod, including its running state and any relevant inspection details.
func (h *Handler) apiSiteStatus(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	// inspect the pod for the site using the Podman client and handle any errors during inspection
	inspect, err := h.Podman.SiteStatus(r.Context(), site.Name)
	if err != nil {
		logger.Error("failed to inspect pod for site %d: %v", site.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// log the successful retrieval of the pod status for the site and return the inspection details in the JSON response
	logger.Debug("retrieved pod status for site %d", site.ID)
	apiutil.JSON(w, http.StatusOK, inspect)
}

// apiSiteRecreate handles the recreation of a site's pod, including pulling fresh images, scaffolding directories, and re-provisioning the pod with updated configurations.
func (h *Handler) apiSiteRecreate(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}
	if !requirePod(w, site) {
		return
	}

	// capture the recreation options and optional administrator image cleanup
	var recreateReq struct {
		InstallWordPress *bool `json:"install_wordpress"`
		Prune            bool  `json:"prune"`
	}
	json.NewDecoder(r.Body).Decode(&recreateReq) //nolint — body is optional

	// rebuild the pod, mapping a bad site path to a client error and a pod
	// that never came up to its own message
	status, err := h.RecreateSite(context.Background(), site.ID, recreateReq.InstallWordPress)
	switch {
	case errors.Is(err, fileutil.ErrPathEscape):
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	case errors.Is(err, db.ErrRuntimeUnavailable):
		siteRuntimeError(w, err)
		return
	case errors.Is(err, errPodNotRunning):
		apiutil.ErrorMsg(w, http.StatusInternalServerError, errPodNotRunning.Error())
		return
	case err != nil:
		siteMutationError(w, err)
		return
	}

	// only administrators may trigger host-wide image cleanup
	if recreateReq.Prune && auth.UserFromContext(r.Context()).Role == models.RoleAdmin {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
		defer cancel()

		if _, err := h.Podman.PruneImages(ctx); err != nil {
			logger.Warn("recreate: image prune failed for site %s: %v", site.Name, err)
		}
	}

	// return
	apiutil.JSON(w, http.StatusOK, map[string]string{"status": status})
}

// RecreateSite rebuilds a site while holding the panel's site claim.
func (h *Handler) RecreateSite(ctx context.Context, siteID int64, installWordPress *bool) (string, error) {
	claim, site, err := h.claimMutableSite(ctx, siteID, backup.ClaimRecreate)
	if err != nil {
		return "", err
	}
	defer claim.Release()

	if !modules.TypeModule(site.SiteType).HasPod() {
		return "", fmt.Errorf("site %s has no pod", site.Name)
	}
	status, err := h.recreateSite(ctx, site, installWordPress, false)
	if err == nil {
		h.Proxy.PurgeRespCache(siteID)
	}
	return status, err
}

// RecreateRecoveredSite provisions the restored pod while the DR worker owns its claim.
func (h *Handler) RecreateRecoveredSite(ctx context.Context, site *models.Site) error {
	if !h.Backup.IsDRSiteRestoring(site.ID) {
		return fmt.Errorf("site recovery does not own the claim")
	}
	_, err := h.recreateSite(ctx, site, nil, true)
	return err
}

func (h *Handler) recreateSite(ctx context.Context, site *models.Site, installWordPress *bool, recovered bool) (string, error) {
	if recovered {
		// Recovery pins the selection before swapping files or removing the pod.
		family, id := models.RuntimeSelection(site)
		if family != "" && (site.Runtime.Image() == "" || site.Runtime.Family != family || site.Runtime.ID != id) {
			return "", db.ErrRuntimeUnavailable
		}
	} else if err := db.ResolveActiveRuntime(h.DB, site); err != nil {
		return "", err
	}

	// a stopped site is rebuilt and confirmed healthy, then stopped again —
	// refreshing its containers must not bring it back online
	wasStopped := site.SiteStatus == models.StatusStopped

	// define the site directory paths for scaffolding and pod recreation, and create a background context for operations
	siteDir, err := fileutil.SiteDir(h.sitesBase(), site.Name)
	if err != nil {
		return "", err
	}
	hostSiteDir, err := fileutil.SiteDir(h.hostSitesBase(), site.Name)
	if err != nil {
		return "", err
	}
	bgCtx := ctx

	allConfigs, err := db.GetAllConfigsBySite(h.DB, site.ID)
	if err != nil {
		return "", fmt.Errorf("load site configuration for recreation: %w", err)
	}
	varnishKV := allConfigs[models.ConfigVarnish]
	imageSite := *site
	if site.SiteType == models.SiteTypeWordPress && installWordPress != nil && !*installWordPress {
		imageSite.SiteType = models.SiteTypePHP
	}
	refs := modules.SiteImages(&imageSite, varnishKV)
	prepared := h.PreparedImages

	// bulk recreation already holds the image protection lock
	if prepared == nil {
		release := h.PodmanClient.HoldImages()
		defer release()
	}

	// prep the images
	if prepared == nil {
		pullCtx, cancel := context.WithTimeout(ctx, 45*time.Minute)
		defer cancel()
		prepared, err = h.PodmanClient.PrepareImages(pullCtx, refs)
		if err != nil {
			return "", err
		}
	}
	for _, ref := range refs {
		if prepared[ref] == "" {
			return "", fmt.Errorf("site %s now requires image %s, which was not prepared", site.Name, ref)
		}
	}

	// if the site type is WordPress and the request specifies not to install WordPress, clear the html directory and update the site type to PHP
	if site.SiteType == models.SiteTypeWordPress && installWordPress != nil && !*installWordPress {
		if err := clearDirContents(siteDir + "/html"); err != nil {
			logger.Warn("failed to clear html/ for site %s: %v", site.Name, err)
		}
		site.SiteType = models.SiteTypePHP
		if err := db.UpdateSite(h.DB, site); err != nil {
			logger.Warn("failed to update site type for %s: %v", site.Name, err)
		}
	}

	// create a context with a timeout for pod recreation to ensure it does not hang indefinitely
	podCtx, podCancel := context.WithTimeout(bgCtx, 10*time.Minute)
	defer podCancel()

	// read database and Redis credentials from the site's .env file for use in pod recreation
	dbUser, _ := fileutil.ReadEnvValue(h.sitesBase(), site.Name, "DB_USER")
	dbPass, _ := fileutil.ReadEnvValue(h.sitesBase(), site.Name, "DB_PASS")
	dbRootPass, _ := fileutil.ReadEnvValue(h.sitesBase(), site.Name, "DB_ROOT_PASS")
	redisPass, _ := fileutil.ReadEnvValue(h.sitesBase(), site.Name, "REDIS_PASS")

	// a legacy DB username with non-alphanumeric characters breaks phpMyAdmin's
	// definer check, so swap in an alphanumeric one before the pod is rebuilt —
	// CreateMariaDB then ensures it with the existing password and grants
	var oldDBUser string
	if dbUser != "" && !isAlnum(dbUser) {
		newDBUser, err := auth.GenerateDBUser()
		if err != nil {
			logger.Error("recreate: failed to generate DB user for site %s: %v", site.Name, err)
			return "", fmt.Errorf("RecreateSite: generate db user: %w", err)
		}

		// a half-migrated site is worse than an unmigrated one, so any write
		// failure puts the old name back and the recreate carries on with it
		if err := setSiteDBUser(siteDir, newDBUser); err != nil {
			logger.Warn("recreate: DB user migration aborted for site %s: %v", site.Name, err)
			if err := setSiteDBUser(siteDir, dbUser); err != nil {
				logger.Warn("recreate: failed to restore DB user for site %s: %v", site.Name, err)
			}
		} else {
			oldDBUser = dbUser
			dbUser = newDBUser
		}
	}

	// until the old user's objects are reassigned, a failed rebuild must leave
	// the site on its old username so the next recreate migrates it again
	revertDBUser := func() {
		if oldDBUser == "" {
			return
		}
		if err := setSiteDBUser(siteDir, oldDBUser); err != nil {
			logger.Warn("recreate: failed to restore DB user for site %s: %v", site.Name, err)
		}
	}

	// fetch the Varnish configuration for the site from the database, and if not present, seed default values and write the VCL file
	var varnishCfgJSON string
	if len(varnishKV) > 0 {
		vb, _ := json.Marshal(varnishKV)
		varnishCfgJSON = string(vb)
	} else {
		defaults, _ := config.DefaultsForType(models.ConfigVarnish)
		_ = db.SetConfigs(h.DB, site.ID, models.ConfigVarnish, defaults)
		allConfigs[models.ConfigVarnish] = defaults
		vb, _ := json.Marshal(defaults)
		varnishCfgJSON = string(vb)
		logger.Debug("seeded default varnish config for pre-existing site %d", site.ID)
	}

	// create the varnish directory and write the default VCL file based on the configuration, logging warnings for any errors encountered
	varnishDir := siteDir + "/varnish"
	if err := os.MkdirAll(varnishDir, 0755); err != nil {
		logger.Warn("could not create varnish dir for site %s: %v", site.Name, err)
	}

	// render the VCL content from the configuration and write it to the default.vcl file, logging warnings for any errors encountered
	if vclContent, err := config.RenderVarnish(varnishCfgJSON); err == nil {
		if err := os.WriteFile(varnishDir+"/default.vcl", []byte(vclContent), 0644); err != nil {
			logger.Warn("could not write varnish VCL for site %s: %v", site.Name, err)
		}
	}

	rm := modules.TypeModule(site.SiteType)

	// re-render nginx from the stored config so template changes reach existing sites
	if rm.HasPod() {
		nginxBlob, _ := json.Marshal(allConfigs[models.ConfigNginx])
		if main, err := config.RenderNginxMain(string(nginxBlob), site.SiteType); err == nil {
			_ = fileutil.WriteFile(siteDir, "nginx/nginx.conf", main, 0644)
		}
		burst := h.WPUpdate.Burst(ctx, site, siteDir)
		if siteConf, err := config.RenderNginxSite(string(nginxBlob), site.SiteType, config.VarnishEnabled(varnishCfgJSON), burst); err == nil {
			_ = fileutil.WriteFile(siteDir, "nginx/conf.d/site.conf", siteConf, 0644)
		}
	}

	siteUID := sftp.UIDForSite(site.ID)
	var loadPHPSMTP, loadAppSMTP func(context.Context, string) error

	switch site.SiteType {
	case models.SiteTypePHP, models.SiteTypeWordPress:
		loadPHPSMTP, err = h.preparePHPSMTP(site, siteDir, siteUID, allConfigs[models.ConfigPHP])
	case models.SiteTypeNode, models.SiteTypeDotNet, models.SiteTypePython:
		loadAppSMTP, err = h.prepareAppSMTP(site, siteUID)
	}
	if err != nil {
		revertDBUser()
		return "", err
	}

	// create the pod
	if err := rm.Create(podCtx, &modules.PodmanClientAdapter{Client: h.PodmanClient, PreparedImages: prepared}, modules.PodConfig{
		Site:        site,
		SiteUID:     siteUID,
		SiteDir:     hostSiteDir,
		LocalDir:    siteDir,
		Configs:     allConfigs,
		DBUser:      dbUser,
		DBPass:      dbPass,
		DBRootPass:  dbRootPass,
		RedisPass:   redisPass,
		LoadPHPSMTP: loadPHPSMTP,
		LoadAppSMTP: loadAppSMTP,
	}); err != nil {
		logger.Error("recreating pod for site %s — pod left in place for inspection: %v", site.Name, err)
		revertDBUser()
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
		return "", err
	}

	// confirm the pod is running after recreation, logging an error and returning an internal server error response if the pod does not reach a running state
	if !h.confirmPodRunning(bgCtx, site) {
		logger.Error("pod for site %d did not reach running state after recreate", site.ID)
		revertDBUser()
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
		return "", errPodNotRunning
	}

	// reassign the legacy user's definers and drop it now the pod is up, before
	// returning so a caller that exits cannot cut it short — a failure keeps the
	// old user so existing routines and views still resolve
	if oldDBUser != "" {
		migrateCtx, migrateCancel := context.WithTimeout(bgCtx, 10*time.Minute)
		err := h.migrateDBUser(migrateCtx, site, oldDBUser, dbUser, dbRootPass)
		migrateCancel()
		switch {
		case err != nil:
			logger.Warn("recreate: DB user cleanup incomplete for site %s, legacy user kept: %v", site.Name, err)
		case site.SiteType == models.SiteTypeWordPress:
			logger.Info("recreate: DB user migrated for site %s", site.Name)
		default:
			logger.Warn("recreate: DB user changed for site %s — an app with hardcoded credentials will need updating", site.Name)
		}
	}

	// Keep the site claim until any database upgrade is finished.
	h.maybeUpgradeMariaDB(bgCtx, site)

	// Return a previously stopped site to stopped before reporting success.
	status := models.StatusRunning
	if wasStopped {
		if err := h.Podman.StopPod(bgCtx, podman.PodName(site.Name)); err != nil {
			_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
			return "", fmt.Errorf("stop previously stopped site %s after rebuild: %w", site.Name, err)
		}
		status = models.StatusStopped
	}
	if err := db.UpdateSiteStatus(h.DB, site.ID, status); err != nil {
		return "", fmt.Errorf("save site %s status after rebuild: %w", site.Name, err)
	}

	return models.SiteStatusMap[status], nil
}

// apiRenameSite renames a site in place — the database schema, the site
// directory, the pod, the SFTP user, and the on-disk connection settings all
// move together. The work is synchronous, and a failure at any step is unwound
// back to the old name.
func (h *Handler) apiRenameSite(w http.ResponseWriter, r *http.Request) {

	// resolve the site from the request path and ensure the user has access to it
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	// define a struct to capture the expected JSON payload for the rename
	var req struct {
		Name string `json:"name"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		logger.Error("invalid rename payload for site %d: %v", site.ID, err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid request")
		return
	}

	// normalize the requested name and reject anything that cannot map to a pod or directory
	newName, err := NormalizeSiteName(req.Name)
	if err != nil {
		logger.Error("invalid site name for rename on site %d: %v", site.ID, err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid site name")
		return
	}
	if newName == site.Name {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "name unchanged")
		return
	}

	// a rename must not collide with another site's directory, pod, or logs
	existing, err := db.GetSiteByName(h.DB, newName)
	if err != nil {
		logger.Error("failed to check site name uniqueness for '%s': %v", newName, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if existing != nil {
		logger.Error("site name '%s' already exists", newName)
		apiutil.ErrorMsg(w, http.StatusConflict, "site name already exists")
		return
	}

	// capture the pre-rename state for the audit trail
	prior := db.SnapshotSite(h.DB, site.ID)
	oldName := site.Name

	// a reverse proxy carries no pod, directory, or database — the record and
	// the proxy's view of it are the whole rename
	if !modules.TypeModule(site.SiteType).HasPod() {
		site.Name = newName
		if err := db.UpdateSite(h.DB, site); err != nil {
			logger.Error("failed to rename site %d: %v", site.ID, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		h.refreshSiteDomains(site)
		*r = *r.WithContext(audit.WithStateContext(r.Context(), prior, db.SnapshotSite(h.DB, site.ID)))
		logger.Debug("reverse proxy site '%s' renamed to '%s'", oldName, newName)
		apiutil.JSON(w, http.StatusOK, site)
		return
	}

	// hold the site for the whole rename so no backup, restore, import, push or
	// delete can run against it while it moves; keyed by ID, so it survives the
	// name change
	claim, err := h.Backup.TryClaim(site.ID, backup.ClaimRename)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusConflict, err.Error())
		return
	}
	defer claim.Release()

	fresh, err := db.GetSiteByID(h.DB, site.ID)
	if err != nil {
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if fresh == nil || fresh.Name != oldName || fresh.SiteType != site.SiteType {
		apiutil.ErrorMsg(w, http.StatusConflict, "site changed before rename")
		return
	}
	site = fresh
	if err := db.ResolveActiveRuntime(h.DB, site); err != nil {
		siteRuntimeError(w, err)
		return
	}

	// the rename runs to completion regardless of the client connection
	bgCtx := context.Background()
	ctx, cancel := context.WithTimeout(bgCtx, 30*time.Minute)
	defer cancel()

	// resolve paths before starting the pod or changing either database
	oldDir, err := fileutil.SiteDir(h.sitesBase(), oldName)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid current site name — rename aborted")
		return
	}
	newDir, err := fileutil.SiteDir(h.sitesBase(), newName)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid new site name — rename aborted")
		return
	}
	if _, err := os.Lstat(newDir); !os.IsNotExist(err) {
		if err != nil {
			logger.Error("rename: check destination directory for site %s: %v", oldName, err)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not check destination directory — rename aborted")
		} else {
			apiutil.ErrorMsg(w, http.StatusConflict, "destination site directory already exists — rename aborted")
		}
		return
	}
	if exists, err := h.PodmanClient.PodExists(ctx, podman.PodName(newName)); err != nil {
		logger.Error("rename: check destination pod for site %s: %v", oldName, err)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not check destination pod — rename aborted")
		return
	} else if exists {
		apiutil.ErrorMsg(w, http.StatusConflict, "destination site pod already exists — rename aborted")
		return
	}

	// the database rename needs the pod up, so start it if it was stopped and
	// remember to put it back the way it was found
	wasRunning := site.SiteStatus == models.StatusRunning
	restoreStopped := !wasRunning
	defer func() {
		if restoreStopped {
			cleanup, cancel := context.WithTimeout(bgCtx, 2*time.Minute)
			defer cancel()
			if err := h.Podman.StopPod(cleanup, podman.PodName(site.Name)); err != nil {
				logger.Warn("rename: stopping pod for site %s: %v", site.Name, err)
			}
		}
	}()
	if !wasRunning {
		if err := h.Podman.StartPod(ctx, podman.PodName(oldName)); err != nil {
			logger.Error("rename: failed to start pod for site %d: %v", site.ID, err)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not start the site to rename it")
			return
		}
		if !h.confirmPodRunning(ctx, site) {
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "site did not start — rename aborted")
			return
		}
	}

	// take a snapshot before anything moves; without it there is nothing to fall back on
	backupID, err := h.Backup.Backup(ctx, site, "pre-rename")
	if err != nil {
		logger.Error("rename: pre-rename backup failed for site %s: %v", oldName, err)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "pre-rename backup failed — rename aborted")
		return
	}

	// read the connection settings the rename has to carry across
	oldDB, err := fileutil.ReadEnvValue(h.sitesBase(), oldName, "DB_NAME")
	if err != nil || oldDB == "" {
		oldDB = oldName
	}
	dbRenamed := modules.TypeModule(site.SiteType).HasDatabase() && oldDB != newName
	if dbRenamed {
		dbUser, _ := fileutil.ReadEnvValue(h.sitesBase(), oldName, "DB_USER")
		dbRootPass, _ := fileutil.ReadEnvValue(h.sitesBase(), oldName, "DB_ROOT_PASS")
		if err := h.renameDatabase(ctx, site, oldDB, newName, dbUser, dbRootPass, true); err != nil {
			logger.Error("rename: database rename failed for site %s: %v", oldName, err)
			if errors.Is(err, errRenameDatabaseRestore) {
				_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
				apiutil.ErrorMsg(w, http.StatusInternalServerError, fmt.Sprintf("database rename failed — rollback incomplete; pre-rename backup ID: %d", backupID))
				return
			}
			apiutil.ErrorMsg(w, http.StatusInternalServerError, "database rename failed — rename aborted")
			return
		}
	}

	dirMoved, sftpRenamed, recordRenamed, newPodAttempted := false, false, false, false

	// restore each completed step and keep the application down until its schema is back
	restore := func(ctx context.Context) error {
		if newPodAttempted {
			if err := h.removeRenamePod(ctx, newName); err != nil {
				return fmt.Errorf("remove renamed pod: %w", err)
			}
		}
		if !dirMoved {
			if err := h.removeRenamePod(ctx, oldName); err != nil {
				return fmt.Errorf("remove old pod: %w", err)
			}
		}
		if dirMoved {
			if err := os.Rename(newDir, oldDir); err != nil {
				return fmt.Errorf("restore site directory: %w", err)
			}
		}
		site.Name = oldName
		if recordRenamed {
			if err := db.UpdateSite(h.DB, site); err != nil {
				site.Name = newName
				return fmt.Errorf("restore site record: %w", err)
			}
		}
		if dbRenamed {
			if err := h.restoreRenameDatabase(ctx, site, newName, oldDB); err != nil {
				return fmt.Errorf("restore database: %w", err)
			}
			if err := setEnvValue(oldDir+"/.env", "DB_NAME", oldDB); err != nil {
				return fmt.Errorf("restore .env: %w", err)
			}
			if err := setWPConfigDBName(oldDir, oldDB); err != nil {
				return fmt.Errorf("restore wp-config.php: %w", err)
			}
		}
		if sftpRenamed {
			if err := h.SFTP.RenameUser(ctx, site.ID, newName, oldName); err != nil {
				return fmt.Errorf("restore SFTP account: %w", err)
			}
		}
		if err := h.createSitePod(ctx, site); err != nil {
			return fmt.Errorf("rebuild old pod: %w", err)
		}
		if !h.confirmPodRunning(ctx, site) {
			return errPodNotRunning
		}
		status := models.StatusRunning
		if !wasRunning {
			if err := h.Podman.StopPod(ctx, podman.PodName(oldName)); err != nil {
				return fmt.Errorf("stop restored pod: %w", err)
			}
			restoreStopped = false
			status = models.StatusStopped
		}
		return db.UpdateSiteStatus(h.DB, site.ID, status)
	}
	rollback := func(stage string, cause error) {
		logger.Error("rename: %s failed for site %s: %v — rolling back", stage, oldName, cause)
		cleanup, cancel := context.WithTimeout(bgCtx, 30*time.Minute)
		defer cancel()
		if err := restore(cleanup); err != nil {
			logger.Error("rename rollback: site %s: %v", oldName, err)
			_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusError)
			h.refreshSiteDomains(site)
			apiutil.ErrorMsg(w, http.StatusInternalServerError, fmt.Sprintf("%s failed — rollback incomplete; pre-rename backup ID: %d", stage, backupID))
			return
		}
		h.refreshSiteDomains(site)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, stage+" failed — rename rolled back")
	}

	// remove the old pod before moving its database files
	if err := h.removeRenamePod(ctx, oldName); err != nil {
		rollback("old pod removal", err)
		return
	}

	// move the site directory, which carries html, db, configs, and the local restic repo
	if err := os.Rename(oldDir, newDir); err != nil {
		rollback("site directory move", err)
		return
	}
	dirMoved = true

	// repoint the on-disk connection settings at the renamed schema
	if dbRenamed {
		if err := setEnvValue(newDir+"/.env", "DB_NAME", newName); err != nil {
			rollback("env rewrite", err)
			return
		}
		if err := setWPConfigDBName(newDir, newName); err != nil {
			rollback("wp-config rewrite", err)
			return
		}
	}

	// The SFTP account follows the site name and chroot directory.
	if err := h.SFTP.RenameUser(ctx, site.ID, oldName, newName); err != nil {
		rollback("sftp user", err)
		return
	}
	sftpRenamed = true

	// commit the new name before the pod is built, since every name the pod
	// derives comes from the record
	site.Name = newName
	if err := db.UpdateSite(h.DB, site); err != nil {
		rollback("site record", err)
		return
	}
	recordRenamed = true

	// stand the pod back up under the new name
	newPodAttempted = true
	if err := h.createSitePod(ctx, site); err != nil {
		rollback("pod rebuild", err)
		return
	}
	if !h.confirmPodRunning(ctx, site) {
		rollback("pod startup", errPodNotRunning)
		return
	}

	// repoint the proxy at the new name and leave the site as it was found
	h.refreshSiteDomains(site)
	go h.Proxy.WarmCaches(false)
	h.Proxy.PurgeRespCache(site.ID)
	if wasRunning {
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusRunning)
		site.SiteStatus = models.StatusRunning
	} else {
		if err := h.Podman.StopPod(ctx, podman.PodName(newName)); err != nil {
			rollback("stop renamed pod", err)
			return
		}
		restoreStopped = false
		_ = db.UpdateSiteStatus(h.DB, site.ID, models.StatusStopped)
		site.SiteStatus = models.StatusStopped
	}

	// record the rename in the audit trail and return the updated site
	*r = *r.WithContext(audit.WithStateContext(r.Context(), prior, db.SnapshotSite(h.DB, site.ID)))
	logger.Debug("site '%s' renamed to '%s'", oldName, newName)
	apiutil.JSON(w, http.StatusOK, site)
}

// apiPruneImages removes dangling images at an administrator's request.
func (h *Handler) apiPruneImages(w http.ResponseWriter, r *http.Request) {

	// run the prune against a bounded background context so a client
	// disconnect mid-request can't cancel the cleanup partway through
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	// prune dangling images and surface any failure to the caller, otherwise return the count of reclaimed images
	count, err := h.Podman.PruneImages(ctx)
	if err != nil {
		logger.Error("failed to prune dangling images: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// log and return the number of images reclaimed
	logger.Debug("pruned %d dangling image(s) via api", count)
	apiutil.JSON(w, http.StatusOK, map[string]int{"pruned": count})
}

// apiSiteClone handles the cloning of an existing site, creating a new site record with a unique name and port, copying configurations, and setting up SFTP credentials for the clone.
func (h *Handler) apiSiteClone(w http.ResponseWriter, r *http.Request) {

	// resolve the source site from the request path and ensure the user has access to it
	src, releaseSource, ok := h.ResolveSiteMutation(w, r)
	if !ok {
		return
	}
	handedOff := false
	defer func() {
		if !handedOff {
			releaseSource()
		}
	}()

	// disallow cloning of reverse proxy sites, returning a bad request response if the source site is of that type
	if src.SiteType == models.SiteTypeReverseProxy {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "reverse proxy sites cannot be cloned")
		return
	}

	if err := db.ResolveActiveRuntime(h.DB, src); err != nil {
		siteRuntimeError(w, err)
		return
	}

	// define a struct to capture the expected JSON payload for the clone request: the clone's name and its domain
	var req struct {
		Name   string `json:"name"`
		Domain string `json:"domain"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// normalize and validate the requested clone name before it reaches any filesystem path, podman object name, or shell command string
	name, err := NormalizeSiteName(req.Name)
	if err != nil {
		logger.Error("apiSiteClone: invalid clone name: %v", err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid clone name")
		return
	}
	req.Name = name

	// the clone is served on its own domain, validated the same way a domain added to any site is
	domain, err := domains.NormalizeDomain(req.Domain)
	if err != nil {
		logger.Error("apiSiteClone: invalid clone domain: %v", err)
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid domain: "+req.Domain)
		return
	}

	// the panel's own hostname must not be claimable by a site
	adminDomain, err := db.GetSetting(h.DB, "admin_domain")
	if err != nil {
		logger.Error("apiSiteClone: failed to read admin_domain: %v", err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if ad := strings.ToLower(strings.TrimSpace(adminDomain)); ad != "" && domain == ad {
		apiutil.ErrorMsg(w, http.StatusConflict, "domain is reserved for the panel")
		return
	}
	exists, err := db.DomainExists(h.DB, domain)
	if err != nil {
		logger.Error("apiSiteClone: failed to check domain '%s': %v", domain, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if exists {
		apiutil.ErrorMsg(w, http.StatusConflict, "domain already registered")
		return
	}
	taken, err := db.RPRouteDomainTaken(h.DB, domain, 0)
	if err != nil {
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if taken {
		apiutil.ErrorMsg(w, http.StatusConflict, "domain already registered")
		return
	}

	// check if a site with the requested clone name already exists in the database, returning a conflict response if it does
	existing, err := db.GetSiteByName(h.DB, req.Name)
	if err != nil {
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if existing != nil {
		apiutil.ErrorMsg(w, http.StatusConflict, "site name already exists")
		return
	}

	// obtain the next available port for the cloned site from the database, returning an internal server error response if no available port is found
	port, err := db.NextAvailablePort(h.DB)
	if err != nil {
		logger.Error("apiSiteClone: no available port for clone of site %d: %v", src.ID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// determine the PMA port for the cloned site based on whether the source site type has a database, adding 10000 to the assigned port if it does
	pmaPort := 0
	if modules.TypeModule(src.SiteType).HasDatabase() {
		pmaPort = port + 10000
	}

	// retrieve the authenticated user from the request context to associate the cloned site with the correct user ID
	user := auth.UserFromContext(r.Context())
	clone := &models.Site{
		UID:            user.ID,
		ParentID:       src.ID,
		Name:           req.Name,
		Port:           port,
		PHPVersion:     src.PHPVersion,
		SiteStatus:     models.StatusStopped,
		SiteType:       src.SiteType,
		RuntimeVersion: src.RuntimeVersion,
		Runtime:        src.Runtime,
		StartCommand:   src.StartCommand,
		PMAPort:        pmaPort,
	}

	// create the new site record in the database for the clone, returning an internal server error response if the creation fails
	claim, err := h.Backup.CreateClaimedSite(clone)
	if err != nil {
		logger.Error("apiSiteClone: failed to create clone record '%s': %v", req.Name, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	defer func() {
		if !handedOff {
			claim.Release()
		}
	}()

	// generate a random password for the SFTP user associated with the cloned site and handle any errors during password generation
	sftpPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	sftpUID := sftp.UIDForSite(clone.ID)
	if err := db.CreateSFTPCred(h.DB, &models.SFTPCred{
		SiteID:   clone.ID,
		Username: clone.Name,
		Password: sftpPass,
		UID:      sftpUID,
	}); err != nil {
		logger.Error("apiSiteClone: failed to create SFTP cred for clone %d: %v", clone.ID, err)
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if err := h.SFTP.AddUser(r.Context(), clone.Name, sftpPass, sftpUID); err != nil {
		logger.Error("apiSiteClone: failed to add SFTP user for clone %d: %v", clone.ID, err)
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not provision the cloned site's SFTP user")
		return
	}

	// the SFTP user lives outside the site row's cascade — every failure from
	// here until the response must remove it too
	provisioned := false
	defer func() {
		if provisioned {
			return
		}
		rbCtx, rbCancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer rbCancel()
		if err := h.SFTP.RemoveUser(rbCtx, clone.Name); err != nil {
			logger.Warn("apiSiteClone: rollback: failed to remove SFTP user for clone %s: %v", clone.Name, err)
		}
	}()

	// fetch all configuration key-value pairs for the source site from the database to be copied to the cloned site, returning an internal server error response if fetching fails
	srcConfigs, err := db.GetAllConfigsBySite(h.DB, src.ID)
	if err != nil {
		logger.Error("apiSiteClone: failed to fetch source configs for site %d: %v", src.ID, err)
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// SMTP credentials are bound to the source site. Keep SMTP disabled on the clone.
	if smtpSettings, ok := srcConfigs[models.ConfigSMTP]; ok {
		delete(smtpSettings, "password")
		smtpSettings["enabled"] = "false"
	}

	// copy IP rules and UA rules from the source site to the cloned site, logging warnings for any errors encountered during the copying process
	if srcIPRules, err := db.GetIPRules(h.DB, &src.ID); err == nil && len(srcIPRules) > 0 {
		cloneIPRules := make([]db.IPRule, len(srcIPRules))
		for i, r := range srcIPRules {
			cloneIPRules[i] = db.IPRule{ListType: r.ListType, CIDR: r.CIDR}
		}
		if err := db.ReplaceIPRules(h.DB, &clone.ID, cloneIPRules); err != nil {
			logger.Warn("apiSiteClone: failed to copy IP rules to clone %d: %v", clone.ID, err)
		}
	}

	// copy UA rules from the source site to the cloned site, logging warnings for any errors encountered during the copying process
	if srcUARules, err := db.GetUARules(h.DB, &src.ID); err == nil && len(srcUARules) > 0 {
		cloneUARules := make([]db.UARule, len(srcUARules))
		for i, r := range srcUARules {
			cloneUARules[i] = db.UARule{ListType: r.ListType, Pattern: r.Pattern}
		}
		if err := db.ReplaceUARules(h.DB, &clone.ID, cloneUARules); err != nil {
			logger.Warn("apiSiteClone: failed to copy UA rules to clone %d: %v", clone.ID, err)
		}
	}

	// copy WAF site override and plugins from the source site to the cloned site, logging warnings for any errors encountered during the copying process
	if wafOverride, err := db.GetWAFSiteOverride(h.DB, src.ID); err == nil {
		if wafOverride.Override != 0 || wafOverride.Exclusions != "" {
			if err := db.SaveWAFSiteOverride(h.DB, db.WAFSiteOverride{
				SiteID:     clone.ID,
				Override:   wafOverride.Override,
				Exclusions: wafOverride.Exclusions,
			}); err != nil {
				logger.Warn("apiSiteClone: failed to copy WAF override to clone %d: %v", clone.ID, err)
			}
		}
	}
	if wafPlugins, err := db.GetSitePlugins(h.DB, src.ID); err == nil && len(wafPlugins) > 0 {
		if err := db.SetSitePlugins(h.DB, clone.ID, wafPlugins); err != nil {
			logger.Warn("apiSiteClone: failed to copy WAF plugins to clone %d: %v", clone.ID, err)
		}
	}

	// copy crons from the source site to the cloned site, logging warnings for any errors encountered during the copying process
	if srcCrons, err := db.ListCrons(h.DB, src.ID); err == nil {
		for _, c := range srcCrons {
			if _, err := db.CreateCron(h.DB, &models.SiteCron{
				SiteID:   clone.ID,
				Label:    c.Label,
				Command:  c.Command,
				Schedule: c.Schedule,
				Enabled:  c.Enabled,
			}); err != nil {
				logger.Warn("apiSiteClone: failed to copy cron '%s' to clone %d: %v", c.Label, clone.ID, err)
			}
		}
	}

	// copy all configuration key-value pairs from the source site to the cloned site, returning an internal server error response if any copying fails
	for t, kv := range srcConfigs {
		if err := db.SetConfigs(h.DB, clone.ID, t, kv); err != nil {
			logger.Error("apiSiteClone: failed to copy config type %d to clone %d: %v", t, clone.ID, err)
			_ = db.DeleteSite(h.DB, clone.ID)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
	}

	// generate random passwords for the database user, database password, root password, and Redis password for the cloned site, handling any errors during password generation and cleaning up the clone record if necessary
	dbUser, err := auth.GenerateDBUser() // alphanum for this
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	dbPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	dbRootPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	redisPass, err := auth.GeneratePassword()
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// scaffold the clone site directory using the appropriate module for the site type, passing in the necessary configurations and credentials, and handle any errors during scaffolding by cleaning up the clone record and directory
	cloneSiteDir, err := fileutil.SiteDir(h.sitesBase(), clone.Name)
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}
	hostCloneSiteDir, err := fileutil.SiteDir(h.hostSitesBase(), clone.Name)
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}
	srcSiteDir, err := fileutil.SiteDir(h.sitesBase(), src.Name)
	if err != nil {
		_ = db.DeleteSite(h.DB, clone.ID)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// scaffold the clone site directory using the appropriate module for the site type, passing in the necessary configurations and credentials, and handle any errors during scaffolding by cleaning up the clone record and directory
	cm := modules.TypeModule(clone.SiteType)
	if err := cm.ScaffoldDir(cloneSiteDir, modules.ScaffoldConfig{
		Site:             clone,
		Configs:          srcConfigs,
		SiteUID:          sftpUID,
		DBUser:           dbUser,
		DBPass:           dbPass,
		DBRootPass:       dbRootPass,
		RedisPass:        redisPass,
		SkipCoreDownload: true,
	}); err != nil {
		logger.Error("apiSiteClone: scaffolding clone dir for %s: %v", clone.Name, err)
		_ = db.DeleteSite(h.DB, clone.ID)
		_ = os.RemoveAll(cloneSiteDir)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// copy the html directory from the source site to the cloned site using the 'cp' command, handling any errors during the copy process by cleaning up the clone record and directory
	if out, err := exec.CommandContext(r.Context(), "cp", "-a",
		srcSiteDir+"/html/.", cloneSiteDir+"/html/",
	).CombinedOutput(); err != nil {
		logger.Error("apiSiteClone: failed to copy html for %s: %v — %s", clone.Name, err, string(out))
		_ = db.DeleteSite(h.DB, clone.ID)
		_ = os.RemoveAll(cloneSiteDir)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}

	// cp -a preserves the source site's UID on every copied file, so the whole
	// cloned tree is reassigned to the clone's own SFTP UID
	fileutil.ChownTree(cloneSiteDir+"/html", sftpUID)

	// if the cloned site is of type WordPress, generate a wp-config.php file with the appropriate database and Redis credentials, write it to the cloned site's html directory, and handle any errors during writing or changing ownership
	if clone.SiteType == models.SiteTypeWordPress {
		wpCfgPath := cloneSiteDir + "/html/wp-config.php"
		wpConfig := wordpress.GenerateWPConfig(clone.Name, dbUser, dbPass, redisPass)
		if err := fileutil.WriteFile(cloneSiteDir, "html/wp-config.php", wpConfig, 0640); err != nil {
			logger.Warn("apiSiteClone: failed to write wp-config.php for clone %s: %v", clone.Name, err)
		}
		if err := os.Lchown(wpCfgPath, sftpUID, sftpUID); err != nil {
			logger.Warn("apiSiteClone: could not chown wp-config.php for clone %s: %v", clone.Name, err)
		}
	}

	// register the clone's domain last so no earlier failure leaves it cached in the proxy
	if err := db.CreateDomain(h.DB, &models.Domain{SiteID: clone.ID, Domain: domain}); err != nil {
		logger.Error("apiSiteClone: failed to save domain '%s' for clone %s: %v", domain, clone.Name, err)
		_ = db.DeleteSite(h.DB, clone.ID)
		_ = os.RemoveAll(cloneSiteDir)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	h.Proxy.AddDomain(domain, clone.Port, clone.ID, clone.Name)
	h.Proxy.ObtainCert(domain)

	// respond immediately — pod creation and DB clone run in the background
	provisioned = true
	apiutil.JSON(w, http.StatusAccepted, map[string]any{"id": clone.ID, "name": clone.Name})

	// create the pod for the cloned site in a separate goroutine, ensuring it is created with the appropriate configurations and credentials, and handle any errors during pod creation by cleaning up the clone record and directory
	handedOff = true
	h.Backup.Go(func(jobCtx context.Context) {
		defer releaseSource()
		defer claim.Release()
		podCtx, podCancel := context.WithTimeout(jobCtx, 10*time.Minute)
		defer podCancel()

		// create the pod for the cloned site using the appropriate module for the site type, passing in the necessary configurations and credentials, and handle any errors during pod creation by cleaning up the clone record and directory
		if err := cm.Create(podCtx, &modules.PodmanClientAdapter{Client: h.PodmanClient}, modules.PodConfig{
			Site:       clone,
			SiteUID:    sftpUID,
			SiteDir:    hostCloneSiteDir,
			LocalDir:   cloneSiteDir,
			Configs:    srcConfigs,
			DBUser:     dbUser,
			DBPass:     dbPass,
			DBRootPass: dbRootPass,
			RedisPass:  redisPass,
		}); err != nil {
			logger.Error("apiSiteClone: creating pod for clone %s: %v", clone.Name, err)
			rbCtx, rbCancel := context.WithTimeout(context.Background(), 5*time.Minute)
			_ = h.Podman.StopPod(rbCtx, podman.PodName(clone.Name))
			_ = h.Podman.RemoveSitePod(rbCtx, clone.Name)
			if err := h.SFTP.RemoveUser(rbCtx, clone.Name); err != nil {
				logger.Warn("apiSiteClone: rollback: failed to remove SFTP user for clone %s: %v", clone.Name, err)
			}
			rbCancel()
			h.Proxy.RemoveDomains([]string{domain})
			h.Proxy.ForgetSite(clone.ID, clone.Port)
			_ = db.DeleteSite(h.DB, clone.ID)
			_ = os.RemoveAll(cloneSiteDir)
			return
		}

		// confirm the pod is running after creation, logging an error and cleaning up the clone record and directory if the pod does not reach a running state
		if modules.TypeModule(src.SiteType).HasDatabase() {
			if err := h.cloneDatabase(podCtx, src, clone); err != nil {
				logger.Error("apiSiteClone: DB clone failed for %s → %s: %v", src.Name, clone.Name, err)
			} else if clone.SiteType == models.SiteTypeWordPress {

				// the copied DB still points at the source's domain
				if err := h.Backup.CloneSearchReplace(podCtx, src, clone); err != nil {
					logger.Error("apiSiteClone: search-replace failed for %s → %s: %v", src.Name, clone.Name, err)
				}
			}
		}

		// confirm the pod is running after creation, logging an error and cleaning up the clone record and directory if the pod does not reach a running state
		logger.Debug("apiSiteClone: clone '%s' created from source '%s'", clone.Name, src.Name)
		_ = db.UpdateSiteStatus(h.DB, clone.ID, models.StatusRunning)
	})
}

// apiSitePush pushes a site's files and/or database onto its parent or one of
// its own clones in the background. The target is backed up first and serves
// the maintenance page while it is overwritten.
func (h *Handler) apiSitePush(w http.ResponseWriter, r *http.Request) {

	// resolve the source site from the request path and ensure the user has access to it
	src, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}

	// define a struct to capture the target, what to push, and which paths to leave alone on the target
	var req struct {
		TargetID int64    `json:"target_id"`
		Files    bool     `json:"files"`
		Database bool     `json:"database"`
		Exclude  []string `json:"exclude"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}
	if !req.Files && !(req.Database && modules.TypeModule(src.SiteType).HasDatabase()) {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "nothing selected to push")
		return
	}

	// validate the exclusions before they reach the wipe or the copy
	exclude, err := backup.CleanPushExcludes(req.Exclude)
	if err != nil {
		logger.Error("apiSitePush: invalid exclusions for site %d: %v", src.ID, err)
		apiutil.Error(w, http.StatusBadRequest, err)
		return
	}

	// an omitted target means the source's parent
	targetID := req.TargetID
	if targetID == 0 {
		targetID = src.ParentID
	}
	if targetID == 0 || targetID == src.ID {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "no push target")
		return
	}

	// fetch the site the source will be pushed onto
	dst, err := db.GetSiteByID(h.DB, targetID)
	if err != nil {
		logger.Error("apiSitePush: failed to retrieve target site %d: %v", targetID, err)
		apiutil.Error(w, http.StatusInternalServerError, err)
		return
	}
	if dst == nil {
		apiutil.ErrorMsg(w, http.StatusNotFound, "target site not found")
		return
	}

	// a push only ever runs along a clone relationship, in either direction
	if dst.ID != src.ParentID && dst.ParentID != src.ID {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "target must be this site's parent or one of its clones")
		return
	}

	// ResolveSite only proved access to the source; the target is the site being
	// overwritten, so ownership is enforced on it as well
	user := auth.UserFromContext(r.Context())
	if user.Role != models.RoleAdmin {
		allowed, err := db.CanAccessSite(h.DB, dst.ID, user.ID)
		if err != nil {
			logger.Error("apiSitePush: failed to check access for user %d on target site %d: %v", user.ID, dst.ID, err)
			apiutil.Error(w, http.StatusInternalServerError, err)
			return
		}
		if !allowed {
			logger.Error("apiSitePush: user %d cannot access target site %d", user.ID, dst.ID)
			apiutil.ErrorMsg(w, http.StatusForbidden, "forbidden")
			return
		}
	}
	if dst.SiteType != src.SiteType {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "source and target site types differ")
		return
	}
	if src.SiteStatus != models.StatusRunning || dst.SiteStatus != models.StatusRunning {
		apiutil.ErrorMsg(w, http.StatusConflict, "both sites must be running")
		return
	}

	// claim both sites, refusing while either has another job running
	claim, err := h.Backup.BeginPush(src.ID, dst.ID)
	if err != nil {
		apiutil.ErrorMsg(w, http.StatusConflict, err.Error())
		return
	}

	// run the push in the background; the outcome is reported through push-status
	opts := backup.PushOptions{Files: req.Files, Database: req.Database, Exclude: exclude}
	h.Backup.Go(func(jobCtx context.Context) {
		err := h.Backup.Push(jobCtx, src, dst, opts)
		h.Backup.EndPush(claim, err)
		if err != nil {
			logger.Error("apiSitePush: push '%s' → '%s': %v", src.Name, dst.Name, err)
			return
		}
		logger.Debug("apiSitePush: pushed '%s' onto '%s'", src.Name, dst.Name)
	})

	logger.Debug("apiSitePush: queued push '%s' → '%s'", src.Name, dst.Name)
	apiutil.JSON(w, http.StatusAccepted, map[string]string{"status": "push started"})
}

// apiSitePushStatus reports whether a push from this clone is running and the
// error from the last one, if it failed.
func (h *Handler) apiSitePushStatus(w http.ResponseWriter, r *http.Request) {
	site, ok := h.ResolveSite(w, r)
	if !ok {
		return
	}
	active, errMsg := h.Backup.PushJobStatus(site.ID)
	apiutil.JSON(w, http.StatusOK, map[string]any{"active": active, "error": errMsg})
}
