// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"

	"podnest/internal/logger"
)

// accessLogEntry is a single formatted log line queued for async write.
// siteID 0 routes to the global log; siteName is only meaningful when
// siteID > 0. waf selects the WAF log rather than the access log.
type accessLogEntry struct {
	siteID   int64
	siteName string
	line     string
	waf      bool
}

// closeReq asks the drain to evict log handles or detach a file for rotation.
type closeReq struct {
	siteID   int64
	path     string
	detached string
	done     chan error
}

// enqueueWAFLog is the wafLogSink implementation handed to the WAF engine.
func (p *Proxy) enqueueWAFLog(siteID int64, siteName, line string) {
	select {
	case p.accessLogCh <- accessLogEntry{siteID: siteID, siteName: siteName, line: line, waf: true}:
	default:
		logger.Warn("proxy: access log channel full — WAF line dropped siteID=%d", siteID)
	}
}

// siteLogFile returns the open *os.File for a per-site log, creating the file
// and its parent logs/ directory on first access. The result is cached in the
// appropriate sync.Map (cache) so the file is opened at most once per site.
// logType must be "access" or "waf"; the corresponding filename is derived from it.
// The cached handle is verified against the current site name — a rename moves
// the directory out from under it, and the old handle would keep writing there.
func (p *Proxy) siteLogFile(cache *sync.Map, siteID int64, siteName, logType string) *os.File {
	dir := fmt.Sprintf("%s/sites/%s/logs", p.appPath, siteName)

	filename := "access.log"
	if logType == "waf" {
		filename = "waf.log"
	}
	path := dir + "/" + filename

	// fast path — already open, and still pointing at this site's directory
	if v, ok := cache.Load(siteID); ok {
		f := v.(*os.File)
		if f.Name() == path {
			return f
		}
		cache.Delete(siteID)
		f.Close()
	}

	// slow path — create directory and open file
	if err := os.MkdirAll(dir, 0750); err != nil {
		logger.Error("proxy: siteLogFile: mkdir %s: %v", dir, err)
		return nil
	}

	f, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0640)
	if err != nil {
		logger.Error("proxy: siteLogFile: open %s: %v", path, err)
		return nil
	}
	logger.Debug("proxy: siteLogFile: opened %s for siteID=%d", path, siteID)

	// store; if another goroutine raced us, close the duplicate and use theirs
	actual, loaded := cache.LoadOrStore(siteID, f)
	if loaded {
		f.Close()
		return actual.(*os.File)
	}
	return f
}

// ReopenLogs evicts cached log handles after a site is removed.
func (p *Proxy) ReopenLogs(siteID int64) {
	if err := p.requestLogClose(closeReq{siteID: siteID}); err != nil {
		logger.Warn("proxy: ReopenLogs failed siteID=%d: %v", siteID, err)
	}
}

// DetachLog renames the active file on the log writer and releases its handle.
// Future entries open the active path again. The detached file can be compressed
// independently of incoming traffic.
func (p *Proxy) DetachLog(siteID int64, path, detached string) error {
	return p.requestLogClose(closeReq{siteID: siteID, path: path, detached: detached})
}

func (p *Proxy) requestLogClose(req closeReq) error {
	if p == nil || p.logCloseCh == nil || req.siteID < 0 {
		return fmt.Errorf("log writer unavailable")
	}
	req.done = make(chan error, 1)
	timer := time.NewTimer(5 * time.Second)
	defer timer.Stop()
	select {
	case p.logCloseCh <- req:
	case <-p.accessLogDone:
		return fmt.Errorf("log writer stopped")
	case <-timer.C:
		return fmt.Errorf("timed out waiting for log writer")
	}
	return <-req.done
}

