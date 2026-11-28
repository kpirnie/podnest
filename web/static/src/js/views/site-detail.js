// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from '../api.js';
import { confirm, escapeHtml, hideProgressModal, showCloneModal, showProgressModal, showRenameModal, statusBadge } from '../helpers.js';
import { showEditSiteModal } from '../modals/edit-site.js';
import { router } from '../router.js';
import { toast } from '../toast.js';
import { loadBackupsPanel, renderBackupsTab, wireBackupsPanel } from './site-backups.js';
import { loadBasicAuthTab, renderBasicAuthTab, wireBasicAuthTab } from './site-basicauth.js';
import { renderConfigTab, renderProxyCacheTab, renderVarnishTab, wireConfigTabs } from './site-configs.js';
import { loadCronsPanel, renderCronsTab, wireCronsPanel } from './site-crons.js';
import { initDBToolsPills, renderDBToolsTab, wireDBToolsTab } from './site-dbtools.js';
import { loadFilesPanel, renderFilesTab, wireFilesTab } from './site-files.js';
import { renderLogsTab, wireLogsTab } from './site-logs.js';
import { loadManagersTab, renderManagersTab, wireManagersTab } from './site-managers.js';
import { loadAllDomainSSL, renderOverviewTab, wireDomainActions, wireOverviewTab } from './site-overview.js';
import { loadRedirectsTab, renderRedirectsTab, wireRedirectsTab } from './site-redirects.js';
import { initSecurityPills, loadSecurityPanel, renderSecurityPanel, wireSecurityPanel } from './site-security.js';
import { renderSMTPTab, wireSMTPTab } from './site-smtp.js';
import { loadStatsTab, renderStatsTab, wireStatsTab } from './site-stats.js';
import { loadWAFTab, wireWAFTab } from './site-waf.js';
import { renderWPCLITab, wireWPCLITab } from './site-wpcli.js';
import { loadWPUpdatesTab, renderWPUpdatesTab, wireWPUpdatesTab } from './site-wpupdates.js';

// initPillTabs wires the 4-pill nav to the uk-switcher and manages the manage dropdown.
// tab, when it names a pill inside a sub-panel (security, WAF), lands the view on
// that panel with the pill active.
function initPillTabs(root, id, tab) {
    const pills = root.querySelector("#kp-site-pills");
    const switcher = root.querySelector("#kp-site-switcher");
    const managePill = root.querySelector("#kp-manage-pill");
    const dropdown = root.querySelector("#kp-manage-dropdown");
    if (!pills || !switcher) return;

    // sub-panels carry their own pills; their indexes vary by site type, so resolve them from the DOM
    const subPills = ["#kp-sec-pills", "#kp-waf-pills", "#kp-db-pills"].map(sel => root.querySelector(sel)).filter(Boolean);
    const panelIdx = (el) => [...switcher.children].findIndex(li => li.contains(el));

    // show the nth switcher panel and update pill active states
    function showPanel(idx, fromDropdown = false) {
        UIkit.switcher(switcher).show(idx);

        // clear all direct-pill active classes
        pills.querySelectorAll(":scope > li[data-pill]").forEach(li => li.classList.remove("kp-pill-active"));

        if (fromDropdown) {
            // highlight the manage pill when a dropdown item is active
            managePill?.classList.add("kp-pill-active");
            // mark the active dropdown link
            dropdown?.querySelectorAll("a[data-switcher]").forEach(a => {
                a.classList.toggle("kp-dd-active", parseInt(a.dataset.switcher, 10) === idx);
            });
        } else {
            managePill?.classList.remove("kp-pill-active");
            dropdown?.querySelectorAll("a[data-switcher]").forEach(a => a.classList.remove("kp-dd-active"));
        }

        // keep a sub-panel's active pill in the hash only while that panel is showing
        const sub = subPills.find(p => panelIdx(p) === idx);
        const seg = sub?.querySelector(":scope > li.kp-pill-active")?.dataset.tab;
        history.replaceState(null, "", seg ? `#site-detail/${id}/${seg}` : `#site-detail/${id}`);
    }

    // direct pill clicks (Overview / Stats / Logs)
    pills.querySelectorAll(":scope > li[data-pill] > a").forEach(a => {
        a.addEventListener("click", (e) => {
            e.preventDefault();
            const idx = parseInt(a.closest("li").dataset.pill, 10);
            showPanel(idx, false);
        });
    });

    // manage pill toggle
    const manageBtn = managePill?.querySelector(".kp-pill-dropdown-btn");
    manageBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.hidden = !dropdown.hidden;
        managePill.classList.toggle("kp-pill-active", !dropdown.hidden);
    });

    // dropdown item clicks
    dropdown?.querySelectorAll("a[data-switcher]").forEach(a => {
        a.addEventListener("click", (e) => {
            e.preventDefault();
            dropdown.hidden = true;
            showPanel(parseInt(a.dataset.switcher, 10), true);
        });
    });

    // close dropdown on outside click
    document.addEventListener("click", (e) => {
        if (dropdown && !managePill.contains(e.target)) {
            dropdown.hidden = true;
        }
    }, { capture: true });

    // land on the sub-panel whose pills name the hash tab, otherwise
    // initialise to the Stats panel (index 1 for both layouts)
    const landing = tab ? subPills.find(p => [...p.children].some(li => li.dataset.tab === tab)) : null;
    if (landing) showPanel(panelIdx(landing), true);
    else UIkit.switcher(switcher).show(1);
}

