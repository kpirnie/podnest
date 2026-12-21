// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from '../api.js';
import { confirm, escapeHtml } from '../helpers.js';
import { toast } from '../toast.js';
import { loadDeepScanSettings, renderDeepScanCard, renderDeepScanSettings, renderDeepScans, wireDeepScanSettings } from './site-deep-malware.js';

// renderSecurityPanel renders the shared IP + UA security panel for either
// global scope (siteId null) or per-site scope (siteId set).
export function renderSecurityPanel(siteId = null, wordpress = false) {
    const ipBase  = siteId ? `/sites/${siteId}/security/ip` : `/security/ip`;
    const uaBase  = siteId ? `/sites/${siteId}/security/ua` : `/security/ua`;
    const geoBase = siteId ? `/sites/${siteId}/security/country` : `/security/country`;
    const asnBase = siteId ? `/sites/${siteId}/security/asn` : `/security/asn`;

    return `
        <div id="security-panel" data-ip-base="${ipBase}" data-ua-base="${uaBase}" data-geo-base="${geoBase}" data-asn-base="${asnBase}" ${siteId ? `data-site-id="${siteId}"` : ''}>

            <!-- tab pills -->
            <ul class="kp-tab-pills" id="kp-sec-pills">
                <li data-tab="ip"><a href="#"><span uk-icon="icon: location; ratio: 0.85"></span> IP Rules</a></li>
                <li data-tab="ua"><a href="#"><span uk-icon="icon: laptop; ratio: 0.85"></span> User-Agent</a></li>
                <li data-tab="country"><a href="#"><span uk-icon="icon: world; ratio: 0.85"></span> Country</a></li>
                <li data-tab="asn"><a href="#"><span uk-icon="icon: server; ratio: 0.85"></span> ASN</a></li>
                ${siteId ? `
                <li data-tab="malware"><a href="#"><span uk-icon="icon: bolt; ratio: 0.85"></span> Malware</a></li>
                ` : ''}
                ${!siteId ? `
                <li data-tab="proxies"><a href="#"><span uk-icon="icon: link; ratio: 0.85"></span> Trusted Proxies</a></li>
                <li data-tab="bypass"><a href="#"><span uk-icon="icon: unlock; ratio: 0.85"></span> Bypass</a></li>
                ` : ''}
            </ul>

            <!-- switcher panels -->
            <ul class="uk-switcher uk-margin-large-bottom" id="kp-sec-switcher">

                <!-- ip rules -->
                <li>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        <span uk-icon="icon: warning; ratio: 0.75"></span>
                        The Spamhaus DROP lists are enforced alongside these rules on every
                        request. Whitelist an IP here to allow it through regardless.
                        <a href="https://www.spamhaus.org/blocklists/do-not-route-or-peer/" target="_blank" rel="noopener">
                            About Spamhaus DROP
                        </a>
                    </p>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">IP Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api${ipBase}/export" download="${siteId ? `site-${siteId}-ip-rules.csv` : `podnest-global-ip-rules.csv`}" uk-tooltip="Export IP rules as CSV">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import IP rules from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-ip-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-ip-save" uk-tooltip="Save the IP Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One IP address or CIDR block per line (e.g. <span class="kp-mono">1.2.3.4</span>
                            or <span class="kp-mono">10.0.0.0/8</span>).
                            A whitelisted IP is allowed outright, ahead of both the global and
                            per-site blacklists. Whitelist is disabled when empty.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ip-whitelist" rows="6"
                                    placeholder="# allow only these IPs&#10;1.2.3.4&#10;10.0.0.0/8"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ip-blacklist" rows="6"
                                    placeholder="# block these IPs&#10;5.6.7.8&#10;192.168.99.0/24"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- user-agent rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">User-Agent Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api${uaBase}/export" download="${siteId ? `site-${siteId}-ua-rules.csv` : `podnest-global-ua-rules.csv`}" uk-tooltip="Export UA rules as CSV">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import UA rules from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-ua-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-ua-save" uk-tooltip="Save the User-Agent Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One substring per line — matched case-insensitively against the full User-Agent header.
                            Blacklist always wins. Whitelist is disabled when empty.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ua-whitelist" rows="6"
                                    placeholder="# allow only these agents&#10;mozilla&#10;googlebot"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ua-blacklist" rows="6"
                                    placeholder="# block these agents&#10;sqlmap&#10;nikto&#10;masscan"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- country rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Country Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-geo-save" uk-tooltip="Save the Country Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One ISO 3166-1 alpha-2 country code per line (e.g. <span class="kp-mono">US</span>
                            or <span class="kp-mono">DE</span>).
                            Blacklist always wins. Whitelist is disabled when empty.
                            Unresolvable IPs (private ranges, unknown) are always allowed.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-geo-whitelist" rows="6"
                                    placeholder="# allow only these countries&#10;US&#10;CA"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-geo-blacklist" rows="6"
                                    placeholder="# block these countries&#10;CN&#10;RU"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- asn rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">ASN Rules</h3>
                            <div class="uk-flex uk-flex-middle" style="gap:8px">
                                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sec-asn-lookup" uk-tooltip="Look up the ASN for an IP or domain">
                                    <span uk-icon="eye"></span>
                                </button>
                                <div style="width:1px;align-self:stretch;background:var(--kp-border)"></div>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-asn-save" uk-tooltip="Save the ASN Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One autonomous system number per line (e.g. <span class="kp-mono">AS15169</span>
                            or <span class="kp-mono">15169</span>).
                            Blacklist always wins. Whitelist is disabled when empty.
                            Unresolvable IPs (private ranges, unknown) are always allowed.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-asn-whitelist" rows="6"
                                    placeholder="# allow only these networks&#10;AS7922&#10;AS20115"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-asn-blacklist" rows="6"
                                    placeholder="# block these networks&#10;AS16509&#10;AS14061"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                ${siteId ? `
                <!-- malware scans -->
                <li>
                    ${wordpress ? `${renderDeepScanSettings()}<div class="uk-grid-small uk-child-width-1-2@m" uk-grid><div>` : ''}
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">${wordpress ? "Standard Scans" : "Malware Scans"}</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-malware-scan" uk-tooltip="Scan this site now" disabled>
                                    <span uk-icon="search"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            The site's html directory is scanned nightly at midnight with ClamAV and Linux Malware Detect.
                            Findings are reported only — quarantine moves a file out of
                            the site and out of SFTP reach. History is kept for <span id="sec-malware-retain">30</span> days.
                        </p>
                        <div id="sec-malware-list">
                            <div uk-spinner="ratio: 0.6"></div>
                        </div>
                    </div>
                    ${wordpress ? `</div>${renderDeepScanCard()}</div>` : ''}
                </li>
                ` : ''}

                ${!siteId ? `
                <!-- trusted proxy ranges -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Trusted Proxy Ranges</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api/settings/trusted-proxies/export" download="podnest-trusted-proxies.csv" uk-tooltip="Export trusted proxies">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import trusted proxies from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-tp-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-tp-save" uk-tooltip="Save Trusted Proxy Ranges">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            Custom IP ranges (one CIDR per line) to trust in addition to the
                            auto-fetched Cloudflare, Fastly, and CloudFront ranges.
                            <code>X-Forwarded-For</code> is only honoured when a request arrives
                            from one of these addresses.
                        </p>
                        <textarea class="uk-textarea kp-textarea kp-mono" id="sec-tp-cidrs" rows="12"
                            placeholder="192.168.1.0/24"></textarea>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            One IPv4 or IPv6 CIDR per line. Auto-fetched provider ranges are
                            managed automatically and do not need to be entered here.
                        </p>
                    </div>
                </li>

                <!-- security bypass -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Security Bypass</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-bypass-save" uk-tooltip="Save Bypass Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            IPs or CIDRs that skip all security checks (IP rules, UA rules, WAF).
                            Use for trusted services that must not be blocked. Supports inline
                            notes with <code>#</code> e.g. <code>1.2.3.4/32 # WP Umbrella</code>
                        </p>
                        <textarea class="uk-textarea kp-textarea kp-mono" id="sec-bypass-cidrs" rows="12"
                            placeholder="1.2.3.4/32 # WP Umbrella&#10;2001:db8::/32 # monitoring"></textarea>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            One IPv4, IPv6, or CIDR per line. Bypassed IPs are still proxied normally — only enforcement is skipped.
                        </p>
                    </div>
                </li>
                ` : ''}

            </ul>
        </div>`;
}


