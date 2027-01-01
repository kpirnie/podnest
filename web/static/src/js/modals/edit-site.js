// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from "../api.js";
import {
  hideProgressModal,
  runtimeFamily,
  runtimeOptions,
  showProgressModal,
} from "../helpers.js";
import { router } from "../router.js";
import { toast } from "../toast.js";

export async function showEditSiteModal(site) {
  let runtimes;
  try {
    runtimes = await api.get("/sites/runtimes");
    if (!runtimes) return;
  } catch (err) {
    toast.error(err.message);
    return;
  }

  const html = `
        <div id="kp-edit-site-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">Edit Site — ${site.Name}</h3>
                <form id="edit-site-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Name</label>
                            <input class="uk-input kp-input" name="name" type="text" value="${site.Name}" readonly disabled>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Type</label>
                            <select class="uk-select kp-select" name="site_type" id="es-site-type">
                                <option value="1" ${site.SiteType === 1 || site.SiteType === 2 ? "selected" : ""}>PHP</option>
                                <option value="3" ${site.SiteType === 3 ? "selected" : ""}>Static HTML</option>
                                <option value="4" ${site.SiteType === 4 ? "selected" : ""}>Node.js</option>
                                <option value="5" ${site.SiteType === 5 ? "selected" : ""}>.NET</option>
                                <option value="7" ${site.SiteType === 7 ? "selected" : ""}>Python</option>
                                <option value="6" ${site.SiteType === 6 ? "selected" : ""}>Reverse Proxy</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s" id="es-php-version-wrap">
                            <label class="kp-label">PHP Version</label>
                            <select class="uk-select kp-select" name="php_version">
                                ${runtimeOptions(runtimes, "php", site.Runtime?.family === "php" ? site.Runtime : null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                ${runtimeOptions(runtimes, "node", site.Runtime?.family === "node" ? site.Runtime : null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                ${runtimeOptions(runtimes, "dotnet", site.Runtime?.family === "dotnet" ? site.Runtime : null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                ${runtimeOptions(runtimes, "python", site.Runtime?.family === "python" ? site.Runtime : null)}
                            </select>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="es-start-command-wrap">
                            <label class="kp-label">Start Command</label>
                            <input class="uk-input kp-input" name="start_command" type="text" value="${site.StartCommand || ""}">
                        </div>
                        <div class="uk-width-1-1 ${site.SiteType !== 1 && site.SiteType !== 2 ? "uk-hidden" : ""}" id="es-wordpress-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="install_wordpress" ${site.SiteType === 1 ? "checked" : ""}> WordPress</label>
                        </div>
                        <div class="uk-width-1-1" id="es-recreate-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="recreate" checked> Recreate the pod after saving</label>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>`;

  document.body.insertAdjacentHTML("beforeend", html);
  const modal = UIkit.modal("#kp-edit-site-modal");
  const typeSelect = document.getElementById("es-site-type");
  const phpWrap = document.getElementById("es-php-version-wrap");
  const nodeWrap = document.getElementById("es-node-version-wrap");
  const dotnetWrap = document.getElementById("es-dotnet-version-wrap");
  const pythonWrap = document.getElementById("es-python-version-wrap");
  const startWrap = document.getElementById("es-start-command-wrap");
  const wordpressWrap = document.getElementById("es-wordpress-wrap");

  const form = document.getElementById("edit-site-form");
  const recreateWrap = document.getElementById("es-recreate-wrap");
  const recreate = form.elements.recreate;

  const updateRecreate = () => {
    const type = Number(typeSelect.value);
    const family = runtimeFamily(type);
    const version = Number(form.elements[`${family}_version`]?.value);
    recreate.disabled =
      type === 6 ||
      (family &&
        !runtimes.some(
          (runtime) => runtime.family === family && runtime.id === version,
        ));
    recreateWrap.classList.toggle("uk-hidden", type === 6);
  };

  modal.show();

  const updateVisibility = (t) => {
    phpWrap.classList.toggle("uk-hidden", (t !== 1 && t !== 2) || t === 6);
    nodeWrap.classList.toggle("uk-hidden", t !== 4);
    dotnetWrap.classList.toggle("uk-hidden", t !== 5);
    pythonWrap.classList.toggle("uk-hidden", t !== 7);
    startWrap.classList.toggle("uk-hidden", t !== 4 && t !== 5 && t !== 7);
    startWrap.querySelector("input").required = t === 7;
    wordpressWrap.classList.toggle("uk-hidden", t !== 1);
  };
  updateVisibility(parseInt(typeSelect.value));
  updateRecreate();
  typeSelect.addEventListener("change", () =>
    updateVisibility(parseInt(typeSelect.value)),
  );
  form.addEventListener("change", updateRecreate);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

    const fd = new FormData(e.target);
    const selectedType = parseInt(fd.get("site_type"));
    const installWordPress =
      selectedType === 1 && fd.get("install_wordpress") === "on";
    const siteType = selectedType === 1 && !installWordPress ? 2 : selectedType;
    let runtimeVersion = null;
    if (siteType === 4) runtimeVersion = parseInt(fd.get("node_version"));
    if (siteType === 5) runtimeVersion = parseInt(fd.get("dotnet_version"));
    if (siteType === 7) runtimeVersion = parseInt(fd.get("python_version"));

    const family = runtimeFamily(siteType);
    const selected = family ? fd.get(`${family}_version`) : null;
    if (family && !selected) {
      toast.error(
        "No active runtime versions are available for this site type",
      );
      btn.disabled = false;
      btn.innerHTML = orig;
      return;
    }
    const sameRuntime =
      site.Runtime &&
      siteType === site.SiteType &&
      site.Runtime?.family === family &&
      Number(selected) === site.Runtime.id;
    const body = {
      php_version:
        family === "php" && !sameRuntime ? Number(selected) : undefined,
      site_type: siteType,
      runtime_version: sameRuntime ? undefined : runtimeVersion,
      start_command: fd.get("start_command")?.trim() || "",
    };

    try {
      await api.put(`/sites/${site.ID}`, body, site.SiteType === 2 && siteType === 1 ? 360000 : undefined);
      modal.hide();
      document.getElementById("kp-edit-site-modal")?.remove();
      if (fd.get("recreate") === "on") {
        showProgressModal(
          "Applying Changes",
          "Saving changes and recreating pod...",
        );
        try {
          await api.post(`/sites/${site.ID}/recreate`, {
            install_wordpress: installWordPress,
            prune: window.KP?.user?.role === 99,
          });
          hideProgressModal();
          toast.success("Site updated and pod recreated");
        } catch (err) {
          hideProgressModal();
          toast.error("Site saved but pod recreate failed: " + err.message);
        }
      } else {
        toast.success("Site updated");
      }
      router.go("site-detail", { id: String(site.ID) });
    } catch (err) {
      toast.error(err.message);
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  });

  document
    .getElementById("kp-edit-site-modal")
    .addEventListener("hidden", () =>
      document.getElementById("kp-edit-site-modal")?.remove(),
    );
}
