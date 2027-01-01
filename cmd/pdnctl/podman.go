// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package main

// This file defines the podman inspection subcommands — images, containers,
// pull-images, and pod-restart — thin rootless-podman wrappers run as the
// podnest service user.
import (
	"context"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/user"
	"path/filepath"
	"strings"
	"time"

	"github.com/spf13/cobra"
)

// imagesCmd lists the podman images owned by the podnest user
var imagesCmd = &cobra.Command{
	Use:   "images",
	Short: "Show the current podman images",
	RunE: func(cmd *cobra.Command, args []string) error {
		s, err := loadState()
		if err != nil {
			return err
		}
		return userRun(s.User, s.UID, "podman", "images")
	},
}

// containersCmd lists the running podman containers owned by the podnest user
var containersCmd = &cobra.Command{
	Use:   "containers",
	Short: "Show the currently running podman containers",
	RunE: func(cmd *cobra.Command, args []string) error {
		s, err := loadState()
		if err != nil {
			return err
		}
		return userRun(s.User, s.UID, "podman", "ps")
	},
}

// pullImagesCmd re-pulls every tagged image already present on the host
var pullImagesCmd = &cobra.Command{
	Use:   "pull-images",
	Short: "Pull updated images and prune dangling images",
	RunE: func(cmd *cobra.Command, args []string) error {
		return runPullImages()
	},
}

// pruneImagesCmd removes dangling images through the panel.
var pruneImagesCmd = &cobra.Command{
	Use:   "prune-images",
	Short: "Remove dangling Podman images",
	Args:  cobra.NoArgs,
	RunE: func(cmd *cobra.Command, args []string) error {
		s, err := loadState()
		if err != nil {
			return err
		}

		fmt.Println(">>> Pruning dangling images")
		if err := pruneImages(s); err != nil {
			return err
		}

		fmt.Println(">>> Image cleanup complete")
		return nil
	},
}

// podRestartCmd restarts the pod belonging to a single site
var podRestartCmd = &cobra.Command{
	Use:   "pod-restart <site>",
	Short: "Restart a specific site's pod",
	Args:  cobra.ExactArgs(1),
	RunE: func(cmd *cobra.Command, args []string) error {
		s, err := loadState()
		if err != nil {
			return err
		}
		return userRun(s.User, s.UID, "podman", "exec", "podnest",
			"podnest", "restart-site",
			"--app-path", "/opt/podnest",
			"--socket", "/run/podman/podman.sock",
			"--", args[0],
		)
	},
}

// fixPermissionsCmd repairs filesystem permissions for a single hosted site.
var fixPermissionsCmd = &cobra.Command{
	Use:   "fix-permissions <site>",
	Short: "Repair a site's filesystem ownership and permissions",
	Args:  cobra.ExactArgs(1),
	RunE: func(cmd *cobra.Command, args []string) error {
		s, err := loadState()
		if err != nil {
			return err
		}
		return userRun(s.User, s.UID, "podman", "exec", "podnest",
			"podnest", "fix-permissions",
			"--app-path", "/opt/podnest",
			"--", args[0],
		)
	},
}

// wire up the podman subcommands
func init() {
	rootCmd.AddCommand(imagesCmd, containersCmd, pullImagesCmd, pruneImagesCmd, podRestartCmd, fixPermissionsCmd)
}

// runPullImages pulls a fresh copy of every tagged image on the host, reporting
// failures per image rather than aborting the whole run
func runPullImages() error {
	s, err := loadState()
	if err != nil {
		return err
	}

	out, err := userOut(s.User, s.UID, "podman", "images", "--format", "{{.Repository}}:{{.Tag}}")
	if err != nil {
		return err
	}

	seen := map[string]bool{}
	failed := 0
	for _, ref := range strings.Split(strings.TrimSpace(out), "\n") {
		ref = strings.TrimSpace(ref)
		// dangling layers carry no usable tag, so a pull of one can only fail
		if ref == "" || strings.Contains(ref, "<none>") || seen[ref] {
			continue
		}
		seen[ref] = true
		fmt.Printf(">>> Pulling %s\n", ref)
		if err := userRun(s.User, s.UID, "podman", "pull", ref); err != nil {
			fmt.Printf("WARNING: could not pull %s: %v\n", ref, err)
			failed++
		}
	}

	if failed > 0 {
		return fmt.Errorf("%d image(s) failed to pull", failed)
	}
	fmt.Println(">>> Pruning dangling images")
	if err := pruneImages(s); err != nil {
		fmt.Printf("WARNING: could not prune dangling images: %v\n", err)
	}
	return nil
}

// pruneImages requests cleanup through the panel's private control socket.
func pruneImages(s *State) error {
	socket := filepath.Join(s.DataPath, ".disaster-recovery", "control.sock")
	transport := &http.Transport{
		DialContext: func(ctx context.Context, _, _ string) (net.Conn, error) {
			dialer := net.Dialer{Timeout: 2 * time.Second}
			return dialer.DialContext(ctx, "unix", socket)
		},
	}
	defer transport.CloseIdleConnections()

	client := &http.Client{
		Transport: transport,
		Timeout:   150 * time.Second,
	}

	response, err := client.Post("http://podnest/prune-images", "", nil)
	if err != nil {
		return err
	}
	defer response.Body.Close()

	if response.StatusCode != http.StatusNoContent {
		return fmt.Errorf("image prune returned HTTP %d", response.StatusCode)
	}

	return nil
}

// userOut runs a command as the podnest user and returns its stdout, mirroring
// userRun's sudo environment so rootless podman finds the right graphroot
func userOut(uname string, uid int, args ...string) (string, error) {
	home := "/home/" + uname
	if u, err := user.Lookup(uname); err == nil && u.HomeDir != "" {
		home = u.HomeDir
	}
	full := append([]string{
		"-H", "-u", uname,
		fmt.Sprintf("XDG_RUNTIME_DIR=/run/user/%d", uid),
		"HOME=" + home,
	}, args...)
	c := exec.Command("sudo", full...)
	c.Dir = "/tmp"
	c.Stderr = os.Stderr
	b, err := c.Output()
	return string(b), err
}
