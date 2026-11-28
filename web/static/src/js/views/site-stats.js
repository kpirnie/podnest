// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from '../api.js';
import { escapeHtml, fmtBytes } from "../helpers.js";
import { toast } from '../toast.js';

// holds the active Chart instance so it can be destroyed before recreating
let _siteChart = null;

// -- helpers -----------------------------------------------------------------

// fmtPercent formats a float as a percentage string
function fmtPercent(n) {
    return `${n.toFixed(1)}%`;
}

// -- Chart.js loader ---------------------------------------------------------

// _chartReady resolves once Chart.js is available on window.Chart
let _chartReady = null;
export function loadChartJS() {
    if (_chartReady) return _chartReady;
    _chartReady = new Promise((resolve) => {
        if (window.Chart) { resolve(); return; }
        const s = document.createElement('script');
        s.src = '/static/vendor/chartjs/chart.umd.min.js';
        s.onload = resolve;
        s.onerror = resolve;
        document.body.appendChild(s);
    });
    return _chartReady;
}

// -- render ------------------------------------------------------------------

// renderStatsTab returns the static HTML shell for the Stats tab
export function renderStatsTab(siteId, siteType) {
    const isRP = siteType === 6;

    const podSection = isRP ? '' : `
        <!-- pod statistics -->
        <div class="kp-card uk-padding-small uk-margin-bottom">
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <h3 class="kp-view-title">Pod Statistics</h3>
                <span id="stats-pod-indicator" class="kp-status kp-status-stopped" style="font-size:0.7rem">
                    Connecting…
                </span>
            </div>
            <div id="stats-pod-table-wrap">
                <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
            </div>
        </div>

        <!-- disk usage -->
        <div class="kp-card uk-padding-small uk-margin-bottom">
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <h3 class="kp-view-title">Disk Usage</h3>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="stats-disk-refresh"
                    uk-tooltip="Refresh disk usage">
                    <span uk-icon="refresh"></span>
                </button>
            </div>
            <div id="stats-disk-wrap">
                <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
            </div>
        </div>`;

    return `
        <div id="stats-panel" data-site-id="${siteId}" data-site-type="${siteType}">

            <!-- traffic -->
            <div class="kp-card uk-padding-small uk-margin-bottom">
                <h3 class="kp-view-title uk-margin-small-bottom">Site Traffic
                    <span class="kp-muted uk-text-small" style="font-weight:400"> — last 24 hours</span>
                </h3>

                <!-- status code badges -->
                <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-small-bottom" uk-grid>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-2xx" style="font-size:1.6rem">—</div>
                        <div class="kp-stat-label" style="color:var(--kp-success)">2xx Success</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-3xx" style="font-size:1.6rem">—</div>
                        <div class="kp-stat-label" style="color:var(--kp-cyan)">3xx Redirect</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-4xx" style="font-size:1.6rem">—</div>
                        <div class="kp-stat-label" style="color:var(--kp-warning)">4xx Client Err</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-5xx" style="font-size:1.6rem">—</div>
                        <div class="kp-stat-label" style="color:var(--kp-danger)">5xx Server Err</div>
                    </div></div>
                </div>

                <!-- bandwidth -->
                <div class="kp-stats-bandwidth">
                    Total Bandwidth: <span id="stats-bandwidth" class="kp-stats-bandwidth-val">—</span>
                </div>

                <!-- hits per hour chart -->
                <div class="kp-stats-chart-wrap">
                    <canvas id="stats-chart"></canvas>
                </div>
            </div>

            <!-- drilldown modal — populated on 4xx/5xx bar click -->
            <div id="stats-drilldown-modal" uk-modal>
                <div class="uk-modal-dialog uk-modal-body" style="min-width:min(96vw,900px)">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title uk-margin-small-bottom" id="stats-drilldown-title">Request Detail</h3>
                    <div id="stats-drilldown-body">
                        <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
                    </div>
                </div>
            </div>

            <!-- top IPs + UAs -->
            <div class="uk-grid-small uk-child-width-1-1 uk-child-width-1-2@m uk-margin-bottom" uk-grid>
                <div>
                    <div class="kp-table-wrap">
                        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                            <thead><tr>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem">Top IPs</th>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                            </tr></thead>
                            <tbody id="stats-ip-rows">
                                <tr><td colspan="2" class="kp-muted uk-text-small">Loading…</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div>
                    <div class="kp-table-wrap">
                        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                            <thead><tr>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem">Top User-Agents</th>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                            </tr></thead>
                            <tbody id="stats-ua-rows">
                                <tr><td colspan="2" class="kp-muted uk-text-small">Loading…</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            ${podSection}

        </div>`;
}