// initSecurityPills wires the security pill nav to its switcher and keeps the
// active pill in the hash so a refresh lands on it. Must be called after
// renderSecurityPanel has been inserted into the DOM.
export function initSecurityPills(root, tab) {
    const panel    = root.querySelector("#security-panel");
    const pills    = root.querySelector("#kp-sec-pills");
    const switcher = root.querySelector("#kp-sec-switcher");
    if (!panel || !pills || !switcher) return;

    const siteId = panel.dataset.siteId;
    const items  = [...pills.querySelectorAll(":scope > li")];

    // show the nth security panel, optionally recording its pill in the hash
    const showTab = (idx, updateHash) => {
        UIkit.switcher(switcher).show(idx);
        items.forEach((li, i) => li.classList.toggle("kp-pill-active", i === idx));
        if (!updateHash) return;
        const seg = items[idx].dataset.tab;
        history.replaceState(null, "", siteId ? `#site-detail/${siteId}/${seg}` : (idx === 0 ? "#security" : `#security/${seg}`));
    };

    items.forEach((li, i) => {
        li.querySelector(":scope > a").addEventListener("click", (e) => {
            e.preventDefault();
            showTab(i, true);
        });
    });

    showTab(Math.max(0, items.findIndex((li) => li.dataset.tab === tab)), false);
}

