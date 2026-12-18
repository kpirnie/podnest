// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package podman

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"podnest/internal/logger"
	"podnest/internal/models"
	"slices"
	"strconv"
	"strings"
	"time"
)

// pod specification for creating a new pod with port mappings
type PodSpec struct {
	Name         string              `json:"name"`
	PortMappings []PortMap           `json:"portmappings"`
	Netns        *NetworkNamespace   `json:"netns,omitempty"` // must be bridge mode when Networks is set (required rootless)
	Networks     map[string]struct{} `json:"Networks,omitempty"`
}

// PortMap defines a mapping from a container port to a host port with a specific protocol
type PortMap struct {
	ContainerPort uint16 `json:"container_port"`
	HostPort      uint16 `json:"host_port"`
	HostIP        string `json:"host_ip,omitempty"`
	Protocol      string `json:"protocol"`
}

// host address published pod ports bind to; set once at startup from the
// detected host gateway, which is the same address the proxy dials
var publishHostIP = "127.0.0.1"

// response from pod creation endpoint, containing the new pod's ID
type PodCreateResponse struct {
	ID string `json:"Id"`
}

// PodInspect represents the detailed state of a pod and its containers as returned by the inspect endpoint
type PodInspect struct {
	ID               string         `json:"Id"`
	Name             string         `json:"Name"`
	State            string         `json:"State"`
	InfraContainerID string         `json:"InfraContainerID"`
	NumContainers    *uint          `json:"NumContainers"`
	Containers       []PodContainer `json:"Containers"`
}

// PodContainer represents a container within a pod, including its ID, name, and current state
type PodContainer struct {
	ID    string `json:"Id"`
	Name  string `json:"Name"`
	State string `json:"State"`
}

// NetworkMode holds the network namespace configuration for a container
type NetworkNamespace struct {
	NSMode string `json:"nsmode"`
}

// ContainerSpec defines the configuration for creating a new container within a pod, including image, environment variables, mounts, capabilities, and command
type ContainerSpec struct {
	Name           string             `json:"name"`
	Image          string             `json:"image"`
	Pod            string             `json:"pod"`
	Env            map[string]string  `json:"env"`
	Mounts         []Mount            `json:"mounts"`
	PortMappings   []PortMap          `json:"portmappings,omitempty"`
	CapAdd         []string           `json:"cap_add"`
	CapDrop        []string           `json:"cap_drop"`
	SecOpts        []string           `json:"security_opt"`
	Entrypoint     []string           `json:"entrypoint,omitempty"`
	Command        []string           `json:"command,omitempty"`
	ReadOnlyFS     bool               `json:"read_only_filesystem,omitempty"`
	WorkingDir     string             `json:"work_dir,omitempty"`
	User           string             `json:"user,omitempty"`
	NetNS          NetworkNamespace   `json:"netns,omitempty"`
	Healthcheck    *HealthcheckConfig `json:"healthconfig,omitempty"`
	ResourceLimits *ResourceLimits    `json:"resource_limits,omitempty"`
	Labels         map[string]string  `json:"labels,omitempty"`
}

// Mount represents a bind mount or volume mount for a container, specifying the source path on the host, the destination path in the container, the type of mount, and any additional options
type Mount struct {
	Type        string   `json:"type"`
	Source      string   `json:"source"`
	Destination string   `json:"destination"`
	Options     []string `json:"options,omitempty"`
}

// HealthcheckConfig carries the container health check test; PodNest only
// ever sends ["NONE"] to disable any check defined by the image.
type HealthcheckConfig struct {
	Test []string `json:"Test"`
}

// ResourceLimits caps a container's memory and CPU through libpod's spec generator
type ResourceLimits struct {
	Memory *MemoryLimit `json:"memory,omitempty"`
	CPU    *CPULimit    `json:"cpu,omitempty"`
}

// MemoryLimit holds the memory cap in bytes; Swap is memory plus swap, so
// setting it equal to Limit leaves the container no swap to spill into
type MemoryLimit struct {
	Limit int64 `json:"limit"`
	Swap  int64 `json:"swap"`
}

// CPULimit expresses a CPU cap as a CFS quota over a period, both in microseconds
type CPULimit struct {
	Quota  int64  `json:"quota"`
	Period uint64 `json:"period"`
}

// ContainerCreateResponse represents the response from the container creation endpoint, containing the new container's ID
type ContainerCreateResponse struct {
	ID string `json:"Id"`
}

// ContainerStat holds resource usage for a single container.
type ContainerStat struct {
	Name     string
	CPUPerc  float64
	MemUsage uint64
	MemLimit uint64
	MemPerc  float64
}

