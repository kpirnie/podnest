// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { exportMigration, importMigration } from "../migration.js";
import { api } from "../api.js";
import { confirm, errorState, escapeHtml, isAdmin, runtimeFamilies } from "../helpers.js";
import { toast } from "../toast.js";

// sslIcon returns the appropriate colored icon span for a given ssl status
function sslIcon(status) {
  switch (status) {
    case "valid":
      return `<span class="kp-ssl-valid" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Valid SSL certificate"></span>`;
    case "self-signed":
      return `<span class="kp-ssl-self-signed" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Self-signed certificate"></span>`;
    case "expired":
      return `<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Expired certificate"></span>`;
    case "mismatch":
      return `<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Certificate does not match this domain"></span>`;
    default:
      return `<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="No SSL certificate"></span>`;
  }
}

// loadAdminDomainSSL fetches and injects the ssl icon for the admin domain field
async function loadAdminDomainSSL(domain) {
  const el = document.getElementById("admin-domain-ssl");
  if (!el || !domain) return;
  try {
    const res = await api.get(
      `/ssl-status?domain=${encodeURIComponent(domain)}`,
    );
    el.outerHTML = sslIcon(res.status);
  } catch (e) {
    /* silently ignore — icon stays pending */
  }
}

// SETTINGS_TABS maps each pill index to its hash segment
const SETTINGS_TABS = ["general", "backups", "notifications", "malware", "runtimes"];

const DEEP_SECRET_SETTINGS = {
    anthropic_api_key: "Anthropic API Key",
    openai_api_key: "OpenAI API Key",
    wordfence_api_key: "Wordfence API Key",
    malwarebazaar_api_key: "MalwareBazaar API Key",
};

function renderDeepMalwareSettings(settings) {
    const providers = { none: "Disabled", anthropic: "Anthropic", openai: "OpenAI", both: "Anthropic and OpenAI" };
    const model = (key, label) => `<div>
        <label class="kp-label" for="malware-deep-${key}">${label}</label>
        <input class="uk-input kp-input" id="malware-deep-${key}" name="${key}" value="${escapeHtml(settings[`malware_deep_${key}`] || "")}" maxlength="256" placeholder="Scanner default">
    </div>`;
    const limits = {
        scan_workers: ["Scan Workers", 32],
        ai_max_files: ["Maximum AI Items", 2000],
        ai_max_bytes: ["AI Budget (bytes)", 20971520],
        ai_file_byte_cap: ["AI Bytes per Item", 131072],
    };
    return `
        <div class="kp-card uk-padding uk-margin-top">
            <h3 class="kp-view-title uk-margin-small-bottom">WordPress Deep Scans</h3>
            <form id="malware-deep-form" class="uk-form-stacked">
                <p class="kp-muted uk-text-small uk-margin-small-bottom">
                    Deep scans share the scanner CPU, memory, and history limits above. AI analysis also requires opt-in on each site.
                    It can send flagged code and database excerpts to the selected provider.
                </p>
                <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                    <div>
                        <label class="kp-label" for="malware-deep-provider">AI Provider</label>
                        <select class="uk-select kp-select" id="malware-deep-provider" name="ai_provider">
                            ${Object.entries(providers).map(([value, label]) => `<option value="${value}" ${value === settings.malware_deep_ai_provider ? "selected" : ""}>${label}</option>`).join("")}
                        </select>
                    </div>
                    ${model("anthropic_model", "Anthropic Model")}
                    ${model("openai_model", "OpenAI Model")}
                </div>
                <div class="uk-grid-small uk-child-width-1-2@m uk-margin-small-top" uk-grid>
                    ${Object.entries(DEEP_SECRET_SETTINGS).map(([key, label]) => `<div>
                        <label class="kp-label" for="malware-deep-${key}">${label}</label>
                        <input class="uk-input kp-input kp-mono" id="malware-deep-${key}" type="password" name="${key}"
                            maxlength="4096" autocomplete="new-password" placeholder="${settings[`malware_deep_${key}`] ? "Saved" : "Enter API key"}">
                        <label class="kp-muted uk-text-small"><input class="uk-checkbox" type="checkbox" name="clear_${key}" ${settings[`malware_deep_${key}`] ? "" : "disabled"}> Remove saved key</label>
                    </div>`).join("")}
                </div>
                <div class="uk-grid-small uk-child-width-1-4@m uk-margin-small-top" uk-grid>
                    ${Object.entries(limits).map(([key, [label, max]]) => `<div>
                        <label class="kp-label" for="malware-deep-${key}">${label}</label>
                        <input class="uk-input kp-input" id="malware-deep-${key}" name="${key}" type="number" min="1" max="${max}" required
                            value="${escapeHtml(settings[`malware_deep_${key}`] || "")}">
                    </div>`).join("")}
                </div>
                <div class="uk-flex uk-flex-right uk-margin-top">
                    <button class="uk-button kp-btn-primary" type="submit"><span uk-icon="check"></span> Save Settings</button>
                </div>
            </form>
        </div>`;
}

