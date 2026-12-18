// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package main

// This file defines the upgrade subcommand — updates the panel, refreshes
// images, and recreates site pods.
import (
	"fmt"
	"os/user"
	"path/filepath"
	"strings"
	"time"

	"podnest/internal/models"

	"github.com/spf13/cobra"
)

// upgradeCmd updates PodNest and refreshes every image and site pod.
var upgradeCmd = &cobra.Command{
	Use:   "upgrade",
	Short: "Update PodNest, pull all images, recreate every site pod, and clean up disposable scanner containers",
	RunE: func(cmd *cobra.Command, args []string) error {
		return runUpgrade()
	},
}

// wire up the upgrade subcommand
func init() {
	rootCmd.AddCommand(upgradeCmd)
}

// runUpgrade chains update, pull-images and site recreation. The panel
// cleans up disposable containers after a successful recreation.
func runUpgrade() error {
	s, err := loadState()
	if err != nil {
		return err
	}

	lock, err := lockPanelUpdate()
	if err != nil {
		return err
	}
	defer lock.Close()

	// Verify the original key file before updating the service.
	u, err := user.Lookup(s.User)
	if err != nil {
		return err
	}
	if err := checkPNEnv(filepath.Join(u.HomeDir, pnEnvName)); err != nil {
		return fmt.Errorf("restore the original PN_SECRET_KEY before upgrading: %w", err)
	}
	if err := ensureUnitEnvFile(s.UnitPath); err != nil {
		return err
	}

	if err := updatePanel(); err != nil {
		return err
	}
	s, err = loadState()
	if err != nil {
		return err
	}

	// update just restarted the service — the recreate runs inside its container
	fmt.Println(">>> Waiting for the podnest container")
	if !waitForContainer(s, "podnest", 120) {
		return fmt.Errorf("podnest container did not come up after the update")
	}

	// Wait for the new panel to finish site startup before refreshing images.
	fmt.Println(">>> Waiting for PodNest site startup")
	if err := userRun(s.User, s.UID, "podman", "exec", "podnest",
		"podnest", "recreate", "--wait-ready", "--app-path", "/opt/podnest",
	); err != nil {
		return fmt.Errorf("PodNest is not ready to recreate sites: %w", err)
	}
	if err := runPullImages(models.ImgSFTP, models.ImgFail2Ban); err != nil {
		return err
	}

	fmt.Println(">>> Recreating site pods")
	if err := userRun(s.User, s.UID, "podman", "exec", "podnest",
		"podnest", "recreate", "--all", "--refresh-globals", "--cleanup", "--app-path", "/opt/podnest",
	); err != nil {
		return fmt.Errorf("site recreate failed: %w", err)
	}

	return nil
}

// waitForContainer polls until the named container is running, one second per attempt
func waitForContainer(s *State, name string, attempts int) bool {
	for i := 0; i < attempts; i++ {
		out, err := userOut(s.User, s.UID, "podman", "container", "inspect", name, "--format", "{{.State.Running}}")
		if err == nil && strings.TrimSpace(out) == "true" {
			return true
		}
		time.Sleep(time.Second)
	}
	return false
}