// PodSummary is a pod from the pod listing with its containers' states.
type PodSummary struct {
	Name       string                `json:"Name"`
	InfraID    string                `json:"InfraId"`
	Status     string                `json:"Status"`
	Containers []PodSummaryContainer `json:"Containers"`
}

// PodSummaryContainer is one container's name and state within a PodSummary.
type PodSummaryContainer struct {
	ID     string `json:"Id"`
	Names  string `json:"Names"`
	Status string `json:"Status"`
}

// pullImageTimeout bounds a single image pull; the 120s client deadline is far
// too short for a cold pull of the base images
const pullImageTimeout = 30 * time.Minute

// shortDigest truncates a digest for logging without assuming its length
func shortDigest(d string) string {
	if len(d) > 12 {
		return d[:12]
	}
	return d
}

// SetPublishHostIP sets the host address that newly created pods publish their
// ports on. Must be called before any pod is created.
func SetPublishHostIP(ip string) {
	if ip != "" {
		publishHostIP = ip
	}
}

// CreatePod creates a new pod with the given name and host port mapping
func (c *Client) CreatePod(ctx context.Context, name string, site *models.Site) (string, error) {

	ports := []PortMap{
		{ContainerPort: 80, HostPort: uint16(site.Port), HostIP: publishHostIP, Protocol: "tcp"},
	}

	// if the site is not static, also add a port mapping for phpMyAdmin
	if site.SiteType != models.SiteTypeStatic {
		ports = append(ports, PortMap{
			ContainerPort: models.PHPMyAdminPort,
			HostPort:      uint16(site.PMAPort),
			HostIP:        publishHostIP,
			Protocol:      "tcp",
		})
	}

	// ensure this site's dedicated network exists before attaching it
	netName := NetworkName(site.Name)
	if err := c.EnsurePodmanNetwork(ctx, netName); err != nil {
		logger.Error("failed to ensure network %s for pod %s: %v", netName, name, err)
		return "", err
	}

	// if the pod already exists, reuse it in place rather than failing — this lets
	// recreate refresh container images without tearing down the pod, its netns, or
	// its published ports, minimizing downtime during an image update
	exists, err := c.PodExists(ctx, name)
	if err != nil {
		return "", fmt.Errorf("check pod %s before reuse: %w", name, err)
	}
	if exists {
		inspect, err := c.InspectPod(ctx, name)
		if err != nil {
			return "", err
		}

		if inspect.InfraContainerID != "" {
			infraExists, err := c.ContainerExists(ctx, inspect.InfraContainerID)
			if err != nil {
				return "", fmt.Errorf("check infra container for pod %s: %w", name, err)
			}
			if infraExists {
				logger.Debug("pod %s already exists — reusing ID %s", name, inspect.ID)
				return inspect.ID, nil
			}
		}

		// Never tear down a pod with members to repair missing infra.
		if inspect.NumContainers == nil || *inspect.NumContainers != 0 || len(inspect.Containers) != 0 {
			return "", fmt.Errorf("pod %s has members but no verifiable infra container", name)
		}
		logger.Warn("pod %s has no containers — removing it for a fresh create", name)
		if err := c.RemovePod(ctx, inspect.ID); err != nil {
			return "", err
		}
	}

	// create the pod with the specified name and port mappings; the infra
	// container's netns must be bridge mode for the custom network to attach —
	// rootless Podman otherwise defaults to pasta/slirp4netns and rejects it
	spec := PodSpec{
		Name:         name,
		PortMappings: ports,
		Netns:        &NetworkNamespace{NSMode: "bridge"},
		Networks:     map[string]struct{}{netName: {}},
	}

	// hold the response from the pod creation endpoint, which will contain the new pod's ID
	var resp PodCreateResponse

	// send the request to create the pod and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/pods/create", spec, &resp); err != nil {
		logger.Error("failed to create pod %s: %v", name, err)
		return "", err
	}
	if resp.ID == "" {
		return "", fmt.Errorf("create pod %s: missing response ID", name)
	}

	// log the successful creation of the pod with its name and ID, and return the new pod's ID
	logger.Debug("created pod %s with ID %s", name, resp.ID)
	return resp.ID, nil
}

// StartPod starts all containers in a pod
func (c *Client) StartPod(ctx context.Context, name string) error {

	// send the request to start the pod and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/pods/"+name+"/start", nil, nil); err != nil {
		logger.Error("failed to start pod %s: %v", name, err)
		return err
	}

	if err := c.loadPodSMTP(ctx, name); err != nil {
		return err
	}

	// log the successful start of the pod with its name and return nil to indicate success
	logger.Debug("started pod %s", name)
	return nil
}

