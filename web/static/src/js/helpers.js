// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

// escapeHtml escapes the HTML-significant characters so dynamic text can be
// interpolated into innerHTML without markup/attribute injection
export const escapeHtml = (s) =>
    String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

// fmtBytes formats a raw byte count into a human-readable string
export function fmtBytes(bytes) {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
    return `${(bytes / 1073741824).toFixed(2)} GB`;
}

export const spinner = () =>
    `<div class="kp-spinner"><div uk-spinner="ratio: 1.25"></div></div>`;

export const errorState = (msg) =>
    `<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: warning; ratio: 2.5"></div>
        <div class="kp-empty-text">${escapeHtml(msg)}</div>
    </div>`;

export const emptyState = (icon, text) =>
    `<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: ${icon}; ratio: 2.5"></div>
        <div class="kp-empty-text">${text}</div>
    </div>`;

export const statusBadge = (status) => {
    const map = {
        1: ["running", "Running"],
        2: ["stopped", "Stopped"],
        3: ["restarting", "Restarting"],
        4: ["error", "Error"],
    };
    const [cls, label] = map[status] || ["stopped", "Unknown"];
    return `<span class="kp-status kp-status-${cls}">${label}</span>`;
};

export const siteTypeLabel = (t) =>
    ({ 1: "WordPress", 2: "PHP", 3: "Static", 4: "Node.js", 5: ".NET", 6: "Reverse Proxy", 7: "Python" })[t] || "?";

export const isAdmin = () => window.KP.user.role === window.KP.roles.admin;

export const runtimeFamilies = { php: "PHP", node: "Node.js", dotnet: ".NET", python: "Python" };
export const runtimeFamily = (type) => ({ 1: "php", 2: "php", 4: "node", 5: "dotnet", 7: "python" })[type];

export const versionLabel = (site) => {
    const family = runtimeFamily(site.SiteType);
    if (!family) return site.SiteType === 6 ? "Reverse Proxy" : "";
    const version = site.Runtime?.version;
    return `${runtimeFamilies[family]} ${version ? escapeHtml(version) : "unknown version"}`;
};

export const runtimeNotice = (site) => {
    if (!runtimeFamily(site.SiteType) || site.Runtime?.state === "active") return "";
    const label = versionLabel(site);
    if (site.Runtime?.state === "deprecated") return `${label} is deprecated. Select an active runtime before recreating this site.`;
    if (site.Runtime?.state === "removed") return `${label} has been removed. This site can continue running. Select an active runtime before recreating it.`;
    return `${label}. Select an active runtime before recreating this site.`;
};

export function runtimeOptions(runtimes, family, current) {
    const entries = runtimes.filter(runtime => runtime.family === family);
    const defaultID = { php: 3, node: 2, dotnet: 3, python: 4 }[family];
    const selected = current?.id ?? (entries.find(runtime => runtime.id === defaultID) || entries[0])?.id;
    if (current && !entries.some(runtime => runtime.id === selected)) entries.unshift(current);
    if (!entries.length) return '<option value="">No active versions</option>';
    return entries.map(runtime => {
        const label = runtime.version ? escapeHtml(runtime.version) : `Unknown ID ${Number(runtime.id)}`;
        const state = runtime.state === "active" ? "" : ` (${escapeHtml(runtime.state)})`;
        return `<option value="${Number(runtime.id)}" ${runtime.id === selected ? "selected" : ""}>${runtimeFamilies[family]} ${label}${state}</option>`;
    }).join("");
}

export const cardRow = (label, value, cls = "") =>
    `<div class="kp-list-card-row">
        <span class="kp-list-card-label">${label}</span>
        <span class="kp-list-card-value ${cls}">${value}</span>
    </div>`;

export const normalizeUser = (u) => ({
    id: u.id ?? u.ID,
    uname: u.uname ?? u.UName,
    uhash: u.uhash ?? u.UHash,
    fname: u.fname ?? u.FName,
    lname: u.lname ?? u.LName,
    email: u.email ?? u.Email,
    phone: u.phone ?? u.Phone,
    role: u.role ?? u.Role,
    totp_enabled: u.totp_enabled ?? false,
    notify_email: u.notify_email ?? false,
    notify_sms: u.notify_sms ?? false,
    node_uid: u.node_uid ?? 0,
    blocked: u.blocked ?? false,
    created: u.created ?? u.Created,
});

