// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package podman

import (
	"context"
	"encoding/hex"
	"fmt"
	"net/url"
	"path/filepath"
	"strings"
)

func imageID(raw string) (string, error) {
	id := strings.TrimPrefix(raw, "sha256:")
	if b, err := hex.DecodeString(id); err != nil || len(b) != 32 {
		return "", fmt.Errorf("missing or invalid Podman image ID")
	}
	return id, nil
}

// LocalImageID resolves a local image reference to its immutable image ID.
func (c *Client) LocalImageID(ctx context.Context, ref string) (string, error) {
	var image struct {
		ID string `json:"Id"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/images/"+url.PathEscape(ref)+"/json", &image); err != nil {
		return "", fmt.Errorf("inspect local image %s: %w", ref, err)
	}
	return imageID(image.ID)
}

// GlobalReplacement identifies a managed standalone container and reports whether
// the image or configuration revision requires replacement.
func (c *Client) GlobalReplacement(ctx context.Context, spec ContainerSpec) (id string, replace bool, err error) {
	exists, err := c.ContainerExists(ctx, spec.Name)
	if err != nil || !exists {
		return "", false, err
	}
	var current struct {
		ID        string `json:"Id"`
		Image     string
		Name      string
		Pod       *string
		IsInfra   bool
		IsService bool
		Mounts    []Mount
		Config    struct {
			Labels map[string]string
		}
	}
	if err := c.get(ctx, "/v4.0.0/libpod/containers/"+url.PathEscape(spec.Name)+"/json", &current); err != nil {
		return "", false, err
	}
	b, idErr := hex.DecodeString(current.ID)
	if idErr != nil || len(b) != 32 || current.Name != spec.Name || current.Pod == nil ||
		*current.Pod != "" || current.IsInfra || current.IsService {
		return "", false, fmt.Errorf("cannot verify ownership of container %s", spec.Name)
	}
	// Legacy containers have no ownership label. Require every installation-specific bind.
	for _, want := range spec.Mounts {
		found := false
		for _, actual := range current.Mounts {
			if actual.Type == "bind" && actual.Source != "" &&
				filepath.Clean(actual.Source) == filepath.Clean(want.Source) && actual.Destination == want.Destination {
				found = true
				break
			}
		}
		if !found {
			return "", false, fmt.Errorf("cannot verify managed mounts of container %s", spec.Name)
		}
	}
	oldImage, err := imageID(current.Image)
	if err != nil {
		return "", false, err
	}
	replace = oldImage != spec.Image
	for key, value := range spec.Labels {
		replace = replace || current.Config.Labels[key] != value
	}
	return current.ID, replace, nil
}
