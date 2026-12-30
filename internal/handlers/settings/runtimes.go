// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package settings

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"

	"podnest/internal/apiutil"
	"podnest/internal/db"
	"podnest/internal/logger"
	"podnest/internal/models"
)

func (h *Handler) apiListRuntimes(w http.ResponseWriter, r *http.Request) {
	runtimes, err := db.ListRuntimes(h.DB, false)
	if err != nil {
		runtimeSettingsError(w, err)
		return
	}
	apiutil.JSON(w, http.StatusOK, runtimes)
}

func (h *Handler) apiAddRuntime(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Version string `json:"version"`
	}
	family := r.PathValue("family")
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&req); err != nil || !db.ValidRuntimeVersion(family, req.Version) {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid runtime family or version")
		return
	}

	added, err := db.AddRuntime(h.DB, family, req.Version)
	if err != nil {
		runtimeSettingsError(w, err)
		return
	}
	if !added {
		apiutil.ErrorMsg(w, http.StatusConflict, "runtime version already exists")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) apiUpdateRuntime(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Deprecated *bool `json:"deprecated"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&req); err != nil || req.Deprecated == nil {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "deprecated must be a boolean")
		return
	}
	state := "active"
	if *req.Deprecated {
		state = "deprecated"
	}
	h.setRuntimeState(w, r, state)
}

func (h *Handler) apiRemoveRuntime(w http.ResponseWriter, r *http.Request) {
	h.setRuntimeState(w, r, "removed")
}

func (h *Handler) setRuntimeState(w http.ResponseWriter, r *http.Request, state string) {
	id, err := strconv.Atoi(r.PathValue("id"))
	if err != nil || id < 1 {
		apiutil.ErrorMsg(w, http.StatusBadRequest, "invalid runtime ID")
		return
	}
	changed, err := db.SetRuntimeState(h.DB, r.PathValue("family"), id, state)
	if err != nil {
		runtimeSettingsError(w, err)
		return
	}
	if !changed {
		apiutil.ErrorMsg(w, http.StatusNotFound, "runtime version not found")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func runtimeSettingsError(w http.ResponseWriter, err error) {
	logger.Error("runtime settings: %v", err)
	apiutil.ErrorMsg(w, http.StatusInternalServerError, "could not access runtime catalog")
}

func decodeRuntimeCatalog(value string) ([]models.Runtime, error) {
	var runtimes []models.Runtime
	decoder := json.NewDecoder(strings.NewReader(value))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&runtimes); err != nil || len(runtimes) == 0 || decoder.Decode(new(any)) != io.EOF {
		return nil, errors.New("invalid runtime catalog")
	}
	ids := make(map[string]bool, len(runtimes))
	versions := make(map[string]bool, len(runtimes))
	for _, runtime := range runtimes {
		id := runtime.Family + ":" + strconv.Itoa(runtime.ID)
		version := runtime.Family + ":" + runtime.Version
		if runtime.ID < 1 || runtime.ID > 2147483647 || !db.ValidRuntimeVersion(runtime.Family, runtime.Version) ||
			(runtime.State != "active" && runtime.State != "deprecated" && runtime.State != "removed") ||
			ids[id] || versions[version] {
			return nil, errors.New("invalid or duplicate runtime catalog entry")
		}
		ids[id], versions[version] = true, true
	}
	return runtimes, nil
}