// loadSecurityPanel fetches the current rules from the API and populates the
// four textareas. Must be called after renderSecurityPanel has been inserted
// into the DOM.
export async function loadSecurityPanel(root) {
    const panel  = root.querySelector("#security-panel");
    if (!panel) return;

    const ipBase  = panel.dataset.ipBase;
    const uaBase  = panel.dataset.uaBase;

    try {
        const geoBase = panel.dataset.geoBase;
        const asnBase = panel.dataset.asnBase;
        const fetches = [api.get(ipBase), api.get(uaBase), api.get(geoBase), api.get(asnBase)];
        if (!panel.dataset.siteId) fetches.push(api.get("/settings/trusted-proxies"), api.get("/security/bypass"));
        const [ip, ua, geo, asn, tp, bp] = await Promise.all(fetches);

        // bail if the user navigated away while the fetch was in flight
        if (!root.querySelector("#sec-ip-whitelist")) return;

        root.querySelector("#sec-ip-whitelist").value = ip.whitelist ?? "";
        root.querySelector("#sec-ip-blacklist").value = ip.blacklist ?? "";
        root.querySelector("#sec-ua-whitelist").value = ua.whitelist ?? "";
        root.querySelector("#sec-ua-blacklist").value = ua.blacklist ?? "";
        root.querySelector("#sec-geo-whitelist").value = geo.whitelist ?? "";
        root.querySelector("#sec-geo-blacklist").value = geo.blacklist ?? "";
        root.querySelector("#sec-asn-whitelist").value = asn.whitelist ?? "";
        root.querySelector("#sec-asn-blacklist").value = asn.blacklist ?? "";

        if (tp) {
            const cidrs = root.querySelector("#sec-tp-cidrs");
            if (cidrs) cidrs.value = tp.trusted_proxies_custom ?? "";
        }

        if (bp) {
            const bypassEl = root.querySelector("#sec-bypass-cidrs");
            if (bypassEl) bypassEl.value = bp.bypass ?? "";
        }

    } catch (e) {
        toast.error("Failed to load security rules: " + e.message);
    }

    if (panel.dataset.siteId && panel.isConnected) {
        await loadDeepScanSettings(panel);
        loadMalwarePanel(panel);
    }
}

// MALWARE_STATUS maps a scan status to its badge class and label
const MALWARE_STATUS = {
    1: ["restarting", "Running"],
    2: ["running", "Clean"],
    3: ["error", "Infected"],
    4: ["stopped", "Failed"],
};

// malwarePolls tracks the current request and timer for each mounted security panel
const malwarePolls = new WeakMap();