// -- load --------------------------------------------------------------------

// loadStatsTraffic fetches traffic stats and populates the traffic section
async function loadStatsTraffic(root, siteId, signal) {
    await loadChartJS();
    if (signal.aborted) return;

    let data;
    try {
        data = await api.get(`/sites/${siteId}/stats/traffic`);
    } catch (err) {
        if (signal.aborted) return;
        root.querySelector('#stats-ip-rows').innerHTML =
            `<tr><td colspan="2" class="kp-muted uk-text-small">Failed to load: ${escapeHtml(err.message)}</td></tr>`;
        return;
    }

    if (signal.aborted || !data) return;

    // status code counters
    root.querySelector('#stats-2xx').textContent = (data.status_codes['2xx'] ?? 0).toLocaleString();
    root.querySelector('#stats-3xx').textContent = (data.status_codes['3xx'] ?? 0).toLocaleString();
    root.querySelector('#stats-4xx').textContent = (data.status_codes['4xx'] ?? 0).toLocaleString();
    root.querySelector('#stats-5xx').textContent = (data.status_codes['5xx'] ?? 0).toLocaleString();

    // bandwidth
    root.querySelector('#stats-bandwidth').textContent = fmtBytes(data.total_bandwidth ?? 0);

    // hits per hour chart
    const canvas = root.querySelector('#stats-chart');
    if (canvas && window.Chart) {
        const labels = (data.hits_per_hour ?? []).map((b) => {
            const d = new Date(b.hour);
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        });

        if (_siteChart) {
            _siteChart.destroy();
            _siteChart = null;
        }
        _siteChart = new window.Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: '2xx',
                        data: (data.hits_per_hour ?? []).map((b) => b['2xx']),
                        backgroundColor: 'rgba(39,174,96,0.75)',
                        borderColor: 'rgba(39,174,96,1)',
                        borderWidth: 1,
                        borderRadius: 3,
                    },
                    {
                        label: '3xx',
                        data: (data.hits_per_hour ?? []).map((b) => b['3xx']),
                        backgroundColor: 'rgba(43,142,255,0.75)',
                        borderColor: 'rgba(43,142,255,1)',
                        borderWidth: 1,
                        borderRadius: 3,
                    },
                    {
                        label: '4xx',
                        data: (data.hits_per_hour ?? []).map((b) => b['4xx']),
                        backgroundColor: 'rgba(255,171,0,0.75)',
                        borderColor: 'rgba(255,171,0,1)',
                        borderWidth: 1,
                        borderRadius: 3,
                    },
                    {
                        label: '5xx',
                        data: (data.hits_per_hour ?? []).map((b) => b['5xx']),
                        backgroundColor: 'rgba(235,59,90,0.75)',
                        borderColor: 'rgba(235,59,90,1)',
                        borderWidth: 1,
                        borderRadius: 3,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                onClick: (evt, elements) => {
                    if (!elements || !elements.length) return;

                    // only handle 4xx and 5xx dataset clicks
                    const datasetIndex = elements[0].datasetIndex;
                    const label = _siteChart.data.datasets[datasetIndex].label;
                    if (label !== '4xx' && label !== '5xx') return;

                    // get raw RFC3339 hour from stored hits_per_hour
                    const barIndex = elements[0].index;
                    const panel = root.querySelector('#stats-panel');
                    if (!panel || !panel._hitsPerHour) return;
                    const rawHour = panel._hitsPerHour[barIndex]?.hour;
                    if (!rawHour) return;

                    openDrilldown(`/sites/${siteId}/stats/drilldown`, rawHour, label);
                },
                onHover: (evt, elements) => {
                    if (!elements || !elements.length) {
                        evt.native.target.style.cursor = 'default';
                        return;
                    }
                    const label = _siteChart.data.datasets[elements[0].datasetIndex].label;
                    evt.native.target.style.cursor = (label === '4xx' || label === '5xx') ? 'pointer' : 'default';
                },
                plugins: {
                    legend: {
                        display: true,
                        labels: { color: '#6b8cae', font: { size: 11 } },
                        onHover: (event) => {
                            event.native.target.style.cursor = 'pointer';
                        },
                        onLeave: (event) => {
                            event.native.target.style.cursor = 'default';
                        },
                    },
                    tooltip: {
                        mode: 'index',
                        backgroundColor: '#0c1530',
                        borderColor: '#1a2a4a',
                        borderWidth: 1,
                        titleColor: '#dde8f5',
                        bodyColor: '#6b8cae',
                    },
                },
                scales: {
                    x: {
                        stacked: true,
                        ticks: { color: '#6b8cae', font: { size: 10 }, maxRotation: 45 },
                        grid: { color: 'rgba(26,42,74,0.6)' },
                    },
                    y: {
                        stacked: true,
                        ticks: { color: '#6b8cae', font: { size: 10 } },
                        grid: { color: 'rgba(26,42,74,0.6)' },
                        beginAtZero: true,
                    },
                },
            },
        });

        // store raw hour data on the panel for drilldown click handler
        const panel = root.querySelector('#stats-panel');
        if (panel) panel._hitsPerHour = data.hits_per_hour ?? [];
    }

    // top IPs
    const ipRows = root.querySelector('#stats-ip-rows');
    if (ipRows) {
        ipRows.innerHTML = (data.top_ips ?? []).length === 0
            ? `<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>`
            : (data.top_ips ?? []).map((e) => `
                <tr>
                    <td class="kp-stats-table-cell-mono">${escapeHtml(e.name)}</td>
                    <td class="kp-stats-table-cell-count">${e.count.toLocaleString()}</td>
                </tr>`).join('');
    }

    // top UAs
    const uaRows = root.querySelector('#stats-ua-rows');
    if (uaRows) {
        uaRows.innerHTML = (data.top_uas ?? []).length === 0
            ? `<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>`
            : (data.top_uas ?? []).map((e) => `
                <tr>
                    <td class="kp-stats-ua-cell" title="${escapeHtml(e.name)}">${escapeHtml(e.name)}</td>
                    <td class="kp-stats-table-cell-count">${e.count.toLocaleString()}</td>
                </tr>`).join('');
    }
}