// StopPod stops all containers in a pod
func (c *Client) StopPod(ctx context.Context, name string) error {

	// send the request to stop the pod and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/pods/"+name+"/stop", nil, nil); err != nil {
		logger.Error("failed to stop pod %s: %v", name, err)
		return err
	}

	// log the successful stop of the pod with its name and return nil to indicate success
	logger.Debug("stopped pod %s", name)
	return nil
}

// RestartPod restarts all containers in a pod
func (c *Client) RestartPod(ctx context.Context, name string) error {

	// send the request to restart the pod and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/pods/"+name+"/restart", nil, nil); err != nil {
		logger.Error("failed to restart pod %s: %v", name, err)
		return err
	}

	if err := c.loadPodSMTP(ctx, name); err != nil {
		return err
	}

	// log the successful restart of the pod with its name and return nil to indicate success
	logger.Debug("restarted pod %s", name)
	return nil
}

// RemovePod force-removes a pod and all its containers
func (c *Client) RemovePod(ctx context.Context, name string) error {

	// send the request to remove the pod with the force option and handle any errors that occur
	if err := c.delete(ctx, "/v4.0.0/libpod/pods/"+name+"?force=true"); err != nil {
		logger.Error("failed to remove pod %s: %v", name, err)
		return err
	}

	// log the successful removal of the pod with its name and return nil to indicate success
	logger.Debug("removed pod %s", name)
	return nil
}

// InspectPod returns the current state of a pod and its containers
func (c *Client) InspectPod(ctx context.Context, name string) (*PodInspect, error) {

	// hold the response from the pod inspect endpoint, which will contain the detailed state of the pod and its containers
	var inspect PodInspect

	// send the request to inspect the pod and handle any errors that occur
	if err := c.get(ctx, "/v4.0.0/libpod/pods/"+name+"/json", &inspect); err != nil {
		logger.Error("failed to inspect pod %s: %v", name, err)
		return nil, fmt.Errorf("inspect pod %s: %w", name, err)
	}

	if inspect.ID == "" || inspect.Name == "" || inspect.State == "" {
		return nil, fmt.Errorf("inspect pod %s: incomplete response", name)
	}

	// log the successful inspection of the pod with its name and return the detailed state of the pod
	logger.Debug("inspected pod %s", name)
	return &inspect, nil
}

// PodExists returns true if the named pod exists
func (c *Client) PodExists(ctx context.Context, name string) (bool, error) {
	return c.exists(ctx, "/v4.0.0/libpod/pods/"+url.PathEscape(name)+"/exists")
}

// CreateContainer creates a container within an existing pod
func (c *Client) CreateContainer(ctx context.Context, spec ContainerSpec) (string, error) {

	// replace any pre-existing container of the same name so creation doubles as an
	// in-place image update: stop and remove the old container, then create the new
	// one from the freshly pulled image (no-op on a clean create where none exists)
	if spec.Pod == "" {
		exists, err := c.ContainerExists(ctx, spec.Name)
		if err != nil {
			return "", fmt.Errorf("check container %s before create: %w", spec.Name, err)
		}
		if exists {
			if err := c.RemoveContainer(ctx, spec.Name); err != nil {
				return "", err
			}
		}
	} else if err := c.removePodMemberForReplacement(ctx, &spec); err != nil {
		return "", err
	}

	// hold the response from the container creation endpoint, which will contain the new container's ID
	var resp ContainerCreateResponse

	// send the request to create the container with the specified configuration and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/containers/create", spec, &resp); err != nil {
		logger.Error("failed to create container %s in pod %s: %v", spec.Name, spec.Pod, err)
		return "", err
	}
	if resp.ID == "" {
		return "", fmt.Errorf("create container %s: missing response ID", spec.Name)
	}

	/// log the successful creation of the container with its name, pod, and ID, and return the new container's ID
	logger.Debug("created container %s in pod %s with ID %s", spec.Name, spec.Pod, resp.ID)
	return resp.ID, nil
}

