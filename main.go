// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package main

// import the cmd package
import (
	"os"

	"podnest/cmd"
	"podnest/internal/fileops"
)

// the main entry point of the app
func main() {
	if len(os.Args) > 1 && os.Args[1] == "file-operation" {
		os.Exit(fileops.RunHelper(os.Args[2:]))
	}

	// execution of the app
	cmd.Execute()
}