export function confirm(title, message) {
    return new Promise((resolve) => {
        document.getElementById("kp-confirm-title").textContent = title;
        document.getElementById("kp-confirm-message").textContent = message;
        const modal = UIkit.modal("#kp-confirm-modal");
        const btn = document.getElementById("kp-confirm-ok");
        btn.addEventListener("click", () => { modal.hide(); resolve(true); }, { once: true });
        modal.show();
        document.getElementById("kp-confirm-modal")
            .addEventListener("hidden", () => resolve(false), { once: true });
    });
}

export function showProgressModal(title, message) {
    const html = `
        <div id="kp-progress-modal" uk-modal="bg-close: false; esc-close: false; keyboard: false">
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-text-center" style="max-width:420px">
                <div uk-spinner="ratio: 1.5" style="color:var(--kp-blue)"></div>
                <h3 class="uk-modal-title uk-margin-small-top" id="kp-progress-title">${title}</h3>
                <p class="kp-muted uk-text-small" id="kp-progress-message">${message}</p>
                <p class="kp-muted">
                    This may take several minutes while the task(s) complete, make sure to keep screen open until it has completed.
                </p>
            </div>
        </div>`;
    document.body.insertAdjacentHTML("beforeend", html);
    UIkit.modal("#kp-progress-modal").show();
}

export function hideProgressModal() {
    const el = document.getElementById("kp-progress-modal");
    if (el) { UIkit.modal(el).hide(); setTimeout(() => el.remove(), 300); }
}

// showCloneModal prompts for a clone name and domain and resolves with
// { name, domain }, or null if the user cancelled
export function showCloneModal(sourceName) {
    return new Promise((resolve) => {
        const id = "kp-clone-modal";
        const html = `
            <div id="${id}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:420px">
                    <h3 class="uk-modal-title">Clone Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Enter a name and domain for the clone of <strong>${sourceName}</strong>.
                        Files, database, and configuration will be copied — the clone is served on its own domain.
                    </p>
                    <input id="kp-clone-name" class="uk-input kp-input" type="text"
                        placeholder="clone-name" autocomplete="off">
                    <input id="kp-clone-domain" class="uk-input kp-input uk-margin-small-top" type="text"
                        placeholder="staging.example.com" autocomplete="off">
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-clone-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-clone-ok">
                            <span uk-icon="move"></span> Clone
                        </button>
                    </div>
                </div>
            </div>`;

        document.body.insertAdjacentHTML("beforeend", html);
        const modal = UIkit.modal(`#${id}`);
        const input = document.getElementById("kp-clone-name");
        const domainInput = document.getElementById("kp-clone-domain");
        const okBtn = document.getElementById("kp-clone-ok");
        const cancel = document.getElementById("kp-clone-cancel");

        const cleanup = (val) => {
            modal.hide();
            setTimeout(() => document.getElementById(id)?.remove(), 300);
            resolve(val);
        };

        // both fields are required — keep the modal open on whichever is empty
        okBtn.addEventListener("click", () => {
            const name = input.value.trim();
            const domain = domainInput.value.trim();
            if (!name) { input.focus(); return; }
            if (!domain) { domainInput.focus(); return; }
            cleanup({ name, domain });
        });
        cancel.addEventListener("click", () => cleanup(null), { once: true });

        // resolve null on backdrop/esc dismiss
        document.getElementById(id)
            .addEventListener("hidden", () => cleanup(null), { once: true });

        modal.show();
        // focus the input after the modal animates in
        setTimeout(() => input.focus(), 150);

        // allow submitting with Enter from either field
        [input, domainInput].forEach((el) => el.addEventListener("keydown", (e) => {
            if (e.key === "Enter") okBtn.click();
        }));
    });
}

