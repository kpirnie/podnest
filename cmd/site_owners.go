// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package cmd

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/url"

	"podnest/internal/models"
	"podnest/internal/sftp"

	_ "github.com/mattn/go-sqlite3"
	"github.com/spf13/cobra"
)

// siteOwner represents the filesystem ownership assigned to a hosted site.
type siteOwner struct {
	Name string `json:"name"`
	UID  int    `json:"uid"`
	GID  int    `json:"gid"`
}

// siteOwnersCmd exposes site ownership records for host-side repairs.
var siteOwnersCmd = &cobra.Command{
	Use:    "site-owners",
	Short:  "Return assigned site filesystem ownership",
	Hidden: true,
	Args:   cobra.NoArgs,
	RunE:   runSiteOwners,
}

func init() {
	rootCmd.AddCommand(siteOwnersCmd)
}

// runSiteOwners retrieves the assigned ownership of all hosted sites.
func runSiteOwners(cmd *cobra.Command, args []string) error {

	// open the database in read-only mode
	dsn := url.URL{
		Scheme:   "file",
		Path:     dbPath(),
		RawQuery: "mode=ro&_busy_timeout=5000",
	}

	database, err := sql.Open("sqlite3", dsn.String())
	if err != nil {
		return fmt.Errorf("open PodNest database: %w", err)
	}
	defer database.Close()

	// retrieve hosted sites, excluding reverse proxies
	rows, err := database.QueryContext(
		cmd.Context(),
		"SELECT id, name FROM kppn_sites WHERE site_type != ? ORDER BY name",
		models.SiteTypeReverseProxy,
	)
	if err != nil {
		return fmt.Errorf("retrieve site owners: %w", err)
	}
	defer rows.Close()

	owners := make([]siteOwner, 0)

	// resolve the assigned filesystem identity of each site
	for rows.Next() {
		var id int64
		var name string

		if err := rows.Scan(&id, &name); err != nil {
			return fmt.Errorf("read site owner: %w", err)
		}

		uid := sftp.UIDForSite(id)

		owners = append(owners, siteOwner{
			Name: name,
			UID:  uid,
			GID:  uid,
		})
	}

	if err := rows.Err(); err != nil {
		return fmt.Errorf("read site owners: %w", err)
	}

	// return the ownership records as JSON
	return json.NewEncoder(cmd.OutOrStdout()).Encode(owners)
}
