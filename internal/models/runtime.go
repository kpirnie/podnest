// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package models

// Runtime is a permanent version identity and its current lifecycle state.
type Runtime struct {
	Family  string `json:"family"`
	ID      int    `json:"id"`
	Version string `json:"version"`
	State   string `json:"state"`
}

// RuntimeSelection returns the applicable family and effective version ID.
func RuntimeSelection(site *Site) (string, int) {
	id := 0
	if site.RuntimeVersion != nil {
		id = *site.RuntimeVersion
	}
	switch site.SiteType {
	case SiteTypeWordPress, SiteTypePHP:
		return "php", site.PHPVersion
	case SiteTypeNode:
		if site.RuntimeVersion == nil {
			id = 2
		}
		return "node", id
	case SiteTypeDotNet:
		if site.RuntimeVersion == nil {
			id = 1
		}
		return "dotnet", id
	case SiteTypePython:
		if site.RuntimeVersion == nil {
			id = 4
		}
		return "python", id
	}
	return "", 0
}

// Image returns the image for an authorized runtime selection.
func (r *Runtime) Image() string {
	if r == nil || r.State != "active" {
		return ""
	}
	switch r.Family {
	case "php":
		return ImgPHPBase + r.Version + "-latest"
	case "node":
		return ImgNode + r.Version + "-alpine"
	case "dotnet":
		return ImgDotNet + r.Version
	case "python":
		return ImgPython + r.Version + "-slim"
	}
	return ""
}