// showRenameModal prompts for a new site name and resolves with the entered
// value, or null if the user cancelled
export function showRenameModal(currentName) {
    return new Promise((resolve) => {
        const id = "kp-rename-modal";
        const html = `
            <div id="${id}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:420px">
                    <h3 class="uk-modal-title">Rename Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Enter a new name for <strong>${currentName}</strong>.  Please have patience, this takes a few minutes.
                    </p>
                    <input id="kp-rename-name" class="uk-input kp-input" type="text"
                        value="${currentName}" autocomplete="off">
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-rename-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-rename-ok">
                            <span uk-icon="pencil"></span> Rename
                        </button>
                    </div>
                </div>
            </div>`;

        document.body.insertAdjacentHTML("beforeend", html);
        const modal = UIkit.modal(`#${id}`);
        const input = document.getElementById("kp-rename-name");
        const okBtn = document.getElementById("kp-rename-ok");
        const cancel = document.getElementById("kp-rename-cancel");

        const cleanup = (val) => {
            modal.hide();
            setTimeout(() => document.getElementById(id)?.remove(), 300);
            resolve(val);
        };

        okBtn.addEventListener("click", () => cleanup(input.value.trim() || null), { once: true });
        cancel.addEventListener("click", () => cleanup(null), { once: true });

        // resolve null on backdrop/esc dismiss
        document.getElementById(id)
            .addEventListener("hidden", () => cleanup(null), { once: true });

        modal.show();
        // focus the input after the modal animates in
        setTimeout(() => input.focus(), 150);

        // allow submitting with Enter
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") okBtn.click();
        });
    });
}

// showSyncModal prompts for a push target among the site's parent and clones,
// and what to push onto it; resolves with { target_id, files, database,
// exclude }, or null if the user cancelled
export function showSyncModal(site, targets, hasDB) {
    return new Promise((resolve) => {
        const id = "kp-sync-modal";
        const options = targets.map((t) =>
            `<option value="${t.ID}">${t.Name} (${t.ParentID === site.ID ? "clone" : "parent"})</option>`
        ).join("");
        const html = `
            <div id="${id}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:460px">
                    <h3 class="uk-modal-title">Push Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        This will overwrite the selected content on the target with data from <strong>${site.Name}</strong>.
                        The target is backed up first, and the push is aborted if that backup fails.
                    </p>
                    <div class="uk-margin-small">
                        <label class="uk-form-label kp-text" for="kp-sync-target">Push To</label>
                        <select id="kp-sync-target" class="uk-select kp-select">${options}</select>
                    </div>
                    <div class="uk-flex uk-margin-small" style="gap:16px">
                        <label><input class="uk-checkbox" type="checkbox" id="kp-sync-files" checked> &nbsp;Files</label>
                        ${hasDB ? `<label><input class="uk-checkbox" type="checkbox" id="kp-sync-db" checked> &nbsp;Database</label>` : ""}
                    </div>
                    <div class="uk-margin-small">
                        <label class="uk-form-label kp-text" for="kp-sync-exclude">Exclude Paths (one per line, relative to the web root)</label>
                        <textarea class="uk-textarea kp-textarea" id="kp-sync-exclude" rows="3" placeholder="wp-content/uploads"></textarea>
                    </div>
                    <p class="kp-muted uk-text-small" style="color:var(--kp-red, #e05c5c)">
                        <span uk-icon="icon: warning; ratio: 0.85"></span>
                        The target will be temporarily unavailable during the push.
                    </p>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-sync-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-sync-ok">
                            <span uk-icon="cloud-upload"></span> Push Site
                        </button>
                    </div>
                </div>
            </div>`;

        document.body.insertAdjacentHTML("beforeend", html);
        const modal = UIkit.modal(`#${id}`);
        const okBtn = document.getElementById("kp-sync-ok");
        const cancel = document.getElementById("kp-sync-cancel");

        const cleanup = (val) => {
            modal.hide();
            setTimeout(() => document.getElementById(id)?.remove(), 300);
            resolve(val);
        };

        okBtn.addEventListener("click", () => {
            const target_id = parseInt(document.getElementById("kp-sync-target").value, 10);
            const files = document.getElementById("kp-sync-files").checked;
            const database = document.getElementById("kp-sync-db")?.checked ?? false;
            const exclude = document.getElementById("kp-sync-exclude").value
                .split("\n").map((p) => p.trim()).filter(Boolean);
            cleanup({ target_id, files, database, exclude });
        }, { once: true });
        cancel.addEventListener("click", () => cleanup(null), { once: true });
        document.getElementById(id)
            .addEventListener("hidden", () => cleanup(null), { once: true });

        modal.show();
    });
}