// renderRoutesTab returns the static HTML shell for the reverse proxy routes tab
function renderRoutesTab() {
    return `
        <div class="kp-card uk-padding uk-margin-top">
            <h3 class="kp-view-title uk-margin-bottom">Upstream Routes</h3>
            <p class="kp-muted uk-text-small uk-margin-bottom">
                Each domain maps to one or more upstream URLs. Multiple upstreams for the same
                domain are load-balanced via round-robin.
            </p>
            <div id="rp-routes-list"></div>
            <button class="uk-button kp-btn-ghost uk-margin-small-top" id="rp-add-row">
                <span uk-icon="plus"></span> Add Route
            </button>
            <div class="uk-flex uk-flex-right uk-margin-top">
                <button class="uk-button kp-btn-primary" id="rp-save-btn">
                    <span uk-icon="check"></span> Save Routes
                </button>
            </div>
        </div>`;
}

// renderRouteRow returns a single editable domain→upstream row
function renderRouteRow(domain = "", upstream = "", passHost = false, skipVerify = false) {
    return `
        <div class="rp-route-row uk-flex uk-flex-middle uk-margin-small-bottom" style="gap:8px">
            <span>Host:</span><input class="uk-input kp-input" style="flex:1" placeholder="example.com" value="${domain}" data-field="domain">
            <span>Upstream:</span><input class="uk-input kp-input" style="flex:2" placeholder="https://10.0.0.1:8080" value="${upstream}" data-field="upstream">
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Send incoming domain as Host header instead of upstream hostname">
                <input type="checkbox" class="uk-checkbox" data-field="pass_host" ${passHost ? "checked" : ""}> Pass Host
            </label>
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Do not verify the upstream's TLS certificate. Insecure — only for self-signed or private-CA https upstreams you control">
                <input type="checkbox" class="uk-checkbox" data-field="skip_verify" ${skipVerify ? "checked" : ""}> Skip TLS Verify
            </label>
            <button class="uk-button kp-btn-ghost kp-btn-sm rp-remove-row" uk-tooltip="Remove"><span uk-icon="trash"></span></button>
        </div>`;
}

// loadRoutesTab fetches existing routes and populates the routes editor
async function loadRoutesTab(id) {
    const list = document.getElementById("rp-routes-list");
    if (!list) return;
    try {
        const routes = await api.get(`/sites/${id}/rp-routes`);
        list.innerHTML = routes.length
            ? routes.map(r => renderRouteRow(r.Domain, r.Upstream, r.PassHost, r.SkipVerify)).join("")
            : renderRouteRow();
    } catch (e) {
        toast.error("Failed to load routes: " + e.message);
    }
}