// removePodMemberForReplacement stops and removes only the inspected pod member.
func (c *Client) removePodMemberForReplacement(ctx context.Context, spec *ContainerSpec) error {
	pod, name := spec.Pod, spec.Name
	old, err := c.inspectContainer(ctx, name)
	if err != nil {
		return fmt.Errorf("inspect container %s before replacement: %w", name, err)
	}
	if old == nil {
		return nil
	}
	inspect, err := c.InspectPod(ctx, pod)
	if err != nil {
		return err
	}
	if old.Pod != inspect.ID || old.Name != name || old.IsInfra || old.ID == inspect.InfraContainerID {
		return fmt.Errorf("container %s is not a replaceable member of pod %s", name, pod)
	}

	// Bind creation to the inspected pod even if its name is reused.
	spec.Pod = inspect.ID
	path := "/v4.0.0/libpod/containers/" + url.PathEscape(old.ID)
	switch old.State.Status {
	case "removing":
		return fmt.Errorf("container %s is already being removed", name)
	case "running", "paused", "stopping":
		status, err := c.requestStatus(ctx, http.MethodPost, path+"/stop")
		if err != nil {
			return fmt.Errorf("stop container %s before replacement: %w", name, err)
		}
		if status != http.StatusNoContent && status != http.StatusNotModified {
			return fmt.Errorf("stop container %s before replacement: %w", name, apiStatusError(status))
		}
	}

	// Non-forced removal lets Podman reject live exec sessions and a container
	// started again between stop and removal.
	status, err := c.requestStatus(ctx, http.MethodDelete, path)
	if err != nil {
		return fmt.Errorf("remove container %s before replacement: %w", name, err)
	}
	if status == http.StatusOK || status == http.StatusNoContent {
		return nil
	}
	removeErr := fmt.Errorf("remove container %s before replacement: %w", name, apiStatusError(status))
	if status != http.StatusInternalServerError {
		return removeErr
	}

	// A failed delete may remove the Libpod record while leaving storage
	// behind. Ask for storage-only containers as well before reusing the name.
	var containers []struct {
		ID    string   `json:"Id"`
		Names []string `json:"Names"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/containers/json?all=true&external=true", &containers); err != nil {
		return fmt.Errorf("%w: verify removal: %w", removeErr, err)
	}
	if containers == nil {
		return fmt.Errorf("%w: verify removal: missing container list", removeErr)
	}
	for _, container := range containers {
		if container.ID == "" || container.ID == old.ID || slices.Contains(container.Names, name) {
			return fmt.Errorf("%w: container removal or name availability could not be confirmed", removeErr)
		}
	}

	for _, id := range []string{old.ID, name} {
		exists, err := c.ContainerExists(ctx, id)
		if err != nil {
			return fmt.Errorf("%w: verify container %s: %w", removeErr, id, err)
		}
		if exists {
			return fmt.Errorf("%w: container %s still exists", removeErr, id)
		}
	}

	logger.Warn("recreate: %v. Old container is absent from Podman and container storage", removeErr)
	return nil
}

// StartContainer starts a single container by name or ID
func (c *Client) StartContainer(ctx context.Context, name string) error {

	// hold the response from the container start endpoint, which is not expected to contain any meaningful data
	var out any

	// send the request to start the container and handle any errors that occur
	if err := c.post(ctx, "/v4.0.0/libpod/containers/"+name+"/start", nil, &out); err != nil {
		logger.Error("failed to start container %s: %v", name, err)
		return err
	}

	// log the successful start of the container with its name and return nil to indicate success
	logger.Debug("started container %s", name)
	return nil
}

// RemoveContainer force-removes a single container by name or ID; force=true
// gracefully stops the container (honoring its stop timeout) before removal, so
// it doubles as the stop+rm step of an in-place image update
func (c *Client) RemoveContainer(ctx context.Context, name string) error {

	// send the request to force-remove the container and handle any errors that occur
	if err := c.delete(ctx, "/v4.0.0/libpod/containers/"+name+"?force=true"); err != nil {
		logger.Error("failed to remove container %s: %v", name, err)
		return err
	}

	// log the successful removal of the container with its name and return nil to indicate success
	logger.Debug("removed container %s", name)
	return nil
}

// WaitContainer blocks until the named container exits and returns its exit code;
// it runs on the stream client so long-running containers are not cut off by the
// 120s request deadline
func (c *Client) WaitContainer(ctx context.Context, name string) (int, error) {
	body, err := c.StreamPost(ctx, "/v4.0.0/libpod/containers/"+name+"/wait?condition=exited", nil)
	if err != nil {
		logger.Error("failed to wait on container %s: %v", name, err)
		return -1, err
	}
	defer body.Close()

	b, err := io.ReadAll(body)
	if err != nil {
		logger.Error("failed to read wait response for container %s: %v", name, err)
		return -1, err
	}

	code, err := strconv.Atoi(strings.TrimSpace(string(b)))
	if err != nil {
		logger.Error("unexpected wait response for container %s: %q", name, string(b))
		return -1, fmt.Errorf("unexpected wait response for container %s: %w", name, err)
	}

	logger.Debug("container %s exited %d", name, code)
	return code, nil
}

// ContainerOutput returns everything a stopped container wrote to stdout and stderr
func (c *Client) ContainerOutput(ctx context.Context, name string) (stdout, stderr []byte, err error) {
	body, err := c.stream(ctx, "/v4.0.0/libpod/containers/"+name+"/logs?stdout=true&stderr=true")
	if err != nil {
		logger.Error("failed to read output of container %s: %v", name, err)
		return nil, nil, err
	}
	defer body.Close()

	return demuxStream(body)
}

// CgroupControllers returns the cgroup controllers available to this Podman
// instance; rootless installs only get the ones systemd delegates to the user
func (c *Client) CgroupControllers(ctx context.Context) ([]string, error) {
	var info struct {
		Host struct {
			CgroupControllers []string `json:"cgroupControllers"`
		} `json:"host"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/info", &info); err != nil {
		logger.Error("failed to read podman info: %v", err)
		return nil, err
	}
	return info.Host.CgroupControllers, nil
}