// renderMalwareScans returns the scan history table, with each scan's findings
// listed beneath it
function renderMalwareScans(data) {
    if (!data.scannable) {
        return `<p class="kp-muted uk-text-small uk-margin-remove">This site has no html directory to scan.</p>`;
    }
    if (!data.scans.length) {
        return `<p class="kp-muted uk-text-small uk-margin-remove">No scans yet.</p>`;
    }

    const rows = data.scans.map((s) => {
        const [cls, label] = MALWARE_STATUS[s.status] || ["stopped", "Unknown"];
        const running = s.status === 1;
        const findings = (s.findings || []).map((f) => `
            <tr>
                <td colspan="4" style="padding-left:24px">
                    <div class="kp-mono" style="font-size:0.8rem">${escapeHtml(f.path)}</div>
                    <div class="kp-muted uk-text-small">${escapeHtml(f.signature)}</div>
                </td>
                <td>
                    ${f.quarantined
                        ? `<span class="kp-muted uk-text-small">Quarantined</span>`
                        : `<button class="uk-button kp-btn-danger kp-btn-sm sec-malware-quarantine" data-id="${f.id}" uk-tooltip="Move this file into quarantine">
                               <span uk-icon="lock"></span>
                           </button>`}
                </td>
            </tr>`).join("");

        return `
            <tr>
                <td>${new Date(s.started).toLocaleString()}</td>
                <td>${s.trigger === "manual" ? "Manual" : "Scheduled"}</td>
                <td>
                    <span class="kp-status kp-status-${cls}">${label}</span>
                    ${s.error ? `<div class="kp-muted uk-text-small">${escapeHtml(s.error)}</div>` : ""}
                </td>
                <td>${running ? "—" : s.files_scanned}</td>
                <td>${running ? "—" : s.infected}</td>
            </tr>${findings}`;
    }).join("");

    return `
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead>
                <tr>
                    <th>Started</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th>Files</th>
                    <th>Hits</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        </div>`;
}

// loadMalwarePanel fetches the site's scan history and re-polls while a scan is
// queued or running
async function loadMalwarePanel(panel) {
    if (!panel.isConnected) return;
    const list = panel.querySelector("#sec-malware-list");
    if (!list) return;
    const siteId = panel.dataset.siteId;
    const deepList = panel.querySelector("#sec-deep-list");
    const previous = malwarePolls.get(panel);
    clearTimeout(previous?.timer);
    const poll = { active: previous?.active || false };
    malwarePolls.set(panel, poll);
    const current = () => panel.isConnected && malwarePolls.get(panel) === poll;

    try {
        const [data, deep] = await Promise.all([
            api.get(`/sites/${siteId}/malware`),
            deepList ? api.get(`/sites/${siteId}/malware/deep`).catch((err) => ({ error: err.message, scans: [] })) : null,
        ]);
        if (!current() || !data) return;

        const deepActive = !!deep?.active || !!deep?.scans.some((scan) => scan.status === 1);
        poll.active = data.scans.some((scan) => scan.status === 1) || deepActive || (!!deep?.error && poll.active);
        const busy = poll.active || panel.dataset.scanSubmitting === "true";
        list.innerHTML = renderMalwareScans(data);
        if (deepActive) {
            for (const button of list.querySelectorAll(".sec-malware-quarantine")) button.disabled = true;
        }
        panel.querySelector("#sec-malware-scan").disabled = !data.scannable || busy;
        panel.querySelector("#sec-malware-retain").textContent = data.retain_days;
        if (deep && deepList) {
            deepList.innerHTML = renderDeepScans(deep, siteId);
            const form = panel.querySelector("#sec-deep-settings");
            panel.querySelector("#sec-deep-scan").disabled = !!deep.error || busy ||
                form.querySelector("fieldset").disabled || form.dataset.dirty === "true";
        }
    } catch (e) {
        if (!current()) return;
        if (!poll.active) list.textContent = e.message;
    } finally {
        if (current() && poll.active) poll.timer = setTimeout(() => loadMalwarePanel(panel), 10000);
    }
}

