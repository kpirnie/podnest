// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package podman

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"podnest/internal/logger"
	"sync"
	"time"
)

// Client talks to the Podman REST API over a Unix socket
type Client struct {
	http         *http.Client
	streamClient *http.Client // no timeout — context drives cancellation for streams
	socketPath   string
	imageMu      sync.RWMutex
	smtpResolver func(siteID int64, container, role string) (int, map[string]string, error)
}

// New returns a Podman REST API client bound to the given socket path
func New(socketPath string) *Client {

	// setup the transport to use the unix socket
	transport := &http.Transport{
		DialContext: func(ctx context.Context, _, _ string) (net.Conn, error) {
			return (&net.Dialer{}).DialContext(ctx, "unix", socketPath)
		},
	}

	// create the HTTP client with a reasonable timeout
	logger.Debug("Creating Podman client with socket: %s", socketPath)
	return &Client{
		http: &http.Client{
			Transport: transport,
			Timeout:   120 * time.Second,
		},
		// streamClient has no deadline — it relies entirely on the request
		// context for cancellation so log tails and WP-CLI streams are not
		// cut off at 120 s
		streamClient: &http.Client{
			Transport: transport,
			Timeout:   0,
		},
		socketPath: socketPath,
	}
}

// get performs a GET request to the Podman API and decodes the JSON response into the provided output struct
func (c *Client) get(ctx context.Context, path string, out any) error {

	// setup a GET request to the Podman API
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://d"+path, nil)
	if err != nil {
		logger.Error("Failed to create GET request for path %s: %v", path, err)
		return err
	}

	// execute the request and check for errors
	resp, err := c.http.Do(req)
	if err != nil {
		logger.Error("Failed to execute GET request for path %s: %v", path, err)
		return err
	}
	defer resp.Body.Close()

	// check for non-2xx status codes
	if err := checkStatus(resp); err != nil {
		logger.Error("Podman API returned error for GET %s: %v", path, err)
		return err
	}

	// decode the JSON response if an output struct was provided
	if out != nil {
		logger.Debug("Decoding JSON response for GET %s", path)
		return json.NewDecoder(resp.Body).Decode(out)
	}

	// no output struct, just return success
	logger.Debug("GET %s completed successfully with no output", path)
	return nil
}

// post performs a POST request to the Podman API with an optional JSON body and decodes the JSON response into the provided output struct
func (c *Client) post(ctx context.Context, path string, body any, out any) error {

	// setup the request body if provided
	var r io.Reader
	if body != nil {

		// encode the body as JSON
		b, err := json.Marshal(body)
		if err != nil {
			logger.Error("Failed to marshal request body for POST %s: %v", path, err)
			return err
		}

		r = bytes.NewReader(b)
	}

	// setup the POST request to the Podman API
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "http://d"+path, r)
	if err != nil {
		logger.Error("Failed to create POST request for path %s: %v", path, err)
		return err
	}

	// set the content type if we have a body
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}

	// execute the request and check for errors
	resp, err := c.http.Do(req)
	if err != nil {
		logger.Error("Failed to execute POST request for path %s: %v", path, err)
		return err
	}
	defer resp.Body.Close()

	// check for non-2xx status codes
	if err := checkStatus(resp); err != nil {
		logger.Error("Podman API returned status %d for POST %s", resp.StatusCode, path)
		return err
	}

	// decode the JSON response if an output struct was provided
	if out != nil {

		// Handle successful responses with an optional body.
		b, err := io.ReadAll(resp.Body)
		if err != nil {
			logger.Error("Failed to read response body for POST %s: %v", path, err)
			return err
		}

		if len(b) == 0 {
			logger.Debug("POST %s completed successfully with empty response body", path)
			return nil
		}

		return json.Unmarshal(b, out)
	}

	// no output struct, just return success
	logger.Debug("POST %s completed successfully with no output", path)
	return nil
}

// delete performs a DELETE request to the Podman API and checks for errors
func (c *Client) delete(ctx context.Context, path string) error {

	// setup the DELETE request to the Podman API
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, "http://d"+path, nil)
	if err != nil {
		logger.Error("Failed to create DELETE request for path %s: %v", path, err)
		return err
	}

	// execute the request and check for errors
	resp, err := c.http.Do(req)
	if err != nil {
		logger.Error("Failed to execute DELETE request for path %s: %v", path, err)
		return err
	}
	defer resp.Body.Close()

	// check for non-2xx status codes
	logger.Debug("DELETE %s completed with status code %d", path, resp.StatusCode)
	return checkStatus(resp)
}

