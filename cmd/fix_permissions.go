// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package cmd

import (
	"fmt"

	"podnest/internal/db"
	"podnest/internal/fileutil"
	"podnest/internal/logger"
	"podnest/internal/models"

	"github.com/spf13/cobra"
)

// fixPermissionsCmd repairs a hosted site from inside the PodNest container.
var fixPermissionsCmd = &cobra.Command{
	Use:   "fix-permissions <site>",
	Short: "Repair a site's filesystem ownership and permissions",
	Args:  cobra.ExactArgs(1),
	RunE:  runFixPermissions,
}

func init() {
	rootCmd.AddCommand(fixPermissionsCmd)
}

// runFixPermissions resolves the site's recorded identity before repairing its files.
func runFixPermissions(cmd *cobra.Command, args []string) error {
	logger.Init()

	database, err := db.Open(dbPath())
	if err != nil {
		return fmt.Errorf("open PodNest database: %w", err)
	}
	defer database.Close()

	site, err := db.GetSiteByName(database, args[0])
	if err != nil {
		return fmt.Errorf("look up site %q: %w", args[0], err)
	}
	if site == nil {
		return fmt.Errorf("site %q not found", args[0])
	}
	if site.SiteType == models.SiteTypeReverseProxy {
		return fmt.Errorf("site %q does not support permission repair", site.Name)
	}

	if err := fileutil.RepairSitePermissions(cmd.Context(), database, sitesPath(), site, true); err != nil {
		return fmt.Errorf("fix permissions for site %q: %w", site.Name, err)
	}
	fmt.Fprintf(cmd.OutOrStdout(), "Repaired permissions for site %s\n", site.Name)
	return nil
}