// wireRoutesTab binds add-row, remove-row, and save actions for the routes editor
function wireRoutesTab(root, id, signal) {
    root.addEventListener("click", async (e) => {
        if (e.target.closest("#rp-add-row")) {
            document.getElementById("rp-routes-list")
                .insertAdjacentHTML("beforeend", renderRouteRow());
            return;
        }
        if (e.target.closest(".rp-remove-row")) {
            e.target.closest(".rp-route-row").remove();
            return;
        }
        if (!e.target.closest("#rp-save-btn")) return;

        const btn = e.target.closest("#rp-save-btn");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

        const routes = [...document.querySelectorAll(".rp-route-row")].map(row => ({
            Domain: row.querySelector('[data-field="domain"]').value.trim(),
            Upstream: row.querySelector('[data-field="upstream"]').value.trim(),
            PassHost: row.querySelector('[data-field="pass_host"]').checked,
            SkipVerify: row.querySelector('[data-field="skip_verify"]').checked,
        })).filter(r => r.Domain && r.Upstream);

        try {
            await api.put(`/sites/${id}/rp-routes`, routes);
            toast.success("Routes saved");
        } catch (err) {
            toast.error(err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    }, { signal });
}

// containerIcon maps a container role suffix to a UIkit icon name
function containerIcon(name) {
    if (name.endsWith("-nginx")) return "world";
    if (name.endsWith("-php")) return "code";
    if (name.endsWith("-db")) return "database";
    if (name.endsWith("-redis")) return "server";
    if (name.endsWith("-varnish")) return "grid";
    if (name.endsWith("-pma")) return "table";
    if (name.endsWith("-app")) return "laptop";
    return "bolt";
}

function containerLabel(name) {
    const role = name.split("-").pop();
    const labels = {
        nginx: "Nginx", php: "PHP-FPM", db: "MariaDB",
        redis: "Redis", varnish: "Varnish", pma: "phpMyAdmin",
        app: "App",
    };
    return labels[role] ?? role;
}

// healthColor maps a Podman container state to a CSS color variable
function healthColor(status) {
    switch (status) {
        case "running": return "var(--kp-success)";
        case "exited":
        case "stopped":
        case "dead": return "var(--kp-danger)";
        case "created":
        case "configured":
        case "initialized":
        case "paused":
        case "stopping":
        case "restarting": return "var(--kp-warning)";
        default: return "var(--kp-text-dim)";
    }
}

// renderHealthBadges builds the badge HTML from a container health array
function renderHealthBadges(containers) {
    if (!containers || !containers.length) return "";
    return containers
        .filter(c => !c.name.endsWith("-infra"))
        .map(c => `
            <span class="kp-health-badge"
                data-container="${escapeHtml(c.name)}"
                title="Restart the Container"
                style="cursor:pointer;color:${healthColor(c.status)}">
                <span uk-icon="icon: ${containerIcon(c.name)}; ratio: 1.1"></span>
                <span class="kp-health-badge-label">${escapeHtml(containerLabel(c.name))}</span>
            </span>
        `).join("");
}

// wireHealthBadges opens the health WebSocket for the site and drives the badge row.
function wireHealthBadges(root, id, signal) {
    const container = root.querySelector("#sd-health-badges");
    if (!container) return;

    const proto = location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${proto}://${location.host}/api/sites/${id}/health/stream`);

    // last pushed states — the server only pushes on change, so a restart that
    // ends where it started never sends a frame to clear the restarting color
    let last = [];

    const paint = () => {
        if (signal.aborted) return;
        container.innerHTML = renderHealthBadges(last);
        // wire click-to-restart on freshly rendered badges
        container.querySelectorAll(".kp-health-badge").forEach(badge => {
            badge.addEventListener("click", async () => {
                // immediately signal restarting so users don't double-click
                badge.style.color = healthColor("restarting");

                const cname = badge.dataset.container;
                const role = cname.split("-").pop();
                try {
                    await api.post(`/sites/${id}/containers/${role}/restart`);
                    toast.success(`${containerLabel(cname)} restarted`);
                } catch (err) {
                    toast.error(err.message);
                }
                // repaint from the last pushed states so the badge reflects true state
                paint();
            });
        });
    };

    socket.onmessage = (e) => {
        try {
            last = JSON.parse(e.data);
            paint();
        } catch (_) { /* ignore malformed frames */ }
    };

    signal.addEventListener("abort", () => {
        if (socket.readyState < WebSocket.CLOSING) socket.close();
    }, { once: true });
}

export async function viewSiteDetail(root, { id, tab }, signal) {
    // fetch site detail and full site list in parallel for the nav selector
    const [{ site, domains, sftp }, rawSites, configs] = await Promise.all([
        api.get(`/sites/${id}`),
        api.get("/sites"),
        api.get(`/sites/${id}/configs`),
    ]);
    if (signal.aborted) return;

    const allSites = Array.isArray(rawSites) ? rawSites : [];
    // a site can push onto its parent and onto any of its own clones
    const pushTargets = allSites.filter(s => s.ID === site.ParentID || s.ParentID === site.ID);
    const showPHP = site.SiteType === 1 || site.SiteType === 2;
    const showSMTP = [1, 2, 4, 5, 7].includes(site.SiteType);
    const isRP = site.SiteType === 6;
    const showCrons = [1, 2, 4, 5, 7].includes(site.SiteType);
    const hasDB = [1, 2, 4, 5, 7].includes(site.SiteType);
    const isAdmin = window.KP?.user?.role === 99;

    root.innerHTML = `
        <div class="kp-view-header">
            <div class="uk-flex uk-flex-middle" style="gap:12px">
                <button class="kp-btn-icon" id="sd-back"><span uk-icon="arrow-left"></span></button>
                <div class="kp-site-nav-wrap">
                    <select id="sd-site-nav" class="uk-select kp-select">
                        ${allSites.map(s => `<option value="${s.ID}" ${s.ID === site.ID ? "selected" : ""}>${s.Name}</option>`).join("")}
                    </select>
                    <span class="kp-site-nav-arrow">&#9660;</span>
                </div>
                ${!isRP ? statusBadge(site.SiteStatus) : ""}
            </div>
            <div class="uk-flex" style="gap:8px;flex-wrap:wrap">
                ${!isRP ? `
                ${site.SiteStatus === 1
                ? `<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="stop" data-id="${id}" uk-tooltip="Stop the Site"><span uk-icon="ban"></span></button>`
                : `<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="start" data-id="${id}" uk-tooltip="Start the Site"><span uk-icon="play"></span></button>`
            }
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="restart" data-id="${id}" uk-tooltip="Restart the Site"><span uk-icon="refresh"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="flush" data-id="${id}" uk-tooltip="Flush the Caches"><span uk-icon="bolt"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-fix-permissions" aria-label="Fix Permissions" uk-tooltip="Fix Permissions"><span uk-icon="lock" aria-hidden="true"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate" id="sd-recreate" uk-tooltip="Recreate &amp; Update the Pod"><span uk-icon="history"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-clone" uk-tooltip="Clone the Site"><span uk-icon="move"></span></button>
                ` : ""}
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-rename" uk-tooltip="Rename the Site"><span uk-icon="tag"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-edit" uk-tooltip="Edit the Site"><span uk-icon="pencil"></span></button>
            </div>
        </div>
 
        ${isRP ? `
        <!-- tab pills (reverse proxy) -->
        <ul class="kp-tab-pills" id="kp-site-pills">
            <li data-pill="0"><a href="#">Routes</a></li>
            <li id="kp-manage-pill">
                <a href="javascript:void(0);" class="kp-pill-dropdown-btn">
                    Manage <span uk-icon="icon: chevron-down; ratio: 0.8"></span>
                </a>
                <div class="kp-pill-dropdown" id="kp-manage-dropdown" hidden>
                    <div class="kp-pill-dropdown-section">Config</div>
                    <a href="#" data-switcher="3"><span uk-icon="icon: bolt; ratio: 0.85"></span> Proxy Cache</a>
                    <hr>
                    <div class="kp-pill-dropdown-section">Security</div>
                    <a href="#" data-switcher="4"><span uk-icon="icon: lock; ratio: 0.85"></span> Security</a>
                    <a href="#" data-switcher="5"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> WAF</a>
                    <a href="#" data-switcher="6"><span uk-icon="icon: user; ratio: 0.85"></span> Basic Auth</a>
                    ${isAdmin ? `<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>` : ""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="2"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${renderRoutesTab()}</li>
            <li>${renderStatsTab(id, site.SiteType)}</li>
            <li>${renderLogsTab(id, site.SiteType)}</li>
            <li>${renderProxyCacheTab(id, configs["6"])}</li>
            <li>${renderSecurityPanel(id)}</li>
            <li id="waf-tab-panel"></li>
            <li>${renderBasicAuthTab()}</li>
            ${isAdmin ? `<li>${renderManagersTab()}</li>` : ""}
        </ul>
        ` : `

        <!-- tab pills -->
        <ul class="kp-tab-pills" id="kp-site-pills">
            <li data-pill="0"><a href="#">Overview</a></li>
            <li id="kp-manage-pill">
                <a href="javascript:void(0);" class="kp-pill-dropdown-btn">
                    Manage <span uk-icon="icon: chevron-down; ratio: 0.8"></span>
                </a>
                <div class="kp-pill-dropdown" id="kp-manage-dropdown" hidden>
                    <div class="kp-pill-dropdown-section">Config</div>
                    <a href="#" data-switcher="2"><span uk-icon="icon: settings; ratio: 0.85"></span> Nginx</a>
                    ${showPHP ? `<a href="#" data-switcher="3"><span uk-icon="icon: code; ratio: 0.85"></span> PHP</a>` : ""}
                    <a href="#" data-switcher="${showPHP ? 4 : 3}"><span uk-icon="icon: database; ratio: 0.85"></span> MariaDB</a>
                    <a href="#" data-switcher="${showPHP ? 5 : 4}"><span uk-icon="icon: bolt; ratio: 0.85"></span> Proxy Cache</a>
                    <a href="#" data-switcher="${showPHP ? 6 : 5}"><span uk-icon="icon: server; ratio: 0.85"></span> Redis</a>
                    <a href="#" data-switcher="${showPHP ? 7 : 6}"><span uk-icon="icon: world; ratio: 0.85"></span> Varnish</a>
                    ${showSMTP ? `<a href="#" id="sd-smtp-tab" data-switcher="smtp"><span uk-icon="icon: mail; ratio: 0.85"></span> SMTP</a>` : ""}
                    <hr>
                    <div class="kp-pill-dropdown-section">Security</div>
                    <a href="#" data-switcher="${showPHP ? 9 : 8}"><span uk-icon="icon: lock; ratio: 0.85"></span> Security</a>
                    <a href="#" data-switcher="${showPHP ? 10 : 9}"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> WAF</a>
                    <a href="#" data-switcher="${showPHP ? 11 : 10}"><span uk-icon="icon: user; ratio: 0.85"></span> Basic Auth</a>
                    <hr>
                    <div class="kp-pill-dropdown-section">Tools</div>
                    ${site.SiteType === 1 ? `<a href="#" data-switcher="${showPHP ? 12 : 11}"><span uk-icon="icon: file-text; ratio: 0.85"></span> WP-CLI</a>` : ""}
                    ${site.SiteType === 1 ? `<a href="#" data-switcher="wordpress"><span uk-icon="icon: wordpress; ratio: 0.85"></span> WordPress</a>` : ""}
                    <a href="#" data-switcher="${site.SiteType === 1 ? (showPHP ? 13 : 12) : (showPHP ? 12 : 11)}"><span uk-icon="icon: history; ratio: 0.85"></span> Backups</a>
                    ${hasDB ? `<a href="#" data-switcher="database"><span uk-icon="icon: table; ratio: 0.85"></span> Database</a>` : ""}
                    ${showCrons ? `<a href="#" data-switcher="${site.SiteType === 1 ? (showPHP ? 14 : 13) : (showPHP ? 13 : 12)}"><span uk-icon="icon: clock; ratio: 0.85"></span> Crons</a>` : ""}
                    <a href="#" data-switcher="${(site.SiteType === 1 ? (showPHP ? 15 : 14) : (showPHP ? 14 : 13)) - (showCrons ? 0 : 1)}"><span uk-icon="icon: forward; ratio: 0.85"></span> Redirects</a>
                    <a href="#" data-switcher="files"><span uk-icon="icon: folder; ratio: 0.85"></span> Files</a>
                    ${isAdmin ? `<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>` : ""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="${showPHP ? 8 : 7}"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels (driven by pills above) -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${renderOverviewTab(site, domains ?? [], sftp, site.ParentID ?? 0, allSites.find(s => s.ID === site.ParentID)?.Name ?? null, pushTargets)}</li>
            <li>${renderStatsTab(id, site.SiteType)}</li>
            <li>${renderConfigTab(id, 1, configs["1"])}</li>
            ${showPHP ? `<li>${renderConfigTab(id, 2, configs["2"])}</li>` : ""}
            <li>${renderConfigTab(id, 3, configs["3"])}</li>
            <li>${renderProxyCacheTab(id, configs["6"])}</li>
            <li>${renderConfigTab(id, 4, configs["4"])}</li>
            <li>${renderVarnishTab(id, configs["5"])}</li>
            <li>${renderLogsTab(id, site.SiteType)}</li>
            <li>${renderSecurityPanel(id)}</li>
            <li id="waf-tab-panel"></li>
            <li>${renderBasicAuthTab()}</li>
            ${site.SiteType === 1 ? `<li>${renderWPCLITab(id)}</li>` : ""}
            <li>${renderBackupsTab(id)}</li>
            ${showCrons ? `<li>${renderCronsTab(id)}</li>` : ""}
            <li>${renderRedirectsTab()}</li>
            ${hasDB ? `<li>${renderDBToolsTab(id, site.SiteType)}</li>` : ""}
            ${site.SiteType === 1 ? `<li>${renderWPUpdatesTab()}</li>` : ""}
            ${isAdmin ? `<li>${renderManagersTab()}</li>` : ""}
            ${showSMTP ? `<li>${renderSMTPTab(!showPHP)}</li>` : ""}
            <li>${renderFilesTab(id)}</li>
        </ul>`}`;

    document.getElementById("sd-back").addEventListener("click", () => router.go("sites"));
    document.getElementById("sd-edit").addEventListener("click", () => showEditSiteModal(site));
    document.getElementById("sd-rename").addEventListener("click", async () => {
        const name = await showRenameModal(site.Name);
        if (!name || name === site.Name) return;
        showProgressModal("Renaming Site", "Moving the database, files, and pod — this may take a few minutes...");
        try {
            await api.post(`/sites/${id}/rename`, { name }, 1800000);
            hideProgressModal();
            toast.success(`Site renamed to '${name}'`);
            if (!signal.aborted) router.go("site-detail", { id });
        } catch (e) {
            hideProgressModal();
            toast.error(e.message);
        }
    });

    // navigate to selected site when the dropdown changes
    document.getElementById("sd-site-nav")?.addEventListener("change", (e) => {
        router.go("site-detail", { id: e.target.value });
    });

    // security rules, WAF, and logs apply to all site types including reverse proxy
    wireSecurityPanel(root);
    initSecurityPills(root, tab);
    loadSecurityPanel(root);
    wireLogsTab(root, id, signal);
    wireWAFTab(root, id, signal);
    loadWAFTab(id, tab, signal);

    // reverse proxy sites only need route management — skip all pod wiring,
    // but stats (from the per-site access.log) and basic auth still apply
    if (isRP) {
        wireRoutesTab(root, id, signal);
        wireConfigTabs(root, id, signal);
        loadRoutesTab(id); // populate existing routes on load
        wireStatsTab(root, id, site.SiteType, signal);
        loadStatsTab(root, id, site.SiteType, signal);
        wireBasicAuthTab(root, id);
        loadBasicAuthTab(root, id);
        initPillTabs(root, id, tab); // wire pill nav for RP sites
        // resolve the Managers dropdown index to its panel's position, then wire it
        if (isAdmin) {
            const _rpSwitcher = root.querySelector("#kp-site-switcher");
            const _mgrLink = root.querySelector('a[data-switcher="managers"]');
            const _mgrPanel = root.querySelector("#managers-panel");
            if (_rpSwitcher && _mgrLink && _mgrPanel) _mgrLink.dataset.switcher = String([..._rpSwitcher.children].findIndex(li => li.contains(_mgrPanel)));
            wireManagersTab(root, id);
            loadManagersTab(root, id);
        }
        return;
    }

    const fixPermissions = root.querySelector("#sd-fix-permissions");
    fixPermissions.addEventListener("click", async () => {
        fixPermissions.disabled = true;
        try {
            if (!await confirm("Fix Permissions", "Repair ownership and permissions for this site?") || signal.aborted) return;
            fixPermissions.setAttribute("aria-busy", "true");
            const result = await api.post(`/sites/${id}/fix-permissions`, undefined, 600000);
            if (result?.status === "repaired") toast.success("Site permissions repaired");
        } catch (e) {
            toast.error(e.name === "AbortError" ? "Permission repair timed out" : e.message);
        } finally {
            fixPermissions.removeAttribute("aria-busy");
            fixPermissions.disabled = false;
        }
    });

    document.getElementById("sd-recreate").addEventListener("click", async () => {
        showProgressModal("Recreating Pod", "Recreating containers for this site...");
        try {
            await api.post(`/sites/${id}/recreate`, { prune: window.KP?.user?.role === 99 });
            hideProgressModal();
            toast.success("Pod recreated");
            if (!signal.aborted) router.go("site-detail", { id });
        } catch (e) {
            hideProgressModal();
            toast.error(e.message);
        }
    });

    document.getElementById("sd-clone")?.addEventListener("click", async () => {
        const clone = await showCloneModal(site.Name);
        if (!clone) return;
        showProgressModal("Cloning Site", "Copying files and database — this may take a few minutes...");
        try {
            await api.post(`/sites/${id}/clone`, clone, 600000);
            hideProgressModal();
            toast.success(`Site cloned as '${clone.name}'`);
            if (!signal.aborted) router.go("sites");
        } catch (e) {
            hideProgressModal();
            toast.error(e.message);
        }
    });

    // wire up everything
    wireConfigTabs(root, id, signal);
    wireDomainActions(root, id);
    if (site.SiteType === 1) wireWPCLITab(root, id);
    wireOverviewTab(root, id, site, pushTargets);
    wireBackupsPanel(root, id);
    loadBackupsPanel(root, id);
    if (showCrons) { wireCronsPanel(root, id); loadCronsPanel(root, id); }
    wireRedirectsTab(root, id);
    loadRedirectsTab(id);

    // resolve the Files dropdown index to the appended panel's position, then wire it
    const _fmSwitcher = root.querySelector("#kp-site-switcher");
    const _fmLink = root.querySelector('a[data-switcher="files"]');
    if (_fmSwitcher && _fmLink) _fmLink.dataset.switcher = String(_fmSwitcher.children.length - 1);
    wireFilesTab(root, id);
    loadFilesPanel(root, id);

    if (showSMTP) {
        const smtpLink = root.querySelector("#sd-smtp-tab");
        const smtpPanel = root.querySelector("#smtp-panel");
        smtpLink.dataset.switcher = String([..._fmSwitcher.children].findIndex(li => li.contains(smtpPanel)));
        wireSMTPTab(smtpPanel, smtpLink, id);
    }

    // resolve the Database dropdown index to its panel's position, then wire it
    if (hasDB) {
        const _dbLink = root.querySelector('a[data-switcher="database"]');
        const _dbPanel = root.querySelector("#dbtools-panel");
        if (_fmSwitcher && _dbLink && _dbPanel) _dbLink.dataset.switcher = String([..._fmSwitcher.children].findIndex(li => li.contains(_dbPanel)));
        wireDBToolsTab(root, id);
        initDBToolsPills(root, tab);
    }

    // resolve the WordPress dropdown index to its panel's position, then wire it
    if (site.SiteType === 1) {
        const _wpLink = root.querySelector('a[data-switcher="wordpress"]');
        const _wpPanel = root.querySelector("#wpupdates-panel");
        if (_fmSwitcher && _wpLink && _wpPanel) _wpLink.dataset.switcher = String([..._fmSwitcher.children].findIndex(li => li.contains(_wpPanel)));
        wireWPUpdatesTab(root, id);
        loadWPUpdatesTab(root, id);
    }

        // resolve the Managers dropdown index to its panel's position, then wire it
    if (isAdmin) {
        const _mgrLink = root.querySelector('a[data-switcher="managers"]');
        const _mgrPanel = root.querySelector("#managers-panel");
        if (_fmSwitcher && _mgrLink && _mgrPanel) _mgrLink.dataset.switcher = String([..._fmSwitcher.children].findIndex(li => li.contains(_mgrPanel)));
        wireManagersTab(root, id);
        loadManagersTab(root, id);
    }
    
    wireHealthBadges(root, id, signal);
    wireStatsTab(root, id, site.SiteType, signal);
    loadStatsTab(root, id, site.SiteType, signal);
    initPillTabs(root, id, tab);
    wireBasicAuthTab(root, id);
    loadBasicAuthTab(root, id);
    loadAllDomainSSL(domains ?? []);
}