// StreamResponse returns the raw response body for streaming endpoints (logs)
func (c *Client) stream(ctx context.Context, path string) (io.ReadCloser, error) {

	// setup a GET request to the Podman API for streaming
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "http://d"+path, nil)
	if err != nil {
		logger.Error("Failed to create stream request for path %s: %v", path, err)
		return nil, err
	}

	// execute the request and check for errors
	resp, err := c.streamClient.Do(req)
	if err != nil {
		logger.Error("Failed to execute stream request for path %s: %v", path, err)
		return nil, err
	}

	// check for non-2xx status codes before returning the body
	if err := checkStatus(resp); err != nil {
		resp.Body.Close()
		logger.Error("Podman API returned error for stream %s: %v", path, err)
		return nil, err
	}

	// return the response body for streaming, caller is responsible for closing it
	logger.Debug("Stream %s started successfully", path)
	return resp.Body, nil
}

// checkStatus checks the HTTP response status code and returns an error if it's not a 2xx code
func checkStatus(resp *http.Response) error {

	// 2xx status codes indicate success, as does 304 — podman's reply when a pod
	// or container start/stop finds it already in the requested state
	if (resp.StatusCode >= 200 && resp.StatusCode < 300) || resp.StatusCode == http.StatusNotModified {
		logger.Debug("Received successful response with status code %d", resp.StatusCode)
		return nil
	}

	// Podman can echo container environment variables and command arguments.
	return apiStatusError(resp.StatusCode)
}

// StreamRaw is a public wrapper around the stream method for streaming endpoints
func (c *Client) StreamRaw(ctx context.Context, path string) (io.ReadCloser, error) {
	return c.stream(ctx, path)
}

// GetJSON is a public wrapper around the get method for GET requests that return JSON responses
func (c *Client) GetJSON(ctx context.Context, path string, out any) error {
	return c.get(ctx, path, out)
}

// PostJSON is a public wrapper around the post method
func (c *Client) PostJSON(ctx context.Context, path string, body any, out any) error {
	return c.post(ctx, path, body, out)
}

type apiStatusError int

func (e apiStatusError) Error() string {
	return fmt.Sprintf("podman API error %d", e)
}

// ContainerExists returns true if the named container exists.
func (c *Client) ContainerExists(ctx context.Context, name string) (bool, error) {
	return c.exists(ctx, "/v4.0.0/libpod/containers/"+url.PathEscape(name)+"/exists")
}

func (c *Client) exists(ctx context.Context, path string) (bool, error) {
	status, err := c.requestStatus(ctx, http.MethodGet, path)
	if err != nil {
		return false, err
	}
	switch status {
	case http.StatusNoContent:
		return true, nil
	case http.StatusNotFound:
		return false, nil
	default:
		return false, apiStatusError(status)
	}
}

