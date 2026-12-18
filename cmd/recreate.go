// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package cmd

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"path/filepath"
	"strings"
	"time"

	"podnest/internal/backup"
	"podnest/internal/logger"
	"podnest/internal/server"

	"github.com/spf13/cobra"
)

// setup the 'recreate' command
var recreateCmd = &cobra.Command{
	Use:   "recreate",
	Short: "Recreate site pods on freshly pulled images",
	RunE:  runRecreate,
}

// recreateAll holds the all flag value
var recreateAll bool
var recreateWaitReady bool
var recreateCleanup bool
var recreateRefreshGlobals bool

// add the 'recreate' command and its flags to the root command
func init() {
	rootCmd.AddCommand(recreateCmd)
	recreateCmd.Flags().BoolVar(&recreateAll, "all", false, "Recreate every site that has a pod")
	recreateCmd.Flags().BoolVar(&recreateWaitReady, "wait-ready", false, "Wait for site startup without recreating any sites")
	recreateCmd.Flags().BoolVar(&recreateCleanup, "cleanup", false, "Remove disposable PodNest leftovers after a successful recreation")
	_ = recreateCmd.Flags().MarkHidden("cleanup")
	recreateCmd.Flags().BoolVar(&recreateRefreshGlobals, "refresh-globals", false, "Refresh and verify global services during upgrade")
	_ = recreateCmd.Flags().MarkHidden("refresh-globals")
	recreateCmd.MarkFlagsMutuallyExclusive("wait-ready", "refresh-globals")
	recreateCmd.MarkFlagsMutuallyExclusive("wait-ready", "cleanup")
	recreateCmd.MarkFlagsMutuallyExclusive("all", "wait-ready")
}

// runRecreate rebuilds every site pod in turn, attempting every site even when
// an earlier one fails. A partial rebuild skips optional cleanup and
// returns a summary error.
func runRecreate(cmd *cobra.Command, args []string) error {

	// only the full sweep exists today — refuse a bare call rather than guess
	if recreateRefreshGlobals && !recreateAll {
		return fmt.Errorf("--refresh-globals requires --all")
	}
	if recreateCleanup && !recreateAll {
		return fmt.Errorf("--cleanup requires --all")
	}
	if !recreateAll && !recreateWaitReady {
		return fmt.Errorf("--all or --wait-ready is required")
	}

	// initialize the logger
	logger.Init()

	socket := filepath.Join(appPath, ".disaster-recovery", backup.DRControlSocket)
	transport := &http.Transport{DialContext: func(ctx context.Context, _, _ string) (net.Conn, error) {
		dialer := net.Dialer{Timeout: 2 * time.Second}
		return dialer.DialContext(ctx, "unix", socket)
	}}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport}

	logger.Info("waiting for PodNest site startup and recovery checks")
	if err := waitForRecreateReadiness(cmd.Context(), client); err != nil || recreateWaitReady {
		return err
	}

	endpoint := "http://podnest/recreate"
	query := url.Values{}
	if recreateCleanup {
		query.Set("cleanup", "true")
	}
	if recreateRefreshGlobals {
		query.Set("refresh-globals", "true")
	}
	if len(query) != 0 {
		endpoint += "?" + query.Encode()
	}
	req, err := http.NewRequestWithContext(cmd.Context(), http.MethodPost, endpoint, nil)
	if err != nil {
		return err
	}
	response, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("request site recreation: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return recreateResponseError(response)
	}

	var results []server.RecreateResult
	if err := json.NewDecoder(response.Body).Decode(&results); err != nil {
		return fmt.Errorf("read site recreation results: %w", err)
	}
	if results == nil {
		return fmt.Errorf("missing site recreation results")
	}
	var failed []string
	for _, result := range results {
		if result.Error != "" {
			failed = append(failed, fmt.Sprintf("%s (%s)", result.Name, result.Error))
			continue
		}
		if result.Name == "" || (result.Status != "running" && result.Status != "stopped") {
			return fmt.Errorf("invalid site recreation result")
		}
		logger.Info("site %s recreated — %s", result.Name, result.Status)
	}
	if len(failed) > 0 {
		return fmt.Errorf("%d site(s) failed to recreate: %s", len(failed), strings.Join(failed, "; "))
	}
	return nil
}

// waitForRecreateReadiness waits for the panel, without retrying a recreation request.
func waitForRecreateReadiness(ctx context.Context, client *http.Client) error {
	ctx, cancel := context.WithTimeout(ctx, 2*time.Minute)
	defer cancel()
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()

	var lastErr error
	for {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://podnest/recreate", nil)
		if err != nil {
			return err
		}
		response, err := client.Do(req)
		if err != nil {
			lastErr = err
		} else {
			if response.StatusCode == http.StatusNoContent {
				response.Body.Close()
				return nil
			}
			lastErr = recreateResponseError(response)
			response.Body.Close()
			if response.StatusCode != http.StatusServiceUnavailable {
				return lastErr
			}
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("PodNest did not become ready for site recreation: %w (last check: %v)", ctx.Err(), lastErr)
		case <-ticker.C:
		}
	}
}

func recreateResponseError(response *http.Response) error {
	var result struct {
		Error string `json:"error"`
	}
	if err := json.NewDecoder(response.Body).Decode(&result); err == nil && result.Error != "" {
		return fmt.Errorf("site recreation: %s", result.Error)
	}
	return fmt.Errorf("site recreation returned HTTP %d", response.StatusCode)
}
