// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package backup

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"time"
)

// acquireDRWriter excludes other hosts using the same recovery identity. The
// object has no expiry because an active Restic prune must never lose its lock
// during a slow operation. Clear an abandoned lock only after quiescing writers.
func acquireDRWriter(ctx context.Context, s3 *s3Config, nodeID string) (func() error, error) {
	key := drPrefix + nodeID + "/maintenance/writer.lock"
	host, _ := os.Hostname()
	owner := fmt.Sprintf("%s %s\n", time.Now().UTC().Format(time.RFC3339), host)
	status, err := drMaintenanceRequest(ctx, s3, http.MethodPut, key, []byte(owner), true)
	if err != nil {
		return nil, fmt.Errorf("acquire disaster recovery writer lock: %w", err)
	}
	switch status {
	case http.StatusOK, http.StatusCreated, http.StatusNoContent:
		return func() error {
			cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 30*time.Second)
			defer cancel()
			if err := deleteDRMaintenanceObject(cleanup, s3, key); err != nil {
				return fmt.Errorf("release disaster recovery writer lock %s: %w", key, err)
			}
			return nil
		}, nil
	case http.StatusConflict, http.StatusPreconditionFailed:
		return nil, fmt.Errorf("disaster recovery writer lock %s is held; clear an abandoned lock only after confirming all writers have stopped", key)
	default:
		return nil, fmt.Errorf("acquire disaster recovery writer lock %s: S3 returned HTTP %d", key, status)
	}
}

// finishDRPrune records pending work before forgetting snapshots. A later run
// can retry pruning when the previous run already forgot all obsolete IDs.
func finishDRPrune(ctx context.Context, s3 *s3Config, marker, repo string, env, obsolete []string) error {
	args := []string{"-r", repo, "prune"}
	if len(obsolete) > 0 {
		status, err := drMaintenanceRequest(ctx, s3, http.MethodPut, marker, []byte("pending\n"), false)
		if err != nil {
			return fmt.Errorf("record pending recovery prune: %w", err)
		}
		switch status {
		case http.StatusOK, http.StatusCreated, http.StatusNoContent:
		default:
			return fmt.Errorf("record pending recovery prune: S3 returned HTTP %d", status)
		}
		args = append([]string{"-r", repo, "forget", "--prune"}, obsolete...)
	} else {
		status, err := drMaintenanceRequest(ctx, s3, http.MethodHead, marker, nil, false)
		if err != nil {
			return fmt.Errorf("check pending recovery prune: %w", err)
		}
		switch status {
		case http.StatusOK:
		case http.StatusNotFound:
			return nil
		default:
			return fmt.Errorf("check pending recovery prune: S3 returned HTTP %d", status)
		}
	}
	cmd := exec.CommandContext(ctx, resticBin, args...)
	cmd.Env = env
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("prune recovery repository: %w", err)
	}
	if err := deleteDRMaintenanceObject(ctx, s3, marker); err != nil {
		return fmt.Errorf("clear pending recovery prune: %w", err)
	}
	return nil
}

func deleteDRMaintenanceObject(ctx context.Context, s3 *s3Config, key string) error {
	status, err := drMaintenanceRequest(ctx, s3, http.MethodDelete, key, nil, false)
	if err != nil {
		return err
	}
	switch status {
	case http.StatusOK, http.StatusNoContent, http.StatusNotFound:
		return nil
	default:
		return fmt.Errorf("S3 returned HTTP %d", status)
	}
}

func drMaintenanceRequest(ctx context.Context, s3 *s3Config, method, key string, body []byte, createOnly bool) (int, error) {
	resp, err := drS3Request(ctx, s3, method, key, body, createOnly)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	return resp.StatusCode, nil
}