// loadStatsDisk fetches and renders disk usage for html/ and db/
async function loadStatsDisk(root, siteId) {
    const wrap = root.querySelector('#stats-disk-wrap');
    if (!wrap) return;

    wrap.innerHTML = `<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>`;

    try {
        const data = await api.get(`/sites/${siteId}/stats/disk`);
        if (!wrap.isConnected || !data) return;
        wrap.innerHTML = `
            <div class="uk-grid-small uk-child-width-1-2" uk-grid>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${fmtBytes(data.html_bytes ?? 0)}</div>
                        <div class="kp-stat-label">Site Files</div>
                    </div>
                </div>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${fmtBytes(data.db_bytes ?? 0)}</div>
                        <div class="kp-stat-label">Database</div>
                    </div>
                </div>
            </div>`;
    } catch (err) {
        wrap.innerHTML =
            `<p class="kp-muted uk-text-small">Failed to load disk usage: ${escapeHtml(err.message)}</p>`;
    }
}

// renderPodTable returns the container stats table HTML
function renderPodTable(containers) {
    if (!containers || containers.length === 0) {
        return `<p class="kp-muted uk-text-small uk-margin-remove">No container data.</p>`;
    }

    const rows = containers.map((c) => {
        const memPct = c.mem_limit > 0
            ? ((c.mem_used / c.mem_limit) * 100).toFixed(1)
            : 0;
        const isHot = memPct > 80;
        const role = c.name.split('-').pop();
        return `
            <tr>
                <td class="kp-stats-pod-role kp-stats-pod-role-btn"
                    data-container="${c.name}"
                    title="Restart ${role}"
                    style="cursor:pointer">${role}</td>
                <td class="kp-stats-pod-cpu${c.cpu_percent > 80 ? ' is-hot' : ''}">
                    ${fmtPercent(c.cpu_percent)}
                </td>
                <td class="kp-stats-pod-mem">
                    ${fmtBytes(c.mem_used)}
                    <span class="kp-stats-pod-mem-limit"> / ${fmtBytes(c.mem_limit)}</span>
                </td>
                <td>
                    <div class="kp-stats-mem-wrap">
                        <div class="kp-stats-mem-bar-track">
                            <div class="kp-stats-mem-bar-fill${isHot ? ' is-hot' : ''}"
                                style="width:${memPct}%"></div>
                        </div>
                        <span class="kp-stats-mem-pct">${memPct}%</span>
                    </div>
                </td>
            </tr>`;
    }).join('');

    return `
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Container</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">CPU</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Memory</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Mem %</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

// -- drilldown ---------------------------------------------------------------

// renderDrilldownTable builds the paginated, sortable drilldown table HTML
// sortCol: 'time' | 'method' | 'site' | 'status' | 'ip' — sortDesc: boolean
// showSite: include the Site column (global dashboard drilldown only)
function renderDrilldownTable(entries, page, hasMore, sortCol, sortDesc, showSite) {
    // Sorting applies to the currently loaded page.
    const sorted = [...entries].sort((a, b) => {
        let av, bv;
        switch (sortCol) {
            case 'time': av = a.time; bv = b.time; break;
            case 'method': av = a.method; bv = b.method; break;
            case 'site': av = a.site_name; bv = b.site_name; break;
            case 'ip': av = a.client_ip; bv = b.client_ip; break;
            default: av = a.status; bv = b.status; break;
        }
        if (av < bv) return sortDesc ? 1 : -1;
        if (av > bv) return sortDesc ? -1 : 1;
        return 0;
    });

    const rows = sorted.map((e) => {
        // show full UA — CSS handles wrapping in the cell; all log-derived
        // values are escaped since they are attacker-controlled request data
        const uaShort = escapeHtml(e.ua);
        const statusClass = e.status >= 500 ? 'kp-badge-danger' : 'kp-badge-warning';
        return `
            <tr>
                <td class="kp-stats-table-cell-mono" style="white-space:nowrap">${e.time.slice(11, 19)}</td>
                ${showSite ? `<td class="kp-stats-table-cell-mono" style="font-size:0.8rem">${escapeHtml(e.site_name)}</td>` : ''}
                <td class="kp-stats-table-cell-mono">${escapeHtml(e.method)}</td>
                <td style="word-break:break-all;font-size:0.8rem">${escapeHtml(e.path)}</td>
                <td><span class="kp-badge ${statusClass}">${e.status}</span>${e.reason ? ` <span class="kp-badge kp-badge-danger" style="font-size:0.65rem" uk-tooltip="Blocked by security rule">${escapeHtml(e.reason)}</span>` : ''}</td>
                <td class="kp-stats-table-cell-mono">${escapeHtml(e.client_ip)}</td>
                <td class="kp-dd-ua-cell">${uaShort}</td>
            </tr>`;
    }).join('');

    const pager = (page > 0 || hasMore) ? `
        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-top">
            <span class="kp-muted uk-text-small">Page ${page + 1} · ${entries.length} entries</span>
            <div>
                ${page > 0 ? `<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${page - 1}">‹ Prev</button>` : ''}
                ${hasMore ? `<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${page + 1}">Next ›</button>` : ''}
            </div>
        </div>` : '';

    if (!entries.length) {
        return `<p class="kp-muted uk-text-small">No matching requests found.</p>${pager}`;
    }

    return `
        <div class="kp-table-wrap uk-overflow-auto">
            <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                <thead><tr>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="time">Time ${sortCol === 'time' ? (sortDesc ? '↓' : '↑') : '↕'}</th>
                    ${showSite ? `<th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="site">Site ${sortCol === 'site' ? (sortDesc ? '↓' : '↑') : '↕'}</th>` : ''}
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="method">Method ${sortCol === 'method' ? (sortDesc ? '↓' : '↑') : '↕'}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">Path</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="status">Status ${sortCol === 'status' ? (sortDesc ? '↓' : '↑') : '↕'}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="ip">IP ${sortCol === 'ip' ? (sortDesc ? '↓' : '↑') : '↕'}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">UA</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
        ${pager}`;
}

const drilldownRequests = new WeakMap();

// openDrilldown fetches and displays the drilldown modal for a given hour and
// status class; endpoint is the drilldown API path (per-site or global)
export async function openDrilldown(endpoint, hour, statusClass, showSite = false) {
    const modal = document.getElementById('stats-drilldown-modal');
    const title = document.getElementById('stats-drilldown-title');
    const body = document.getElementById('stats-drilldown-body');
    if (!modal || !body) return;

    title.textContent = `${statusClass} Requests — ${new Date(hour).toLocaleString([], {
        hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric',
    })}`;
    body.innerHTML = `<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>`;
    UIkit.modal(modal).show();

    const request = {};
    drilldownRequests.set(body, request);
    let entries = [];
    let hasMore = false;
    let page = 0;
    let sortCol = 'time';
    let sortDesc = true;

    function redraw() {
        body.innerHTML = renderDrilldownTable(entries, page, hasMore, sortCol, sortDesc, showSite);

        // sort column buttons
        body.querySelectorAll('th[data-dd-col]').forEach((th) => {
            th.addEventListener('click', () => {
                const col = th.dataset.ddCol;
                if (sortCol === col) {
                    sortDesc = !sortDesc;
                } else {
                    sortCol = col;
                    sortDesc = true;
                }
                redraw();
            });
        });

        // pagination buttons
        body.querySelectorAll('[data-dd-page]').forEach((btn) => {
            btn.addEventListener('click', () => {
                loadPage(Number(btn.dataset.ddPage));
            });
        });
    }

    async function loadPage(nextPage) {
        const query = new URLSearchParams({ hour, status: statusClass, page: nextPage });
        const path = `${endpoint}${endpoint.includes('?') ? '&' : '?'}${query}`;
        body.innerHTML = `<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>`;
        try {
            const data = await api.get(path);
            if (!body.isConnected || drilldownRequests.get(body) !== request) return;
            entries = data.entries;
            hasMore = data.has_more;
            page = nextPage;
            redraw();
        } catch (err) {
            if (!body.isConnected || drilldownRequests.get(body) !== request) return;
            redraw();
            body.insertAdjacentHTML('afterbegin',
                `<p class="kp-muted uk-text-small">Failed to load: ${escapeHtml(err.message)}</p>`);
        }
    }

    await loadPage(0);
}

// -- wire --------------------------------------------------------------------

// wireStatsTab attaches all event listeners and starts the WS pod stream
export function wireStatsTab(root, siteId, siteType, signal) {
    const isRP = siteType === 6;
    let podWS = null;

    // start WebSocket pod stream for non-RP sites
    function startPodStream() {
        if (isRP) return;

        const indicator = root.querySelector('#stats-pod-indicator');
        const tableWrap = root.querySelector('#stats-pod-table-wrap');
        if (!tableWrap) return;

        const proto = location.protocol === 'https:' ? 'wss' : 'ws';
        podWS = new WebSocket(`${proto}://${location.host}/api/sites/${siteId}/stats/pod`);

        podWS.onopen = () => {
            if (indicator) {
                indicator.className = 'kp-status kp-status-running';
                indicator.textContent = 'Live';
            }
        };

        podWS.onmessage = (e) => {
            if (signal.aborted) return;
            try {
                const data = JSON.parse(e.data);
                tableWrap.innerHTML = renderPodTable(data.containers ?? []);
                // wire click-to-restart on each container name cell
                tableWrap.querySelectorAll('.kp-stats-pod-role-btn').forEach(td => {
                    td.addEventListener('click', async () => {
                        const orig = td.style.color;
                        td.style.color = 'var(--kp-warning)';
                        const role = td.dataset.container.split('-').pop();
                        try {
                            await api.post(`/sites/${siteId}/containers/${role}/restart`);
                            toast.success(`${role} restarted`);
                        } catch (err) {
                            td.style.color = orig;
                            toast.error(err.message);
                        }
                    });
                });
            } catch (_) { /* ignore malformed frames */ }
        };

        podWS.onerror = () => {
            if (indicator) {
                indicator.className = 'kp-status kp-status-error';
                indicator.textContent = 'Error';
            }
        };

        podWS.onclose = () => {
            if (indicator && indicator.textContent === 'Live') {
                indicator.className = 'kp-status kp-status-stopped';
                indicator.textContent = 'Disconnected';
            }
        };
    }

    function stopPodStream() {
        if (podWS && podWS.readyState < WebSocket.CLOSING) {
            podWS.close();
        }
        podWS = null;
    }

    // disk refresh button
    root.querySelector('#stats-disk-refresh')?.addEventListener('click', () => {
        loadStatsDisk(root, siteId);
    });

    startPodStream();

    signal.addEventListener('abort', () => {
        stopPodStream();
        _siteChart?.destroy();
        _siteChart = null;
    }, { once: true });
}

// loadStatsTab fetches all initial data for the stats tab
export async function loadStatsTab(root, siteId, siteType, signal) {
    const isRP = siteType === 6;

    await loadStatsTraffic(root, siteId, signal);

    if (!signal.aborted && !isRP) {
        await loadStatsDisk(root, siteId);
    }
}
