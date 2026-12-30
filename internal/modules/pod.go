// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package modules

import (
	"context"
	"fmt"
	"strings"

	"podnest/internal/models"
)

// PullImagesAndCreatePod pulls the module's images (plus varnish when it is
// enabled for the site) and creates the site pod.
func PullImagesAndCreatePod(ctx context.Context, client PodmanClient, cfg PodConfig, podName string, imgs []string) error {

	family, id := models.RuntimeSelection(cfg.Site)
	if family != "" && (cfg.Site.Runtime.Image() == "" || cfg.Site.Runtime.Family != family || cfg.Site.Runtime.ID != id) {
		return fmt.Errorf("site %s needs an active runtime selection", cfg.Site.Name)
	}

	for _, img := range withVarnish(imgs, cfg.Configs[models.ConfigVarnish]) {
		if err := client.PullImage(ctx, img); err != nil {
			return fmt.Errorf("pull %s: %w", img, err)
		}
	}
	if _, err := client.CreatePod(ctx, podName, cfg.Site); err != nil {
		return fmt.Errorf("create pod %s: %w", podName, err)
	}
	return nil
}

// SiteContainersRunning reports whether every required member of the site pod is running.
func SiteContainersRunning(site *models.Site, varnishEnabled bool, containers []models.ContainerHealth) bool {
	m := TypeModule(site.SiteType)
	roles := []string{"nginx"}
	if m.HasDatabase() {
		roles = append(roles, "db", "pma")
	}
	if m.HasRedis() {
		roles = append(roles, "redis")
	}
	if role := m.RuntimeContainerRole(); role != "" {
		roles = append(roles, role)
	}
	if varnishEnabled {
		roles = append(roles, "varnish")
	}

	running := make(map[string]bool, len(containers))
	for _, container := range containers {
		running[container.Name] = strings.EqualFold(container.Status, "running")
	}
	for _, role := range roles {
		if !running[ContainerName(site.Name, role)] {
			return false
		}
	}
	return true
}

// SiteImages lists the image references needed to provision a site's pod.
func SiteImages(site *models.Site, varnish map[string]string) []string {
	return withVarnish(TypeModule(site.SiteType).Images(site), varnish)
}

func withVarnish(images []string, varnish map[string]string) []string {
	if varnish["enabled"] == "true" {
		return append(append([]string(nil), images...), models.ImgVarnish)
	}
	return images
}