// PullImage pulls a container image only if the local digest differs from the
// remote registry digest — skipping unnecessary re-pulls when already up to date
func (c *Client) PullImage(ctx context.Context, image string) error {

	// fetch the local image digest if it exists
	var localInspect []struct {
		Digest string `json:"Digest"`
	}
	localDigest := ""
	if err := c.GetJSON(ctx, "/v4.0.0/libpod/images/"+url.QueryEscape(image)+"/json", &localInspect); err == nil && len(localInspect) > 0 {
		localDigest = localInspect[0].Digest
	}

	// fetch the remote manifest digest without pulling the full image
	if localDigest != "" {
		path := "/v4.0.0/libpod/manifests/" + url.QueryEscape(image) + "/json"
		var remote struct {
			Digest string `json:"Digest"`
		}
		if err := c.GetJSON(ctx, path, &remote); err == nil && remote.Digest != "" {
			if remote.Digest == localDigest {
				logger.Debug("image already up to date, skipping pull: %s", image)
				return nil
			}
			logger.Debug("image digest changed (%s → %s), pulling: %s", shortDigest(localDigest), shortDigest(remote.Digest), image)
		}
	}

	logger.Debug("pulling image: %s", image)

	path := "/v4.0.0/libpod/images/pull?reference=" + url.QueryEscape(image) + "&quiet=true"

	// the pull runs on streamClient with its own deadline — c.http's 120s
	// timeout covers the whole body and aborts large pulls mid-transfer
	pullCtx, cancel := context.WithTimeout(ctx, pullImageTimeout)
	defer cancel()

	req, err := http.NewRequestWithContext(pullCtx, http.MethodPost, "http://d"+path, nil)
	if err != nil {
		logger.Error("failed to create request to pull image %s: %v", image, err)
		return err
	}

	resp, err := c.streamClient.Do(req)
	if err != nil {
		logger.Error("failed to pull image %s: %v", image, err)
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		io.Copy(io.Discard, resp.Body)
		logger.Error("failed to pull image %s: status %d", image, resp.StatusCode)
		return fmt.Errorf("failed to pull image %s: status %d", image, resp.StatusCode)
	}

	// libpod answers 200 and reports auth, rate-limit, and manifest failures
	// inside the streamed body, so the body decides whether the pull succeeded
	dec := json.NewDecoder(resp.Body)
	pulled := false
	for {
		var report struct {
			Error  string   `json:"error"`
			ID     string   `json:"id"`
			Images []string `json:"images"`
		}
		if err := dec.Decode(&report); err != nil {
			if err == io.EOF {
				break
			}
			logger.Error("failed to pull image %s: decoding pull report: %v", image, err)
			return fmt.Errorf("failed to pull image %s: decoding pull report: %w", image, err)
		}
		if report.Error != "" {
			logger.Error("failed to pull image %s: %s", image, report.Error)
			return fmt.Errorf("failed to pull image %s: %s", image, report.Error)
		}
		if report.ID != "" || len(report.Images) > 0 {
			pulled = true
		}
	}
	if !pulled {
		logger.Error("failed to pull image %s: libpod reported no image", image)
		return fmt.Errorf("failed to pull image %s: libpod reported no image", image)
	}

	logger.Debug("pulled image: %s", image)
	return nil
}

// StreamLogs streams container logs and writes them to the provided writer
func (c *Client) StreamLogs(ctx context.Context, containerName string, tail int, w io.Writer) error {

	// setup the request to stream the container logs by sending a GET request to the container logs endpoint with the follow, stdout, stderr, and tail query parameters set appropriately, and handle any errors that occur
	path := fmt.Sprintf(
		"/v4.0.0/libpod/containers/%s/logs?follow=true&stdout=true&stderr=true&tail=%d",
		containerName, tail,
	)

	// execute the request to stream the logs and handle any errors that occur, ensuring that the response body is properly closed when done, and copy the log output from the response body to the provided writer
	body, err := c.stream(ctx, path)
	if err != nil {
		logger.Error("failed to stream logs for container %s: %v", containerName, err)
		return err
	}
	defer body.Close()

	// copy the log output from the response body to the provided writer and return any errors that occur during the copy operation
	_, err = io.Copy(w, body)
	if err != nil {
		logger.Error("error while streaming logs for container %s: %v", containerName, err)
	}

	// log the successful streaming of the logs for the container with its name and return any errors that occurred during the copy operation
	logger.Debug("finished streaming logs for container %s", containerName)
	return err
}

