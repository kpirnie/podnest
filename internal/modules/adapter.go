// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package modules

import (
	"context"
	"fmt"
	"net/url"

	"podnest/internal/models"
	"podnest/internal/podman"
)

// PodmanClientAdapter wraps *podman.Client to satisfy PodmanClient.
// The Client field is exposed for Phase 1 shims in type module stubs.
type PodmanClientAdapter struct {
	Client         *podman.Client
	PreparedImages map[string]string
}

// CreatePod delegates to the underlying podman client.
func (a *PodmanClientAdapter) CreatePod(ctx context.Context, name string, site *models.Site) (string, error) {
	return a.Client.CreatePod(ctx, name, site)
}

// CreateContainer translates modules.ContainerConfig to podman.ContainerSpec.
func (a *PodmanClientAdapter) CreateContainer(ctx context.Context, cfg ContainerConfig) error {
	image, err := a.imageReference(cfg.Image)
	if err != nil {
		return err
	}
	mounts := make([]podman.Mount, len(cfg.Mounts))
	for i, m := range cfg.Mounts {
		mounts[i] = podman.Mount{
			Type:        m.Type,
			Source:      m.Source,
			Destination: m.Destination,
			Options:     m.Options,
		}
	}

	spec := podman.ContainerSpec{
		Name:       cfg.Name,
		Image:      image,
		Pod:        cfg.PodName,
		Env:        cfg.Env,
		Labels:     cfg.Labels,
		Mounts:     mounts,
		Command:    cfg.Command,
		Entrypoint: cfg.Entrypoint,
		User:       cfg.User,
		WorkingDir: cfg.WorkingDir,
		CapAdd:     cfg.CapAdd,
		CapDrop:    cfg.CapDrop,
		SecOpts:    cfg.SecOpts,
		ReadOnlyFS: cfg.ReadOnly,
		// NONE overrides any HEALTHCHECK baked into the image — probes would
		// hit the site itself, and container state comes from podman events
		Healthcheck: &podman.HealthcheckConfig{Test: []string{"NONE"}},
	}

	_, err = a.Client.CreateContainer(ctx, spec)
	return err
}

// ImageStartup returns the entrypoint and default command of a local image.
func (a *PodmanClientAdapter) ImageStartup(ctx context.Context, image string) ([]string, []string, error) {
	var inspect struct {
		Config struct {
			Entrypoint []string `json:"Entrypoint"`
			Cmd        []string `json:"Cmd"`
		} `json:"Config"`
	}
	ref, err := a.imageReference(image)
	if err != nil {
		return nil, nil, err
	}
	path := "/v4.0.0/libpod/images/" + url.PathEscape(ref) + "/json"
	if err := a.Client.GetJSON(ctx, path, &inspect); err != nil {
		return nil, nil, err
	}
	return inspect.Config.Entrypoint, inspect.Config.Cmd, nil
}

// StartContainer delegates to the underlying podman client.
func (a *PodmanClientAdapter) StartContainer(ctx context.Context, name string) error {
	return a.Client.StartContainer(ctx, name)
}

// ContainerExists delegates to the underlying podman client.
func (a *PodmanClientAdapter) ContainerExists(ctx context.Context, name string) (bool, error) {
	return a.Client.ContainerExists(ctx, name)
}

// RemoveContainer delegates to the underlying podman client.
func (a *PodmanClientAdapter) RemoveContainer(ctx context.Context, name string) error {
	return a.Client.RemoveContainer(ctx, name)
}

// PullImage refreshes the image unless it was already prepared for this operation.
func (a *PodmanClientAdapter) PullImage(ctx context.Context, image string) error {
	if a.PreparedImages != nil {
		_, err := a.imageReference(image)
		return err
	}
	return a.Client.PullImage(ctx, image)
}

func (a *PodmanClientAdapter) imageReference(ref string) (string, error) {
	if a.PreparedImages == nil {
		return ref, nil
	}
	if id := a.PreparedImages[ref]; id != "" {
		return id, nil
	}
	return "", fmt.Errorf("image %s was not prepared for recreation", ref)
}

// RemovePod delegates to the underlying podman client.
func (a *PodmanClientAdapter) RemovePod(ctx context.Context, name string) error {
	return a.Client.RemovePod(ctx, name)
}

// WaitForMariaDB delegates to the underlying podman client.
func (a *PodmanClientAdapter) WaitForMariaDB(ctx context.Context, containerName, rootPass string) error {
	return a.Client.WaitForMariaDB(ctx, containerName, rootPass)
}

// EnsureMariaDBUser delegates to the underlying podman client.
func (a *PodmanClientAdapter) EnsureMariaDBUser(ctx context.Context, containerName, rootPass, dbName, dbUser, dbPass string) error {
	return a.Client.EnsureMariaDBUser(ctx, containerName, rootPass, dbName, dbUser, dbPass)
}