func (c *Client) requestStatus(ctx context.Context, method, path string) (int, error) {
	req, err := http.NewRequestWithContext(ctx, method, "http://d"+path, nil)
	if err != nil {
		return 0, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	return resp.StatusCode, nil
}

type containerInspect struct {
	ID        string  `json:"Id"`
	Name      string  `json:"Name"`
	Pod       *string `json:"Pod"`
	IsInfra   bool    `json:"IsInfra"`
	IsService bool    `json:"IsService"`
	Config    struct {
		Labels map[string]string `json:"Labels"`
	} `json:"Config"`
	State struct {
		Status string `json:"Status"`
	} `json:"State"`
}

func (c *Client) inspectContainer(ctx context.Context, name string) (*containerInspect, error) {
	var info containerInspect
	err := c.get(ctx, "/v4.0.0/libpod/containers/"+url.PathEscape(name)+"/json", &info)
	if errors.Is(err, apiStatusError(http.StatusNotFound)) {
		// Some Podman versions use inspect 404 for any lookup error.
		exists, checkErr := c.ContainerExists(ctx, name)
		if checkErr != nil {
			return nil, errors.Join(err, checkErr)
		}
		if !exists {
			return nil, nil
		}
	}
	if err != nil {
		return nil, err
	}
	switch info.State.Status {
	case "created", "initialized", "running", "paused", "stopping", "stopped", "exited", "removing":
		if info.ID != "" {
			return &info, nil
		}
	}
	return nil, fmt.Errorf("inspect container %s: missing identity or invalid state", name)
}

// ContainerIsRunning reports whether the named container exists and is in the running state.
func (c *Client) ContainerIsRunning(ctx context.Context, name string) (bool, error) {
	info, err := c.inspectContainer(ctx, name)
	return info != nil && info.State.Status == "running", err
}

// RemoveExitedContainerWithLabel removes a verified standalone container by
// ID, leaving running containers, dependents and volumes intact.
func (c *Client) RemoveExitedContainerWithLabel(ctx context.Context, name, label, value string) error {
	info, err := c.inspectContainer(ctx, name)
	if err != nil || info == nil {
		return err
	}
	if info.Name != name || info.Pod == nil || *info.Pod != "" || info.IsInfra || info.IsService ||
		value == "" || info.Config.Labels[label] != value ||
		(info.State.Status != "exited" && info.State.Status != "stopped") {
		return nil
	}
	id, err := hex.DecodeString(info.ID)
	if err != nil || len(id) != 32 {
		return fmt.Errorf("inspect container %s: invalid container ID", name)
	}

	// Use the immutable ID and let Podman reject a container restarted after inspection.
	status, err := c.requestStatus(ctx, http.MethodDelete, "/v4.0.0/libpod/containers/"+info.ID)
	if err != nil {
		return err
	}
	switch status {
	case http.StatusOK, http.StatusNoContent:
		logger.Debug("removed exited container %s", name)
		return nil
	case http.StatusNotFound:
		return nil
	default:
		return apiStatusError(status)
	}
}

// RemoveStandaloneContainerWithLabel removes a verified disposable container by ID.
func (c *Client) RemoveStandaloneContainerWithLabel(ctx context.Context, name, label, value string) error {
	info, err := c.inspectContainer(ctx, name)
	if err != nil || info == nil {
		return err
	}
	if info.Name != name || info.Pod == nil || *info.Pod != "" || info.IsInfra || info.IsService ||
		value == "" || info.Config.Labels[label] != value {
		return fmt.Errorf("container %s does not belong to this panel", name)
	}
	id, err := hex.DecodeString(info.ID)
	if err != nil || len(id) != 32 {
		return fmt.Errorf("inspect container %s: invalid container ID", name)
	}
	return c.RemoveContainer(ctx, info.ID)
}

// StreamPost performs a POST request and returns the raw response body for
// streaming endpoints such as exec start — caller is responsible for closing.
func (c *Client) StreamPost(ctx context.Context, path string, body any) (io.ReadCloser, error) {
	b, err := json.Marshal(body)
	if err != nil {
		logger.Error("StreamPost: failed to marshal body for %s: %v", path, err)
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "http://d"+path, bytes.NewReader(b))
	if err != nil {
		logger.Error("StreamPost: failed to create request for %s: %v", path, err)
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.streamClient.Do(req)
	if err != nil {
		logger.Error("StreamPost: failed to execute request for %s: %v", path, err)
		return nil, err
	}

	if err := checkStatus(resp); err != nil {
		resp.Body.Close()
		logger.Error("StreamPost: API error for %s: %v", path, err)
		return nil, err
	}

	logger.Debug("StreamPost: stream started for %s", path)
	return resp.Body, nil
}

// NetworkSubnets returns every Podman network's subnets keyed by network name.
func (c *Client) NetworkSubnets(ctx context.Context) (map[string][]netip.Prefix, error) {
	var nets []struct {
		Name    string `json:"name"`
		Subnets []struct {
			Subnet string `json:"subnet"`
		} `json:"subnets"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/networks/json", &nets); err != nil {
		return nil, fmt.Errorf("list networks: %w", err)
	}

	out := make(map[string][]netip.Prefix, len(nets))
	for _, n := range nets {
		for _, s := range n.Subnets {
			pfx, err := netip.ParsePrefix(s.Subnet)
			if err != nil {
				logger.Debug("NetworkSubnets: skipping unparseable subnet %q on %s: %v", s.Subnet, n.Name, err)
				continue
			}
			out[n.Name] = append(out[n.Name], pfx.Masked())
		}
	}
	return out, nil
}

// EnsurePodmanNetwork creates the named Podman network if it does not exist.
func (c *Client) EnsurePodmanNetwork(ctx context.Context, name string) error {
	var existing []struct {
		Name string `json:"name"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/networks/json", &existing); err != nil {
		return fmt.Errorf("list networks: %w", err)
	}
	for _, n := range existing {
		if n.Name == name {
			logger.Debug("podman network %q already exists", name)
			return nil
		}
	}
	body := map[string]any{"Name": name}
	if err := c.post(ctx, "/v4.0.0/libpod/networks/create", body, nil); err != nil {
		return fmt.Errorf("create network %q: %w", name, err)
	}
	logger.Debug("created podman network %q", name)
	return nil
}

// RemoveNetwork deletes the named Podman network. force=true disconnects any
// lingering endpoints first; a 404 (already gone) surfaces as an error the
// caller may choose to ignore.
func (c *Client) RemoveNetwork(ctx context.Context, name string) error {
	if err := c.delete(ctx, "/v4.0.0/libpod/networks/"+name+"?force=true"); err != nil {
		return fmt.Errorf("remove network %q: %w", name, err)
	}
	logger.Debug("removed podman network %q", name)
	return nil
}
