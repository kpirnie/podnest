// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from '../api.js';
import { hideProgressModal, runtimeFamily, runtimeOptions, showProgressModal } from '../helpers.js';
import { router } from '../router.js';
import { toast, } from '../toast.js';

export async function showCreateSiteModal() {
    let runtimes;
    try {
        runtimes = await api.get("/sites/runtimes");
        if (!runtimes) return;
    } catch (err) {
        toast.error(err.message);
        return;
    }

    const html = `
        <div id="kp-create-site-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">New Site</h3>
                <form id="create-site-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Name</label>
                            <input class="uk-input kp-input" name="name" type="text" placeholder="mysite" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Type</label>
                            <select class="uk-select kp-select" name="site_type" id="cs-site-type">
                                <option value="1">PHP</option>
                                <option value="3">Static HTML</option>
                                <option value="4">Node.js</option>
                                <option value="5">.NET</option>
                                <option value="7">Python</option>                                
                                <option value="6">Reverse Proxy</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s" id="cs-php-version-wrap">
                            <label class="kp-label">PHP Version</label>
                            <select class="uk-select kp-select" name="php_version">
                                ${runtimeOptions(runtimes, "php")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                ${runtimeOptions(runtimes, "node")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                ${runtimeOptions(runtimes, "dotnet")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                ${runtimeOptions(runtimes, "python")}
                            </select>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="cs-start-command-wrap">
                            <label class="kp-label">Start Command</label>
                            <input class="uk-input kp-input" name="start_command" type="text" placeholder="node server.js, dotnet MyApp.dll, or gunicorn -b 0.0.0.0:8000 app:app">
                        </div>
                        <div class="uk-width-1-1" id="cs-wordpress-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="install_wordpress" checked> Install WordPress</label>
                        </div>
                        <div class="uk-width-1-1" id="cs-domains-wrap">
                            <label class="kp-label">Domains (one per line)</label>
                            <textarea class="uk-textarea kp-textarea" name="domains" rows="3" placeholder="example.com&#10;www.example.com"></textarea>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="cs-rp-note">
                            <p class="kp-muted uk-text-small">Configure domain → upstream mappings in the Routes tab after creation.</p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="server"></span> Create Site
                        </button>
                    </div>
                </form>
            </div>
        </div>`;

    document.body.insertAdjacentHTML("beforeend", html);
    const modal = UIkit.modal("#kp-create-site-modal");
    const typeSelect = document.getElementById("cs-site-type");
    const phpWrap = document.getElementById("cs-php-version-wrap");
    const nodeWrap = document.getElementById("cs-node-version-wrap");
    const dotnetWrap = document.getElementById("cs-dotnet-version-wrap");
    const pythonWrap = document.getElementById("cs-python-version-wrap");
    const startWrap = document.getElementById("cs-start-command-wrap");
    const wordpressWrap = document.getElementById("cs-wordpress-wrap");

    modal.show();

    const domainsWrap = document.getElementById("cs-domains-wrap");
    const rpNote = document.getElementById("cs-rp-note");

    typeSelect.addEventListener("change", () => {
        const t = parseInt(typeSelect.value);
        phpWrap.classList.toggle("uk-hidden", t !== 1 && t !== 2 || t === 6);
        nodeWrap.classList.toggle("uk-hidden", t !== 4);
        dotnetWrap.classList.toggle("uk-hidden", t !== 5);
        pythonWrap.classList.toggle("uk-hidden", t !== 7);
        startWrap.classList.toggle("uk-hidden", t !== 4 && t !== 5 && t !== 7);
        startWrap.querySelector("input").required = t === 7;
        wordpressWrap.classList.toggle("uk-hidden", t !== 1 || t === 6);
        domainsWrap.classList.toggle("uk-hidden", t === 6);
        rpNote.classList.toggle("uk-hidden", t !== 6);
    });

    document.getElementById("create-site-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('[type="submit"]');
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Creating...';

        const fd = new FormData(e.target);
        const siteType = parseInt(fd.get("site_type"));
        let runtimeVersion = null;
        if (siteType === 4) runtimeVersion = parseInt(fd.get("node_version"));
        if (siteType === 5) runtimeVersion = parseInt(fd.get("dotnet_version"));
        if (siteType === 7) runtimeVersion = parseInt(fd.get("python_version"));

        const family = runtimeFamily(siteType);
        if (family && !fd.get(`${family}_version`)) {
            toast.error("No active runtime versions are available for this site type");
            btn.disabled = false;
            btn.innerHTML = orig;
            return;
        }
        const body = {
            name: fd.get("name").trim(),
            php_version: parseInt(fd.get("php_version")) || 3,
            site_type: siteType,
            runtime_version: runtimeVersion,
            start_command: fd.get("start_command")?.trim() || "",
            domains: fd.get("domains").split("\n").map((d) => d.trim()).filter(Boolean),
            install_wordpress: siteType === 1 ? fd.get("install_wordpress") === "on" : false,
        };

        modal.hide();
        document.getElementById("kp-create-site-modal")?.remove();
        const progressMsg = siteType === 6
            ? `Setting up '${body.name}' as a reverse proxy...`
            : `Setting up '${body.name}' — pulling images and provisioning containers...`;
        showProgressModal("Creating Site", progressMsg);

        try {
            await api.post("/sites", body, 600000);
            hideProgressModal();
            toast.success(`Site '${body.name}' created`);
            router.go("sites");
        } catch (err) {
            hideProgressModal();
            toast.error(err.message);
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    document.getElementById("kp-create-site-modal")
        .addEventListener("hidden", () => document.getElementById("kp-create-site-modal")?.remove());
}