// FlushCache deletes all files under the nginx fastcgi cache directory in the nginx container
func (c *Client) FlushCache(ctx context.Context, containerName string, cachePath string) error {

	// setup the command specification for the exec instance to delete all files under the nginx fastcgi cache directory, ensuring that stdout and stderr are attached to capture any output or errors from the command execution
	spec := map[string]any{
		"AttachStdout": true,
		"AttachStderr": true,
		// cache dirs are 0700 nginx-owned and the container drops CAP_DAC_OVERRIDE
		"User": "nginx",
		"Cmd":  []string{"find", cachePath, "-type", "f", "-delete"},
	}
	var execResp struct {
		ID string `json:"Id"`
	}

	// send the request to create the exec instance for the specified command and handle any errors that occur, then send the request to start the exec instance with the detach option enabled and handle any errors that occur
	if err := c.post(ctx,
		"/v4.0.0/libpod/containers/"+containerName+"/exec",
		spec, &execResp,
	); err != nil {
		logger.Error("failed to create exec instance in container %s: %v", containerName, err)
		return err
	}

	// send the request to start the exec instance with the detach option enabled and handle any errors that occur, then log the successful flush of the cache for the container with its name and return nil to indicate success
	if err := c.post(ctx,
		"/v4.0.0/libpod/exec/"+execResp.ID+"/start",
		map[string]any{"Detach": true}, nil,
	); err != nil {
		logger.Error("failed to start exec instance in container %s: %v", containerName, err)
		return err
	}

	// log the successful flush of the cache for the container with its name and return nil to indicate success
	logger.Debug("flushed cache for container %s", containerName)
	return nil

}

// ListPods returns every pod with its containers' states, keyed by pod name.
// One call covers every pod and container, replacing per-pod and
// per-container inspects for callers that only need state.
func (c *Client) ListPods(ctx context.Context) (map[string]PodSummary, error) {
	var pods []PodSummary
	if err := c.get(ctx, "/v4.0.0/libpod/pods/json", &pods); err != nil {
		return nil, fmt.Errorf("list pods: %w", err)
	}

	out := make(map[string]PodSummary, len(pods))
	for _, p := range pods {
		out[p.Name] = p
	}
	return out, nil
}

// WatchEvents holds the Podman event stream open and calls onEvent for every
// container or pod lifecycle event until the stream ends or ctx is cancelled.
// The filter leaves out exec and attach events so WP-CLI runs and cron execs
// do not trigger state refreshes.
func (c *Client) WatchEvents(ctx context.Context, onEvent func()) error {
	filters := url.QueryEscape(`{"type":["container","pod"],"event":["create","start","stop","died","kill","oom","pause","unpause","restart","remove"]}`)
	body, err := c.stream(ctx, "/v4.0.0/libpod/events?stream=true&filters="+filters)
	if err != nil {
		return fmt.Errorf("events stream: %w", err)
	}
	defer body.Close()

	dec := json.NewDecoder(body)
	for {
		var ev struct{}
		if err := dec.Decode(&ev); err != nil {
			if ctx.Err() != nil {
				return nil
			}
			return fmt.Errorf("events stream: %w", err)
		}
		onEvent()
	}
}

// PruneOrphanedPods removes any site pods (prefixed pn-) that are in a degraded or created state
// and have no matching site — known holds the pod names of every site in the database
func (c *Client) PruneOrphanedPods(ctx context.Context, known map[string]bool) error {

	// loop through the pod statuses of "degraded" and "created" to find any pods that are in those states, and for each status, send a request to list the pods with a filter for that status, then delete any site pod that no longer belongs to a site, logging any errors that occur during the deletion process
	for _, status := range []string{"degraded", "created"} {
		var pods []struct {
			Name string `json:"Name"`
		}

		// send the request to list the pods with a filter for the current status and handle any errors that occur
		if err := c.get(ctx, "/v4.0.0/libpod/pods/json?filters="+
			url.QueryEscape(`{"status":["`+status+`"]}`), &pods); err != nil {
			logger.Error("failed to list pods with status %s: %v", status, err)
			continue
		}

		// a known site's pod is never touched here — after a host reboot it can sit
		// in created or degraded until startup restore brings it back up
		for _, p := range pods {
			if strings.HasPrefix(p.Name, "pn-") && !known[p.Name] {
				if err := c.delete(ctx, "/v4.0.0/libpod/pods/"+p.Name+"?force=true"); err != nil {
					logger.Error("failed to delete pod %s: %v", p.Name, err)
				}
			}
		}
	}

	// log the completion of the prune operation for orphaned pods and return nil to indicate success
	logger.Debug("pruned orphaned pods")
	return nil
}

