// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package modules

import (
	"context"
	"net/http"
	"time"

	"podnest/internal/models"
)

// SiteResolver resolves and authorises a site from an HTTP request.
// Passed to feature modules at route registration time.
type SiteResolver func(w http.ResponseWriter, r *http.Request) (*models.Site, bool)

// SiteMutationResolver authorizes a change and returns the site's release function.
type SiteMutationResolver func(w http.ResponseWriter, r *http.Request) (*models.Site, func(), bool)

// SiteTypeModule is implemented by every site-type module.
// The platform calls these methods; no switch statements on SiteType exist outside modules.
type SiteTypeModule interface {
	// TypeID returns the models.SiteType* constant this module handles.
	TypeID() int

	// Label returns the human-readable name shown in the UI.
	Label() string

	// Images returns the ordered list of container images to pull before pod creation.
	Images(site *models.Site) []string

	// Create provisions all containers for a newly created site pod.
	Create(ctx context.Context, client PodmanClient, cfg PodConfig) error

	// SeedConfigs returns the default KV config maps for this site type.
	SeedConfigs() map[int]map[string]string

	// Tabs returns the ordered list of tab descriptors this type contributes to site detail.
	Tabs(site *models.Site) []TabDescriptor

	// ScaffoldDir performs any filesystem setup needed after DB record creation.
	ScaffoldDir(dir string, cfg ScaffoldConfig) error

	// StartupTimeout returns how long to poll for all containers to reach running state.
	StartupTimeout() time.Duration

	// HasPHPFPM reports whether this site type runs a PHP-FPM container.
	HasPHPFPM() bool

	// HasRedis reports whether this site type runs a Redis container.
	HasRedis() bool

	// HasPod reports whether this site type provisions a Podman pod.
	HasPod() bool

	// HasSFTP reports whether this site type has SFTP credentials.
	HasSFTP() bool

	// HasDatabase reports whether this site type provisions a MariaDB container.
	HasDatabase() bool

	// HasCronSupport reports whether this site type has an execable runtime container.
	HasCronSupport() bool

	// RuntimeContainerRole returns the container role name used for cron exec ("php", "app", "").
	// Returns empty string for site types with no execable runtime.
	RuntimeContainerRole() string
}

// FeatureModule is implemented by per-site feature modules (WAF, backups, crons, etc.)
type FeatureModule interface {
	// FeatureID returns a unique string key for this feature.
	FeatureID() string

	// AppliesTo reports whether this feature is available for the given site type.
	AppliesTo(siteType int) bool

	// Tabs returns any tab descriptors this feature contributes to site detail.
	Tabs(site *models.Site) []TabDescriptor

	// RegisterRoutes mounts this feature's HTTP handlers onto the provided mux.
	RegisterRoutes(mux *http.ServeMux, resolve SiteResolver)

	// OnSiteCreate is called after a site record and pod are created; may be a no-op.
	OnSiteCreate(ctx context.Context, site *models.Site) error

	// OnSiteDelete is called before a site pod and record are removed; may be a no-op.
	OnSiteDelete(ctx context.Context, site *models.Site) error
}

// TabDescriptor describes a single tab contributed by a module to the site detail page.
type TabDescriptor struct {
	// ID is a unique slug used for the ?tab= query param and CSS targeting.
	ID string

	// Label is the text shown in the tab bar.
	Label string

	// Template is the path to the Go template partial for this tab's content panel.
	Template string

	// Data is an optional function returning additional data for this tab's template.
	// Called once per page render; may be nil when all data is in SiteDetailPageData.
	Data func(site *models.Site) (any, error)
}

// PodmanClient is the interface the platform exposes to type modules for container operations.
// Decouples modules from the concrete podman.Client type.
type PodmanClient interface {
	CreatePod(ctx context.Context, name string, site *models.Site) (string, error)
	CreateContainer(ctx context.Context, cfg ContainerConfig) error
	ContainerExists(ctx context.Context, name string) (bool, error)
	RemoveContainer(ctx context.Context, name string) error
	StartContainer(ctx context.Context, name string) error
	PullImage(ctx context.Context, image string) error
	RemovePod(ctx context.Context, name string) error
	WaitForMariaDB(ctx context.Context, containerName, rootPass string) error
	EnsureMariaDBUser(ctx context.Context, containerName, rootPass, dbName, dbUser, dbPass string) error
}

// Mount describes a bind mount or tmpfs for a container.
type Mount struct {
	Type        string
	Source      string
	Destination string
	Options     []string
}

// ContainerConfig holds all parameters needed to create a single container.
type ContainerConfig struct {
	Name       string
	Image      string
	PodName    string
	Env        map[string]string
	Labels     map[string]string
	Mounts     []Mount
	Command    []string
	Entrypoint []string
	User       string
	WorkingDir string
	CapAdd     []string
	CapDrop    []string
	SecOpts    []string
	ReadOnly   bool
}

// PodConfig holds everything a type module needs to provision containers.
type PodConfig struct {
	Site       *models.Site
	Configs    map[int]map[string]string
	SiteDir    string
	LocalDir   string
	SiteUID    int
	DBUser     string
	DBPass     string
	DBRootPass string
	RedisPass  string

	// LoadPHPSMTP provisions credentials after the PHP container starts.
	LoadPHPSMTP func(ctx context.Context, container string) error
	// LoadAppSMTP provisions SMTP settings before the application starts.
	LoadAppSMTP func(ctx context.Context, container string) error
}

// ScaffoldConfig holds everything a type module needs for filesystem setup.
type ScaffoldConfig struct {
	Site             *models.Site
	Configs          map[int]map[string]string
	SiteUID          int
	DBUser           string
	DBPass           string
	DBRootPass       string
	RedisPass        string
	SkipCoreDownload bool
}

// registry holds all registered modules; populated at startup in cmd/serve.go.
var (
	typeModules    []SiteTypeModule
	featureModules []FeatureModule
)

// RegisterType registers a site type module; called once per module at startup.
func RegisterType(m SiteTypeModule) {
	typeModules = append(typeModules, m)
}

// RegisterFeature registers a feature module; called once per module at startup.
func RegisterFeature(m FeatureModule) {
	featureModules = append(featureModules, m)
}

// TypeModule returns the registered SiteTypeModule for the given type ID, or nil.
func TypeModule(typeID int) SiteTypeModule {
	for _, m := range typeModules {
		if m.TypeID() == typeID {
			return m
		}
	}
	return nil
}

// AllTypeModules returns all registered site type modules in registration order.
func AllTypeModules() []SiteTypeModule { return typeModules }

// FeaturesFor returns all feature modules that apply to the given site type.
func FeaturesFor(siteType int) []FeatureModule {
	var out []FeatureModule
	for _, f := range featureModules {
		if f.AppliesTo(siteType) {
			out = append(out, f)
		}
	}
	return out
}

// TabsFor returns the combined tab descriptors for a site from both its type module
// and all applicable feature modules. Not yet called — wired in when the tab
// rendering system is implemented post-JS refactor.
func TabsFor(site *models.Site) []TabDescriptor {
	var tabs []TabDescriptor
	if m := TypeModule(site.SiteType); m != nil {
		tabs = append(tabs, m.Tabs(site)...)
	}
	for _, f := range FeaturesFor(site.SiteType) {
		tabs = append(tabs, f.Tabs(site)...)
	}
	return tabs
}

// AllFeatureModules returns all registered feature modules in registration order.
func AllFeatureModules() []FeatureModule { return featureModules }