// drainAccessLogs is the sole writer of every access log file. Running all
// writes through one goroutine removes the shared mutex and the write syscall
// from the request path entirely. Closing accessLogCh terminates it; the done
// channel signals that every queued line has been written.
func (p *Proxy) drainAccessLogs() {
	defer close(p.accessLogDone)

	for {
		select {
		case req := <-p.logCloseCh:
			req.done <- p.closeLogHandles(req)
		case e, ok := <-p.accessLogCh:
			if !ok {
				return
			}
			p.writeLogEntry(e)
		}
	}
}

// closeLogHandles runs on the drain, which owns the open handles.
func (p *Proxy) closeLogHandles(req closeReq) error {
	if req.path != "" {
		if err := os.Rename(req.path, req.detached); err != nil {
			return err
		}
		defer func() {
			f, err := os.OpenFile(req.path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0640)
			if err != nil {
				logger.Error("proxy: reopen log %s: %v", req.path, err)
				return
			}
			f.Close()
		}()
	}

	if req.siteID > 0 {
		for _, cache := range []*sync.Map{&p.siteAccessLogs, &p.siteWAFLogs} {
			if v, ok := cache.Load(req.siteID); ok {
				f := v.(*os.File)
				if req.path == "" || filepath.Clean(f.Name()) == req.path {
					cache.Delete(req.siteID)
					f.Close()
				}
			}
		}
		return nil
	}
	for _, f := range []**os.File{&p.accessLog, &p.wafLog} {
		if *f != nil && (req.path == "" || filepath.Clean((*f).Name()) == req.path) {
			(*f).Close()
			*f = nil
		}
	}
	return nil
}

// writeLogEntry resolves the target handle and writes one queued line.
func (p *Proxy) writeLogEntry(e accessLogEntry) {
	if e.siteID > 0 {
		cache := &p.siteAccessLogs
		logType := "access"
		if e.waf {
			cache = &p.siteWAFLogs
			logType = "waf"
		}
		f := p.siteLogFile(cache, e.siteID, e.siteName, logType)
		if f == nil {
			return
		}
		if _, err := f.WriteString(e.line); err != nil {
			logger.Error("proxy: site %s log write failed siteID=%d: %v", logType, e.siteID, err)
		}
		return
	}

	global, name := &p.accessLog, "proxy-access.log"
	if e.waf {
		global, name = &p.wafLog, "waf.log"
	}
	if *global == nil {
		path := filepath.Join(p.appPath, "logs", name)
		f, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0640)
		if err != nil {
			logger.Error("proxy: open global log %s: %v", path, err)
			return
		}
		*global = f
	}
	if _, err := (*global).WriteString(e.line); err != nil {
		logger.Error("proxy: global log write failed: %v", err)
	}
}

// writeAccessLog formats a single structured access log line and enqueues it
// for async write. siteID 0 (admin/unmatched traffic) routes to the global
// proxy-access.log; all other sites route to
// {appPath}/sites/{siteName}/logs/access.log. siteName is only required when
// siteID > 0. reason is an optional variadic block-reason token (e.g. "ip",
// "ua", "geo:CN"); when provided, it is appended to the log line after the
// quoted user agent as "reason=<value>" so existing positional parsers remain
// unaffected.
func (p *Proxy) writeAccessLog(r *http.Request, status, bytes int, start time.Time, dur time.Duration, clientIP string, siteID int64, siteName string, reason ...string) {
	line := fmt.Sprintf("%s %s %s %s %d %d %s %s %q",
		start.UTC().Format(time.RFC3339),
		r.Method,
		r.Host,
		r.URL.EscapedPath(), // decoded Path can carry spaces and line breaks that forge records
		status,
		bytes,
		dur.Round(time.Millisecond).String(),
		clientIP,
		r.UserAgent(),
	)

	// append the block-reason token when one was supplied
	if len(reason) > 0 && reason[0] != "" {
		line += " reason=" + reason[0]
	}
	line += "\n"

	// non-blocking send — drop rather than stall a request goroutine
	select {
	case p.accessLogCh <- accessLogEntry{siteID: siteID, siteName: siteName, line: line}:
	default:
		logger.Warn("proxy: access log channel full — line dropped siteID=%d", siteID)
	}
}