// PruneImages removes dangling (untagged) images from the local store —
// the API equivalent of `podman image prune -f`. Returns the number of
// images reclaimed so callers can log the result.
func (c *Client) PruneImages(ctx context.Context) (int, error) {

	// send the prune request to the libpod images prune endpoint; with no
	// filters supplied the daemon removes only dangling images, matching the
	// default `podman image prune` behavior, and decode the list of removed
	// images so we can report how many were reclaimed
	var pruned []struct {
		Id string `json:"Id"`
	}
	if err := c.post(ctx, "/v4.0.0/libpod/images/prune", nil, &pruned); err != nil {
		logger.Error("failed to prune dangling images: %v", err)
		return 0, err
	}

	// log the completion of the prune operation with the count of reclaimed images and return that count to the caller
	logger.Debug("pruned %d dangling image(s)", len(pruned))
	return len(pruned), nil
}

// FlushPHPCache clears the OPcache by sending SIGUSR2 to PHP-FPM (PID 1) inside the PHP container
func (c *Client) FlushPHPCache(ctx context.Context, containerName string) error {

	// signal the php-fpm master (PID 1) for a graceful reload, which clears the opcode cache
	spec := map[string]any{
		"AttachStdout": true,
		"AttachStderr": true,
		"Cmd":          []string{"kill", "-USR2", "1"},
	}
	var execResp struct {
		ID string `json:"Id"`
	}

	if err := c.post(ctx,
		"/v4.0.0/libpod/containers/"+containerName+"/exec",
		spec, &execResp,
	); err != nil {
		logger.Error("failed to create php opcache flush exec in %s: %v", containerName, err)
		return err
	}

	if err := c.post(ctx,
		"/v4.0.0/libpod/exec/"+execResp.ID+"/start",
		map[string]any{"Detach": true}, nil,
	); err != nil {
		logger.Error("failed to start php opcache flush exec in %s: %v", containerName, err)
		return err
	}

	logger.Debug("flushed PHP opcache for container %s", containerName)
	return nil
}

// FlushVarnishCache issues a ban-all to the Varnish container via varnishadm,
// purging all cached objects
func (c *Client) FlushVarnishCache(ctx context.Context, containerName string) error {
	spec := map[string]any{
		"AttachStdout": false,
		"AttachStderr": false,
		"Detach":       true,
		"Cmd":          []string{"varnishadm", "ban", "req.url", "~", "."},
	}
	var execResp struct {
		ID string `json:"Id"`
	}
	if err := c.post(ctx, "/v4.0.0/libpod/containers/"+containerName+"/exec", spec, &execResp); err != nil {
		logger.Error("FlushVarnishCache: failed to create exec in %s: %v", containerName, err)
		return err
	}
	if err := c.post(ctx, "/v4.0.0/libpod/exec/"+execResp.ID+"/start", map[string]any{"Detach": true}, nil); err != nil {
		logger.Error("FlushVarnishCache: failed to start exec in %s: %v", containerName, err)
		return err
	}
	logger.Debug("FlushVarnishCache: ban issued in %s", containerName)
	return nil
}

// FlushRedisCache runs FLUSHALL inside the Redis container to clear all cached data;
// valkey-cli is tried first, falling back to redis-cli for pods still on the old Redis image
func (c *Client) FlushRedisCache(ctx context.Context, containerName, password string) error {
	var lastErr error
	for _, bin := range []string{"valkey-cli", "redis-cli"} {
		res, err := c.ExecCapture(ctx, containerName, "", []string{bin, "-a", password, "--no-auth-warning", "FLUSHALL"})
		if err == nil && res.ExitCode == 0 {
			logger.Debug("FlushRedisCache: FLUSHALL issued in %s via %s", containerName, bin)
			return nil
		}
		if err != nil {
			lastErr = err
		} else {
			lastErr = fmt.Errorf("%s exited %d", bin, res.ExitCode)
		}
		logger.Debug("FlushRedisCache: %s failed in %s: %v", bin, containerName, lastErr)
	}
	logger.Error("FlushRedisCache: failed to flush %s: %v", containerName, lastErr)
	return lastErr
}