// wireSecurityPanel attaches save button handlers to the security panel.
// Must be called after renderSecurityPanel has been inserted into the DOM.
export function wireSecurityPanel(root, signal) {
    const panel = root.querySelector("#security-panel");
    if (!panel) return;

    const ipBase  = panel.dataset.ipBase;
    const uaBase  = panel.dataset.uaBase;
    const geoBase = panel.dataset.geoBase;

    // save IP rules
    root.querySelector("#sec-ip-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-ip-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            await api.put(ipBase, {
                whitelist: root.querySelector("#sec-ip-whitelist").value,
                blacklist: root.querySelector("#sec-ip-blacklist").value,
            });
            toast.success("IP rules saved");
        } catch (e) {
            toast.error(e.message);
        } finally {
            btn.disabled  = false;
            btn.innerHTML = orig;
        }
    });

    // save UA rules
    root.querySelector("#sec-ua-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-ua-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            await api.put(uaBase, {
                whitelist: root.querySelector("#sec-ua-whitelist").value,
                blacklist: root.querySelector("#sec-ua-blacklist").value,
            });
            toast.success("UA rules saved");
        } catch (e) {
            toast.error(e.message);
        } finally {
            btn.disabled  = false;
            btn.innerHTML = orig;
        }
    });

    // save country rules
    root.querySelector("#sec-geo-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-geo-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            const body = {
                whitelist: root.querySelector("#sec-geo-whitelist").value,
                blacklist: root.querySelector("#sec-geo-blacklist").value,
            };
            let res = await api.put(geoBase, body);
            if (res?.status === "confirm") {
                await UIkit.modal.confirm(`${res.reason}. Save anyway?`);
                res = await api.put(geoBase, { ...body, confirm: true });
            }
            toast.success("Country rules saved");
        } catch (e) {
            // a cancelled confirm dialog rejects with no error — stay silent
            if (e instanceof Error) toast.error(e.message);
        }  finally {
            btn.disabled  = false;
            btn.innerHTML = orig;
        }
    });

    // save ASN rules
    root.querySelector("#sec-asn-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-asn-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            const asnBase = root.querySelector("#security-panel").dataset.asnBase;
            const body = {
                whitelist: root.querySelector("#sec-asn-whitelist").value,
                blacklist: root.querySelector("#sec-asn-blacklist").value,
            };
            let res = await api.put(asnBase, body);
            if (res?.status === "confirm") {
                await UIkit.modal.confirm(`${res.reason}. Save anyway?`);
                res = await api.put(asnBase, { ...body, confirm: true });
            }
            toast.success("ASN rules saved");
        } catch (e) {
            // a cancelled confirm dialog rejects with no error — stay silent
            if (e instanceof Error) toast.error(e.message);
        } finally {
            btn.disabled  = false;
            btn.innerHTML = orig;
        }
    });

    // ASN lookup modal
    root.querySelector("#sec-asn-lookup")?.addEventListener("click", () => showASNLookupModal(root));

    // both scanners share the site's queue and the same history refresh timer
    const scanButtons = [panel.querySelector("#sec-malware-scan"), panel.querySelector("#sec-deep-scan")];
    scanButtons.forEach((btn, index) => btn?.addEventListener("click", async () => {
        const orig = btn.innerHTML;
        panel.dataset.scanSubmitting = "true";
        for (const button of scanButtons) if (button) button.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            const type = index === 1 ? "/deep" : "";
            await api.post(`/sites/${panel.dataset.siteId}/malware${type}/scan`);
            if (panel.isConnected) {
                const poll = malwarePolls.get(panel);
                if (poll) poll.active = true;
                toast.success(index === 1 ? "Deep scan queued" : "Malware scan queued");
            }
        } catch (e) {
            if (panel.isConnected) toast.error(e.message);
        } finally {
            delete panel.dataset.scanSubmitting;
            btn.innerHTML = orig;
            loadMalwarePanel(panel);
        }
    }));
    wireDeepScanSettings(panel, () => loadMalwarePanel(panel), signal);
    signal?.addEventListener("abort", () => {
        clearTimeout(malwarePolls.get(panel)?.timer);
        malwarePolls.delete(panel);
    }, { once: true });

    // quarantine a finding's file
    root.querySelector("#sec-malware-list")?.addEventListener("click", async (e) => {
        const btn = e.target.closest(".sec-malware-quarantine");
        if (!btn) return;

        const ok = await confirm(
            "Quarantine File",
            "This moves the file out of the site's html directory. If it is legitimately needed, the site may break. Continue?"
        );
        if (!ok) return;

        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            await api.post(`/sites/${panel.dataset.siteId}/malware/findings/${btn.dataset.id}/quarantine`);
            toast.success("File quarantined");
        } catch (err) {
            toast.error(err.message);
        } finally {
            await loadMalwarePanel(panel);
        }
    });

    // save trusted proxy CIDRs
    root.querySelector("#sec-tp-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-tp-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            await api.put("/settings/trusted-proxies", {
                trusted_proxies_custom: root.querySelector("#sec-tp-cidrs").value.trim(),
            });
            toast.success("Trusted proxy ranges saved");
        } catch (e) {
            toast.error(e.message);
        } finally {
            btn.disabled  = false;
            btn.innerHTML = orig;
        }
    });

    // save bypassed IPs
    root.querySelector("#sec-bypass-save")?.addEventListener("click", async () => {
        const btn  = root.querySelector("#sec-bypass-save");
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            await api.put("/security/bypass", { bypass: root.querySelector("#sec-bypass-cidrs").value.trim() });
            toast.success("Bypass rules saved");
        } catch (e) {
            toast.error(e.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    // import trusted proxy CIDRs from CSV
    root.querySelector("#sec-tp-import")?.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        try {
            const res  = await fetch("/api/settings/trusted-proxies/import", { method: "POST", headers: { "X-CSRF-Token": window.KP?.csrf ?? "" }, body: fd });
            const data = res.status === 204 ? null : await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
            await loadSecurityPanel(root);
            toast.success("Trusted proxies imported");
        } catch (err) {
            toast.error(err.message);
        } finally {
            e.target.value = "";
        }
    });

    // IP rules CSV import
    root.querySelector("#sec-ip-import")?.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        try {
            const res  = await fetch("/api" + ipBase + "/import", { method: "POST", headers: { "X-CSRF-Token": window.KP?.csrf ?? "" }, body: fd });
            const data = res.status === 204 ? null : await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
            await loadSecurityPanel(root);
            toast.success("IP rules imported");
        } catch (err) {
            toast.error(err.message);
        } finally {
            e.target.value = "";
        }
    });

    // UA rules CSV import
    root.querySelector("#sec-ua-import")?.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        try {
            const res  = await fetch("/api" + uaBase + "/import", { method: "POST", headers: { "X-CSRF-Token": window.KP?.csrf ?? "" }, body: fd });
            const data = res.status === 204 ? null : await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
            await loadSecurityPanel(root);
            toast.success("UA rules imported");
        } catch (err) {
            toast.error(err.message);
        } finally {
            e.target.value = "";
        }
    });

}

