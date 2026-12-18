// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package server

import (
	"bufio"
	"context"
	"fmt"
	"net"
	"strconv"
	"strings"
	"time"

	"podnest/internal/logger"
	"podnest/internal/sftp"
)

func (s *Server) startGlobalMonitor() {
	s.goTracked(func() {
		s.monitorGlobalService("SFTP", func(ctx context.Context) error {
			if err := s.sftp.Ensure(ctx); err != nil {
				return err
			}
			probeCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
			defer cancel()
			return waitForSFTP(probeCtx, s.cfg.HostGateway)
		})
	})
	s.goTracked(func() { s.monitorGlobalService("Fail2Ban", s.fail2ban.Ensure) })
}

func (s *Server) monitorGlobalService(name string, ensure func(context.Context) error) {
	const interval = 30 * time.Second
	const maxBackoff = 5 * time.Minute
	delay := interval
	healthy := false
	for s.ctx.Err() == nil {
		s.globalServicesMu.Lock()
		ctx, cancel := context.WithTimeout(s.ctx, 45*time.Second)
		var err error
		if ctx.Err() == nil {
			err = ensure(ctx)
		}
		cancel()
		s.globalServicesMu.Unlock()
		if s.ctx.Err() != nil {
			return
		}
		if err != nil {
			logger.Warn("%s unavailable: %v (retry in %s)", name, err, delay)
			healthy = false
		} else {
			if !healthy {
				logger.Info("%s is ready", name)
			}
			healthy = true
			delay = interval
		}
		if !s.sleep(delay) {
			return
		}
		if !healthy {
			delay = min(delay*2, maxBackoff)
		}
	}
}

func waitForSFTP(ctx context.Context, hostGateway string) error {
	address := net.JoinHostPort(hostGateway, strconv.Itoa(sftp.GlobalPort))
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	for {
		dialer := net.Dialer{Timeout: time.Second}
		conn, err := dialer.DialContext(ctx, "tcp", address)
		if err == nil {
			_ = conn.SetReadDeadline(time.Now().Add(time.Second))
			banner, err := bufio.NewReaderSize(conn, 256).ReadSlice('\n')
			conn.Close()
			if err == nil && strings.HasPrefix(string(banner), "SSH-2.0-") {
				return nil
			}
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("SFTP did not present an SSH banner: %w", ctx.Err())
		case <-ticker.C:
		}
	}
}
