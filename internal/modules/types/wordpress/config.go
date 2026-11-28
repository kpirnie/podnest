// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package wordpress

import (
	"maps"

	"podnest/internal/config"
	"podnest/internal/models"
)

// seedConfigs returns the default config maps for a WordPress site.
func seedConfigs() map[int]map[string]string {
	// New WordPress sites target a 512 MiB planning budget. The settings are
	// persisted per site so operators can tune individual workloads.
	nginx := config.NginxDefaultsForSiteType(models.SiteTypeWordPress)
	nginx["fastcgi_cache_max_size"] = "24m"
	nginx["fastcgi_cache_zone_size"] = "4m"

	php := maps.Clone(config.DefaultPHP)
	php["pm"] = "ondemand"
	php["pm_max_children"] = "2"

	mariaDB := maps.Clone(config.DefaultMariaDB)
	mariaDB["innodb_buffer_pool_size"] = "128M"
	mariaDB["innodb_log_buffer_size"] = "16M"

	valkey := maps.Clone(config.DefaultRedis)
	valkey["maxmemory"] = "32mb"

	proxyCache := maps.Clone(config.DefaultProxyCache)
	proxyCache["memory"] = "24M"

	return map[int]map[string]string{
		models.ConfigNginx:      nginx,
		models.ConfigPHP:        php,
		models.ConfigMariaDB:    mariaDB,
		models.ConfigRedis:      valkey,
		models.ConfigVarnish:    config.DefaultVarnish,
		models.ConfigProxyCache: proxyCache,
		models.ConfigSMTP:       config.DefaultSMTP,
	}
}