// showASNLookupModal presents the IP/domain → ASN lookup dialog, with a
// one-click action to append the result to the blacklist textarea.
function showASNLookupModal(root) {
    document.getElementById("kp-asn-lookup-modal")?.remove();
    const html = `
        <div id="kp-asn-lookup-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">ASN Lookup</h3>
                <div class="uk-flex uk-margin-top" style="gap:8px">
                    <input class="uk-input kp-input" id="asn-lookup-q" type="text" placeholder="IP address or domain">
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="asn-lookup-go" uk-tooltip="Look it up">
                        <span uk-icon="search"></span>
                    </button>
                </div>
                <div id="asn-lookup-result" class="uk-margin-top"></div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML("beforeend", html);
    const modal = UIkit.modal("#kp-asn-lookup-modal");
    modal.show();

    const siteId = root.querySelector("#security-panel")?.dataset.siteId;
    const lookupPath = siteId ? `/sites/${siteId}/security/asn/lookup` : "/security/asn/lookup";

    const run = async () => {
        const q = document.getElementById("asn-lookup-q").value.trim();
        if (!q) return;
        const out = document.getElementById("asn-lookup-result");
        out.innerHTML = '<div uk-spinner="ratio: 0.5"></div>';
        try {
            const res = await api.get(`${lookupPath}?q=${encodeURIComponent(q)}`);
            if (!res?.asn) {
                out.innerHTML = `<p class="kp-muted uk-text-small">No ASN found for <span class="kp-mono"></span>.</p>`;
                out.querySelector(".kp-mono").textContent = res?.ip || q;
                return;
            }
            out.innerHTML = `
                <p class="uk-text-small">
                    <span class="kp-mono" id="asn-lookup-ip"></span> →
                    <span class="kp-mono">AS${res.asn}</span>
                    <span id="asn-lookup-org"></span>
                    ${res.country ? `<span class="kp-muted">(${res.country})</span>` : ""}
                </p>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="asn-lookup-add">
                    <span uk-icon="ban"></span> Add AS${res.asn} to blacklist
                </button>`;
            // org and ip are set via textContent — registry-sourced strings stay text
            out.querySelector("#asn-lookup-ip").textContent  = res.ip;
            out.querySelector("#asn-lookup-org").textContent = res.org || "";
            out.querySelector("#asn-lookup-add").addEventListener("click", () => {
                const ta   = root.querySelector("#sec-asn-blacklist");
                const line = `AS${res.asn}`;
                if (!ta.value.split("\n").some(l => l.trim().toUpperCase() === line)) {
                    ta.value = ta.value.trim() ? `${ta.value.replace(/\s+$/, "")}\n${line}` : line;
                }
                modal.hide();
                toast.success(`${line} added to blacklist — save to apply`);
            });
        } catch (e) {
            out.innerHTML = "";
            toast.error(e.message);
        }
    };
    document.getElementById("asn-lookup-go").addEventListener("click", run);
    document.getElementById("asn-lookup-q").addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
}