// KillContainer sends a signal to a running container; used to trigger
// hot-reloads without a full pod recreate (e.g. SIGHUP for nginx, SIGUSR2 for php-fpm)
func (c *Client) KillContainer(ctx context.Context, name, signal string) error {
	path := fmt.Sprintf("/v4.0.0/libpod/containers/%s/kill?signal=%s", name, signal)
	if err := c.post(ctx, path, nil, nil); err != nil {
		logger.Warn("KillContainer: failed to send %s to %s: %v", signal, name, err)
		return err
	}
	logger.Debug("KillContainer: sent %s to %s", signal, name)
	return nil
}

// RestartContainer stops and restarts a single container without affecting the pod;
// used to apply config changes that cannot be hot-reloaded (e.g. redis, mariadb)
func (c *Client) RestartContainer(ctx context.Context, name string) error {
	path := fmt.Sprintf("/v4.0.0/libpod/containers/%s/restart", name)
	if err := c.post(ctx, path, nil, nil); err != nil {
		logger.Warn("RestartContainer: failed to restart %s: %v", name, err)
		return err
	}

	if err := c.loadStartedSMTP(ctx, name); err != nil {
		return err
	}

	logger.Debug("RestartContainer: restarted %s", name)
	return nil
}

// ReloadVarnish hot-reloads the VCL config inside a running Varnish container
// by loading the updated VCL file and switching to it via varnishadm
func (c *Client) ReloadVarnish(ctx context.Context, name string) error {
	// use a timestamp-based label so each reload gets a unique VCL name
	label := fmt.Sprintf("podnest_%d", time.Now().Unix())

	for _, cmd := range [][]string{
		{"varnishadm", "vcl.load", label, "/etc/varnish/default.vcl"},
		{"varnishadm", "vcl.use", label},
	} {
		spec := map[string]any{
			"AttachStdout": false,
			"AttachStderr": false,
			"Detach":       true,
			"Cmd":          cmd,
		}
		var execResp struct {
			ID string `json:"Id"`
		}
		if err := c.post(ctx, "/v4.0.0/libpod/containers/"+name+"/exec", spec, &execResp); err != nil {
			logger.Warn("ReloadVarnish: failed to create exec for %v in %s: %v", cmd, name, err)
			return err
		}
		if err := c.post(ctx, "/v4.0.0/libpod/exec/"+execResp.ID+"/start", map[string]any{"Detach": true}, nil); err != nil {
			logger.Warn("ReloadVarnish: failed to start exec for %v in %s: %v", cmd, name, err)
			return err
		}
	}

	logger.Debug("ReloadVarnish: hot-reloaded VCL in %s (label: %s)", name, label)
	return nil
}

// ContainerCgroup returns the running container's ID and Podman-reported cgroup path.
func (c *Client) ContainerCgroup(ctx context.Context, name string) (string, string, error) {
	var info struct {
		ID    string `json:"Id"`
		State struct {
			Running    bool   `json:"Running"`
			CgroupPath string `json:"CgroupPath"`
		} `json:"State"`
	}
	if err := c.get(ctx, "/v4.0.0/libpod/containers/"+url.PathEscape(name)+"/json", &info); err != nil {
		return "", "", err
	}
	if !info.State.Running || info.ID == "" || info.State.CgroupPath == "" {
		return "", "", fmt.Errorf("no running cgroup for container %s", name)
	}
	return info.ID, info.State.CgroupPath, nil
}

// ContainerStats returns resource usage for the named containers, or for
// every running container when names is empty.
func (c *Client) ContainerStats(ctx context.Context, names []string) ([]ContainerStat, error) {

	var raw struct {
		Stats []struct {
			Name     string  `json:"Name"`
			CPU      float64 `json:"CPU"`
			MemUsage uint64  `json:"MemUsage"`
			MemLimit uint64  `json:"MemLimit"`
			MemPerc  float64 `json:"MemPerc"`
		} `json:"Stats"`
	}

	var path strings.Builder
	path.WriteString("/v4.0.0/libpod/containers/stats?stream=false")
	for _, n := range names {
		path.WriteString("&containers=")
		path.WriteString(url.QueryEscape(n))
	}

	if err := c.get(ctx, path.String(), &raw); err != nil {
		return nil, err
	}

	out := make([]ContainerStat, 0, len(raw.Stats))
	for _, r := range raw.Stats {
		out = append(out, ContainerStat{
			Name:     r.Name,
			CPUPerc:  r.CPU,
			MemUsage: r.MemUsage,
			MemLimit: r.MemLimit,
			MemPerc:  r.MemPerc,
		})
	}
	return out, nil
}