// settingsIO returns the shared encrypted settings controls
function settingsIO() {
    return `
        <div class="uk-flex" style="gap:8px">
            <button type="button" class="uk-button kp-btn-ghost kp-btn-sm kp-settings-export" uk-tooltip="Export encrypted settings">
                <span uk-icon="download"></span>
            </button>
            <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import encrypted settings">
                <span uk-icon="upload"></span>
                <input type="file" class="kp-settings-import" accept=".pnm" style="display:none">
            </label>
        </div>`;
}

export async function viewSettings(root, params = {}, signal) {
    if (!isAdmin()) { root.innerHTML = errorState("Access denied"); return; }

    // fetch every settings group in parallel
    const [settings, backupSettings, notificationSettings, resourceSettings, malwareSettings, deepMalwareSettings] = await Promise.all([
        api.get("/settings"),
        api.get("/settings/backup"),
        api.get("/settings/notifications"),
        api.get("/settings/resources"),
        api.get("/settings/malware"),
        api.get("/settings/malware/deep"),
    ]);

    if (signal?.aborted) return;

    root.innerHTML = `
    <div class="kp-view-header">
        <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Settings</h1>
    </div>

    <!-- tab pills -->
    <div class="uk-flex uk-flex-between uk-flex-middle uk-flex-wrap uk-margin-bottom" style="gap:8px">
    <ul class="kp-tab-pills uk-margin-remove" id="kp-settings-pills">
        <li data-pill="0"><a href="#"><span uk-icon="icon: cog; ratio: 0.85"></span> General</a></li>
        <li data-pill="1"><a href="#"><span uk-icon="icon: cloud-upload; ratio: 0.85"></span> Backups</a></li>
        <li data-pill="2"><a href="#"><span uk-icon="icon: bell; ratio: 0.85"></span> Notifications</a></li>
        <li data-pill="3"><a href="#"><span uk-icon="icon: bolt; ratio: 0.85"></span> Malware</a></li>
        <li data-pill="4"><a href="#"><span uk-icon="icon: server; ratio: 0.85"></span> Runtimes</a></li>
    </ul>
    ${settingsIO()}
    </div>

    <!-- switcher panels -->
    <ul class="uk-switcher uk-margin-large-bottom" id="kp-settings-switcher">

        <!-- general: panel configuration + host resource watcher -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="settings-form" class="uk-form-stacked">
                    <div class="uk-margin">
                        <label class="kp-label" for="admin-domain">Management UI Domain</label>
                        <div class="uk-flex kp-settings-domain-wrap">
                            <span id="admin-domain-ssl" class="kp-ssl-pending" uk-icon="icon: more; ratio: 0.85"></span>
                            <input
                                class="uk-input kp-input"
                                id="admin-domain"
                                name="admin_domain"
                                type="text"
                                placeholder="panel.example.com"
                                value="${settings.admin_domain ?? ''}">
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            When set, the proxy will route this domain to the management UI and issue
                            a Let's Encrypt certificate automatically. Leave blank to disable.
                        </p>
                    </div>

                    <h3 class="kp-view-title uk-margin-bottom uk-margin-top">Host Resource Watcher</h3>
                    <div class="uk-grid-small uk-child-width-1-2@m" uk-grid>
                        <div>
                            <label class="kp-label" for="resource-ram-reserve">RAM Reserve (GB)</label>
                            <input class="uk-input kp-input" id="resource-ram-reserve" name="resource_ram_reserve_gb" type="number"
                                min="0.5" max="64" step="0.5" placeholder="2"
                                value="${resourceSettings.resource_ram_reserve_gb ?? '2'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Amount of RAM to keep free for the host OS. Throttling fires when aggregate pod usage exceeds total RAM minus this value.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="resource-poll-interval">Poll Interval (seconds)</label>
                            <input class="uk-input kp-input" id="resource-poll-interval" name="resource_poll_interval" type="number"
                                min="5" max="300" step="5" placeholder="30"
                                value="${resourceSettings.resource_poll_interval ?? '30'}">
                        </div>
                        <div>
                            <label class="kp-label" for="resource-throttle-pct">Throttle Aggressiveness (%)</label>
                            <input class="uk-input kp-input" id="resource-throttle-pct" name="resource_throttle_pct" type="number"
                                min="10" max="90" step="5" placeholder="50"
                                value="${resourceSettings.resource_throttle_pct ?? '50'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Percentage to reduce the offending pod's current memory usage by when throttling.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="shutdown-job-timeout">Shutdown Job Drain (minutes)</label>
                            <input class="uk-input kp-input" id="shutdown-job-timeout" name="shutdown_job_timeout" type="number"
                                min="1" max="60" step="1" placeholder="5"
                                value="${resourceSettings.shutdown_job_timeout ?? '5'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                How long to wait for in-flight backups, restores, and imports to finish before the process exits on stop or restart.
                            </p>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label" for="resource-webhook-url">Webhook URL <span class="kp-muted">(optional)</span></label>
                            <input class="uk-input kp-input kp-mono" id="resource-webhook-url" name="resource_webhook_url" type="url"
                                placeholder="${resourceSettings.resource_webhook_url ? 'saved — enter a URL to replace it' : 'https://hooks.example.com/notify'}">
                            <label><input type="checkbox" name="clear_webhook"> Remove saved webhook</label>
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                HTTP POST with JSON payload on threshold breach and resolution. Compatible with Uptime Kuma, PagerDuty, Slack, etc.
                            </p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- backups: schedule/retention + S3 storage -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="backup-form" class="uk-form-stacked">
                    <div class="uk-grid-medium uk-child-width-1-2@m" uk-grid>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">Schedule</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="backup-schedule">Cron Schedule</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="backup-schedule"
                                    name="backup_schedule"
                                    type="text"
                                    placeholder="0 2 * * *"
                                    value="${backupSettings.backup_schedule ?? ''}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Standard 5-field cron expression. Leave blank to disable automatic backups.<br>
                                    Examples: <span class="kp-mono">0 2 * * *</span> (daily at 2am) &nbsp;
                                    <span class="kp-mono">0 */6 * * *</span> (every 6 hours)
                                </p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="backup-retain-days">Retain Backups (days)</label>
                                <input
                                    class="uk-input kp-input"
                                    id="backup-retain-days"
                                    name="backup_retain_days"
                                    type="number"
                                    min="1"
                                    max="365"
                                    placeholder="30"
                                    value="${backupSettings.backup_retain_days ?? '30'}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Snapshots older than this many days will be pruned automatically after each backup run.
                                </p>
                            </div>
                        </div>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">S3 Storage</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-endpoint">Endpoint URL</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-endpoint"
                                    name="s3_endpoint"
                                    type="url"
                                    placeholder="https://s3.amazonaws.com"
                                    value="${backupSettings.s3_endpoint ?? ''}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    AWS S3 or any S3-compatible endpoint (Backblaze B2, MinIO, Wasabi, etc.)
                                </p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-bucket">Bucket</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-bucket"
                                    name="s3_bucket"
                                    type="text"
                                    placeholder="my-podnest-backups"
                                    value="${backupSettings.s3_bucket ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-region">Region</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-region"
                                    name="s3_region"
                                    type="text"
                                    placeholder="us-east-1"
                                    value="${backupSettings.s3_region ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-access-key">Access Key ID</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-access-key"
                                    name="s3_access_key"
                                    type="text"
                                    placeholder="${backupSettings.s3_access_key ? 'saved — enter a new ID to change' : 'AKIAIOSFODNN7EXAMPLE'}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-secret-key">Secret Access Key</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-secret-key"
                                    name="s3_secret_key"
                                    type="password"
                                    placeholder="${backupSettings.s3_secret_key ? 'saved — enter new value to change' : 'enter secret key'}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Leave blank to keep the existing key.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- notifications: smtp + aws sns -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-flex-middle uk-margin-bottom">
                </div>
                <form id="notifications-form" class="uk-form-stacked">
                    <div class="uk-grid-medium uk-child-width-1-2@m" uk-grid>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">Email (SMTP)</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-host">SMTP Host</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-host" name="smtp_host" type="text"
                                    placeholder="smtp.example.com" value="${notificationSettings.smtp_host ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-port">Port</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-port" name="smtp_port" type="text"
                                    placeholder="587" value="${notificationSettings.smtp_port ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-username">Username</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-username" name="smtp_username" type="text"
                                    placeholder="user@example.com" value="${notificationSettings.smtp_username ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-password">Password</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-password" name="smtp_password" type="password"
                                    placeholder="${notificationSettings.smtp_password ? 'saved — enter new value to change' : 'enter password'}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">Leave blank to keep the existing password.</p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-from">From Address</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-from" name="smtp_from" type="email"
                                    placeholder="podnest@example.com" value="${notificationSettings.smtp_from ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label">
                                    <input class="uk-checkbox" type="checkbox" id="smtp-tls" name="smtp_tls"
                                        ${notificationSettings.smtp_tls === 'true' || notificationSettings.smtp_tls === '1' ? 'checked' : ''}>
                                    &nbsp;Use implicit TLS (port 465)
                                </label>
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Unchecked uses STARTTLS (port 587). Check only for port 465 / SSL-only servers.
                                </p>
                            </div>
                        </div>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">SMS (AWS SNS)</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-access-key">Access Key ID</label>
                                <input class="uk-input kp-input kp-mono" id="aws-access-key" name="aws_access_key" type="text"
                                    placeholder="${notificationSettings.aws_access_key ? 'saved — enter a new ID to change' : 'AKIAIOSFODNN7EXAMPLE'}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-secret-key">Secret Access Key</label>
                                <input class="uk-input kp-input kp-mono" id="aws-secret-key" name="aws_secret_key" type="password"
                                    placeholder="${notificationSettings.aws_secret_key ? 'saved — enter new value to change' : 'enter secret key'}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">Leave blank to keep the existing key.</p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-region">AWS Region</label>
                                <input class="uk-input kp-input kp-mono" id="aws-region" name="aws_region" type="text"
                                    placeholder="us-east-1" value="${notificationSettings.aws_region ?? ''}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-sns-sender-id">Sender ID <span class="kp-muted">(optional)</span></label>
                                <input class="uk-input kp-input kp-mono" id="aws-sns-sender-id" name="aws_sns_sender_id" type="text"
                                    placeholder="PodNest" value="${notificationSettings.aws_sns_sender_id ?? ''}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Alphanumeric sender name shown on the recipient's phone. Supported in select AWS regions only.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- malware: scan history retention + scanner resource caps -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="malware-form" class="uk-form-stacked">
                    <p class="kp-muted uk-text-small uk-margin-bottom">
                        Every site's html directory is scanned nightly at midnight with ClamAV and Linux Malware Detect.
                        Scans run one site at a time in a throwaway container.
                    </p>
                    <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                        <div>
                            <label class="kp-label" for="malware-retain-days">Retain History (days)</label>
                            <input class="uk-input kp-input" id="malware-retain-days" name="malware_retain_days" type="number"
                                min="1" max="3650" step="1" placeholder="30"
                                value="${malwareSettings.malware_retain_days || '30'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Scan results older than this are pruned after each nightly run.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="malware-memory-mb">Scanner Memory (MB)</label>
                            <input class="uk-input kp-input" id="malware-memory-mb" name="malware_memory_mb" type="number"
                                min="512" max="65536" step="1" placeholder="2048"
                                value="${malwareSettings.malware_memory_mb || '2048'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                ClamAV's signature set alone needs over 1 GB; too low and scans fail out of memory.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="malware-cpus">Scanner CPUs</label>
                            <input class="uk-input kp-input" id="malware-cpus" name="malware_cpus" type="number"
                                min="0.1" max="64" step="0.1" placeholder="1"
                                value="${malwareSettings.malware_cpus || '1'}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                CPU cores the scanner may use. Fractions are allowed (e.g. 0.5).
                            </p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
            ${renderDeepMalwareSettings(deepMalwareSettings)}
        </li>
        <li id="settings-runtimes"></li>
    </ul>
    `;

    // -- tab pills — the active tab is kept in the hash so a refresh lands on it
    const pills = root.querySelector("#kp-settings-pills");
    const switcher = root.querySelector("#kp-settings-switcher");
    const showTab = (idx) => {
        UIkit.switcher(switcher).show(idx);
        pills.querySelectorAll(":scope > li").forEach((li, i) => li.classList.toggle("kp-pill-active", i === idx));
        history.replaceState(null, "", idx === 0 ? "#settings" : `#settings/${SETTINGS_TABS[idx]}`);
    };
    pills.querySelectorAll(":scope > li > a").forEach((a) => {
        a.addEventListener("click", (e) => {
            e.preventDefault();
            showTab(parseInt(a.closest("li").dataset.pill, 10));
        });
    });
    showTab(Math.max(0, SETTINGS_TABS.indexOf(params.tab)));
    loadRuntimeSettings(root.querySelector("#settings-runtimes"), signal);

    // load the ssl status for the current admin domain if one is set
    if (settings.admin_domain) {
        loadAdminDomainSSL(settings.admin_domain);
    }

    root.querySelectorAll(".kp-settings-export").forEach((button) => {
        button.addEventListener("click", async () => {
            try {
                await exportMigration("/api/settings/export", "podnest-settings.pnm");
            } catch (err) {
                toast.error(err.message);
            }
        });
    });

    root.querySelectorAll(".kp-settings-import").forEach((input) => {
        input.addEventListener("change", async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const data = await importMigration("/api/settings/import", file);
                if (!data) return;
                toast.success("Settings imported");
                await viewSettings(root, { tab: location.hash.split("/")[1] }, signal);
            } catch (err) {
                toast.error(err.message);
            } finally {
                e.target.value = "";
            }
        });
    });

    // -- general form: panel configuration + host resource watcher -----------
    document.getElementById("settings-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('[type="submit"]');
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

        const fd = new FormData(e.target);
        const body = {
            admin_domain: fd.get("admin_domain").trim(),
        };
        const resourceBody = {
            resource_ram_reserve_gb: fd.get("resource_ram_reserve_gb").trim(),
            resource_poll_interval: fd.get("resource_poll_interval").trim(),
            resource_throttle_pct: fd.get("resource_throttle_pct").trim(),
            shutdown_job_timeout: fd.get("shutdown_job_timeout").trim(),
        };

        const webhook = fd.get("resource_webhook_url").trim();
        if (fd.has("clear_webhook")) resourceBody.resource_webhook_url = "";
        else if (webhook) resourceBody.resource_webhook_url = webhook;

        try {
            await api.put("/settings", body);
            await api.put("/settings/resources", resourceBody);
            toast.success("Settings saved");
            loadAdminDomainSSL(body.admin_domain);
        } catch (err) {
            toast.error(err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    // -- backups form: schedule/retention + S3 storage -----------------------
    document.getElementById("backup-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('[type="submit"]');
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

        const fd = new FormData(e.target);
        const body = {
            backup_schedule: fd.get("backup_schedule").trim(),
            backup_retain_days: fd.get("backup_retain_days").trim(),
            s3_endpoint: fd.get("s3_endpoint").trim(),
            s3_bucket: fd.get("s3_bucket").trim(),
            s3_region: fd.get("s3_region").trim(),
        };

        // only include the secret key if the user actually typed a new value
        const accessKey = fd.get("s3_access_key").trim();
        if (accessKey) body.s3_access_key = accessKey;
        const secret = fd.get("s3_secret_key").trim();
        if (secret) body.s3_secret_key = secret;

        try {
            await api.put("/settings/backup", body);
            toast.success("Backup settings saved");
        } catch (err) {
            toast.error(err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    // -- notifications form: smtp + aws sns ----------------------------------
    document.getElementById("notifications-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('[type="submit"]');
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

        const fd = new FormData(e.target);
        const body = {
            smtp_host: fd.get("smtp_host").trim(),
            smtp_port: fd.get("smtp_port").trim(),
            smtp_username: fd.get("smtp_username").trim(),
            smtp_from: fd.get("smtp_from").trim(),
            smtp_tls: fd.get("smtp_tls") ? "true" : "false",
            aws_region: fd.get("aws_region").trim(),
            aws_sns_sender_id: fd.get("aws_sns_sender_id").trim(),
        };

        // only include secrets if a new value was entered
        const pass = fd.get("smtp_password").trim();
        if (pass) body.smtp_password = pass;
        const accessKey = fd.get("aws_access_key").trim();
        if (accessKey) body.aws_access_key = accessKey;
        const secret = fd.get("aws_secret_key").trim();
        if (secret) body.aws_secret_key = secret;

        try {
            await api.put("/settings/notifications", body);
            toast.success("Notification settings saved");
        } catch (err) {
            toast.error(err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    const deepForm = root.querySelector("#malware-deep-form");
    deepForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submit = deepForm.querySelector('[type="submit"]');
        const fd = new FormData(deepForm);
        const body = {};
        for (const [key, value] of fd) {
            if (key.startsWith("clear_")) continue;
            const clean = value.trim();
            if (Object.hasOwn(DEEP_SECRET_SETTINGS, key)) {
                if (fd.has(`clear_${key}`)) body[`malware_deep_${key}`] = "";
                else if (clean) body[`malware_deep_${key}`] = clean;
            } else {
                body[`malware_deep_${key}`] = clean;
            }
        }

        const orig = submit.innerHTML;
        submit.disabled = true;
        submit.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';
        try {
            await api.put("/settings/malware/deep", body);
            if (!deepForm.isConnected) return;
            for (const key of Object.keys(DEEP_SECRET_SETTINGS)) {
                if (!Object.hasOwn(body, `malware_deep_${key}`)) continue;
                const hasKey = !!body[`malware_deep_${key}`];
                deepForm.elements[key].value = "";
                deepForm.elements[key].placeholder = hasKey ? "Saved" : "Enter API key";
                deepForm.elements[`clear_${key}`].checked = false;
                deepForm.elements[`clear_${key}`].disabled = !hasKey;
            }
            toast.success("Deep scan settings saved");
        } catch (err) {
            if (deepForm.isConnected) toast.error(err.message);
        } finally {
            submit.disabled = false;
            submit.innerHTML = orig;
        }
    });

    // -- malware form: retention + scanner resource caps ---------------------
    document.getElementById("malware-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('[type="submit"]');
        const orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<div uk-spinner="ratio: 0.6"></div> Saving...';

        const fd = new FormData(e.target);
        const body = {
            malware_retain_days: fd.get("malware_retain_days").trim(),
            malware_memory_mb: fd.get("malware_memory_mb").trim(),
            malware_cpus: fd.get("malware_cpus").trim(),
        };

        try {
            await api.put("/settings/malware", body);
            toast.success("Malware settings saved");
        } catch (err) {
            toast.error(err.message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });
}

async function loadRuntimeSettings(panel, signal) {
    try {
        const runtimes = await api.get("/settings/runtimes");
        if (signal?.aborted || !runtimes) return;
        const grid = document.createElement("div");
        grid.className = "uk-grid-small uk-child-width-1-2@m";
        grid.setAttribute("uk-grid", "");
        for (const [family, label] of Object.entries(runtimeFamilies)) {
            renderRuntimeCard(grid, family, label, runtimes, signal);
        }
        panel.replaceChildren(grid);
    } catch (err) {
        if (!signal?.aborted) panel.innerHTML = errorState(err.message);
    }
}

function renderRuntimeCard(panel, family, label, runtimes, signal) {
    const column = document.createElement("div");
    column.dataset.family = family;
    const card = document.createElement("div");
    card.className = "kp-card uk-padding-small";
    column.append(card);
    const entries = runtimes.filter(runtime => runtime.family === family && runtime.state !== "removed");
    card.innerHTML = `
        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
            <h3 class="kp-view-title uk-margin-remove">${label}</h3>
            <button type="button" class="uk-button kp-btn-ghost kp-btn-sm" data-action="add" uk-tooltip="Add Version">
                <span uk-icon="plus"></span>
            </button>
        </div>
        ${entries.length ? entries.map(runtime => `
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-top">
                <span class="kp-mono">${escapeHtml(runtime.version)}</span>
                <div class="uk-flex uk-flex-middle" style="gap:8px">
                    <label><input type="checkbox" class="uk-checkbox" data-id="${Number(runtime.id)}" ${runtime.state === "deprecated" ? "checked" : ""}> Deprecated</label>
                    <button type="button" class="uk-button kp-btn-danger kp-btn-sm" data-action="remove" data-id="${Number(runtime.id)}" aria-label="Remove ${label} ${escapeHtml(runtime.version)}">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </div>`).join("") : '<p class="kp-muted uk-text-small">No versions configured</p>'}
        <form class="uk-hidden uk-margin-small-top">
            <div class="uk-flex kp-domain-add-wrap">
                <input class="uk-input kp-input kp-input-sm" name="version" type="text" aria-label="${label} version" required>
                <button type="submit" class="uk-button kp-btn-primary kp-btn-sm">Add</button>
                <button type="button" class="uk-button kp-btn-ghost kp-btn-sm" data-action="cancel">Cancel</button>
            </div>
        </form>`;

    const current = panel.querySelector(`[data-family="${family}"]`);
    if (current) current.replaceWith(column);
    else panel.append(column);

    const form = card.querySelector("form");
    const url = `/settings/runtimes/${family}`;
    const mutate = async (request, rollback, success) => {
        const controls = [...card.querySelectorAll("button, input")];
        controls.forEach(control => { control.disabled = true; });
        try {
            await request();
        } catch (err) {
            rollback?.();
            toast.error(err.message);
            controls.forEach(control => { control.disabled = false; });
            return;
        }
        if (success) toast.success(success);
        try {
            const updated = await api.get("/settings/runtimes");
            if (!signal?.aborted && updated) renderRuntimeCard(panel, family, label, updated, signal);
        } catch (err) {
            card.innerHTML = errorState(err.message);
        }
    };

    card.querySelector('[data-action="add"]').addEventListener("click", () => {
        form.classList.remove("uk-hidden");
        form.elements.version.focus();
    });
    card.querySelector('[data-action="cancel"]').addEventListener("click", () => {
        form.reset();
        form.classList.add("uk-hidden");
    });
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const version = form.elements.version.value;
        mutate(() => api.post(url, { version }));
    });
    card.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.addEventListener("change", () => {
            const deprecated = input.checked;
            mutate(
                () => api.put(`${url}/${input.dataset.id}`, { deprecated }),
                () => { input.checked = !deprecated; },
                deprecated ? "Runtime marked deprecated" : "Runtime marked active",
            );
        });
    });
    card.querySelectorAll('[data-action="remove"]').forEach(button => {
        button.addEventListener("click", async () => {
            button.disabled = true;
            const ok = await confirm("Remove Runtime", "Existing sites can keep running. Recreation will require an active runtime.");
            if (ok && !signal?.aborted) await mutate(() => api.delete(`${url}/${button.dataset.id}`));
            else button.disabled = false;
        });
    });
}
