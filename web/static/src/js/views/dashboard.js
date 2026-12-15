// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

"use strict";

import { api } from '../api.js';
import { emptyState, escapeHtml, fmtBytes } from '../helpers.js';
import { showCreateSiteModal } from '../modals/create-site.js';
import { toast } from '../toast.js';
import { openNodeLink } from './nodes.js';
import { loadChartJS, openDrilldown } from './site-stats.js';
import { siteCard } from './sites.js';

// holds the active Chart instance so it can be destroyed before recreating
let _dashChart = null;


// holds the live host-usage WebSocket; closed when the dashboard is re-entered or left
let _hostWS = null;

// tearDownDashboard releases the host stream and traffic chart on navigation.
export function tearDownDashboard() {
    const ws = _hostWS;
    _hostWS = null;
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) ws.close();
    _dashChart?.destroy();
    _dashChart = null;
}

// wireHostStats opens the host-usage stream and drives the four host cards.
function wireHostStats() {
    const pct = (used, total) => total > 0 ? `${(used / total * 100).toFixed(1)}%` : "—";
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/api/stats/host`);
    _hostWS = ws;

    ws.onmessage = (e) => {
        if (_hostWS !== ws) return;
        const cpuEl = document.getElementById("dash-host-cpu");
        if (!cpuEl) { ws.close(); return; }
        let d;
        try { d = JSON.parse(e.data); } catch (_) { return; }

        cpuEl.textContent = `${(d.cpu_percent ?? 0).toFixed(1)}%`;
        document.getElementById("dash-host-mem").textContent = pct(d.mem_used, d.mem_total);
        document.getElementById("dash-host-mem-sub").textContent = `${fmtBytes(d.mem_used ?? 0)} / ${fmtBytes(d.mem_total ?? 0)}`;
        document.getElementById("dash-host-disk").textContent = pct(d.disk_used, d.disk_total);
        document.getElementById("dash-host-disk-sub").textContent = `${fmtBytes(d.disk_used ?? 0)} / ${fmtBytes(d.disk_total ?? 0)}`;
        document.getElementById("dash-host-procs").textContent = (d.procs_running ?? 0).toLocaleString();
        document.getElementById("dash-host-procs-sub").textContent = `of ${(d.procs_total ?? 0).toLocaleString()} threads`;
    };

    ws.onclose = () => { if (_hostWS === ws) _hostWS = null; };
}

// renderDashChart (re)builds the dashboard hits-per-hour chart from a traffic
// payload; scope is forwarded to the drilldown so it matches the chart
async function renderDashChart(traffic, scope) {
    if (_dashChart) {
        _dashChart.destroy();
        _dashChart = null;
    }
    if (!traffic?.hits_per_hour?.length) return;

    const canvas = document.getElementById('dash-traffic-chart');
    await loadChartJS();
    if (!canvas?.isConnected || !window.Chart) return;

    _dashChart = new window.Chart(canvas, {
        type: 'bar',
        data: {
            labels: traffic.hits_per_hour.map((b) => {
                const d = new Date(b.hour);
                return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }),
            datasets: [
                {
                    label: '2xx',
                    data: traffic.hits_per_hour.map((b) => b['2xx']),
                    backgroundColor: 'rgba(39,174,96,0.75)',
                    borderColor:     'rgba(39,174,96,1)',
                    borderWidth: 1,
                    borderRadius: 3,
                },
                {
                    label: '3xx',
                    data: traffic.hits_per_hour.map((b) => b['3xx']),
                    backgroundColor: 'rgba(43,142,255,0.75)',
                    borderColor:     'rgba(43,142,255,1)',
                    borderWidth: 1,
                    borderRadius: 3,
                },
                {
                    label: '4xx',
                    data: traffic.hits_per_hour.map((b) => b['4xx']),
                    backgroundColor: 'rgba(255,171,0,0.75)',
                    borderColor:     'rgba(255,171,0,1)',
                    borderWidth: 1,
                    borderRadius: 3,
                },
                {
                    label: '5xx',
                    data: traffic.hits_per_hour.map((b) => b['5xx']),
                    backgroundColor: 'rgba(235,59,90,0.75)',
                    borderColor:     'rgba(235,59,90,1)',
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
                const label = _dashChart.data.datasets[datasetIndex].label;
                if (label !== '4xx' && label !== '5xx') return;

                // get raw RFC3339 hour straight from the traffic payload
                const rawHour = traffic.hits_per_hour[elements[0].index]?.hour;
                if (!rawHour) return;

                openDrilldown(`/stats/drilldown?scope=${scope}`, rawHour, label, true);
            },
            onHover: (evt, elements) => {
                if (!elements || !elements.length) {
                    evt.native.target.style.cursor = 'default';
                    return;
                }
                const label = _dashChart.data.datasets[elements[0].datasetIndex].label;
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
                    borderColor:     '#1a2a4a',
                    borderWidth: 1,
                    titleColor: '#dde8f5',
                    bodyColor:  '#6b8cae',
                },
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: { color: '#6b8cae', font: { size: 10 }, maxRotation: 45 },
                    grid:  { color: 'rgba(26,42,74,0.6)' },
                },
                y: {
                    stacked: true,
                    ticks: { color: '#6b8cae', font: { size: 10 } },
                    grid:  { color: 'rgba(26,42,74,0.6)' },
                    beginAtZero: true,
                },
            },
        },
    });
}

export async function viewDashboard(root, params, signal) {
    const [sites, traffic, nodes] = await Promise.all([
        api.get("/sites").catch(() => []),
        api.get("/stats/traffic").catch(() => null),
        window.KP?.user?.role === 99 ? api.get("/nodes").catch(() => []) : [],
    ]);
    
    if (signal.aborted) return;

    const running = sites.filter((s) => s.SiteType !== 6 && s.SiteStatus === 1).length;
    const proxies = sites.filter((s) => s.SiteType === 6).length;
    const errored = sites.filter((s) => s.SiteType !== 6 && s.SiteStatus === 4).length;
    const isAdmin = window.KP?.user?.role === 99;
    const paired = nodes.filter((n) => n.status === 2);

    root.innerHTML = `

        <!-- global counts -->
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Dashboard</h1>
        </div>
        <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-medium-bottom" uk-grid>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value">${sites.length}</div>
                            <div class="kp-stat-label">Total Sites</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: world; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-success)">${running}</div>
                            <div class="kp-stat-label">Running</div>
                        </div>
                        <span style="color:var(--kp-success)" uk-icon="icon: check; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-cyan)">${proxies}</div>
                            <div class="kp-stat-label">Proxies</div>
                        </div>
                        <span style="color:var(--kp-cyan)" uk-icon="icon: link; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-danger)">${errored}</div>
                            <div class="kp-stat-label">Errors</div>
                        </div>
                        <span style="color:var(--kp-danger)" uk-icon="icon: warning; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
        </div>

        <!-- live host usage — admin only -->
        ${isAdmin ? `
        <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-medium-bottom" uk-grid>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-cpu">—</div>
                            <div class="kp-stat-label">Host CPU</div>
                            <div class="kp-muted uk-text-small kp-mono">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: bolt; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-mem">—</div>
                            <div class="kp-stat-label">Host Memory</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-mem-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: server; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-disk">—</div>
                            <div class="kp-stat-label">Host Disk</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-disk-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: database; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-procs">—</div>
                            <div class="kp-stat-label">Running Processes</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-procs-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: list; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
        </div>
        ` : ""}
        
        <!-- paired nodes — admin only -->
        ${paired.length ? `
        <div class="uk-flex uk-flex-wrap uk-margin-medium-bottom" id="dash-nodes" style="gap:8px">
            ${paired.map((n) => `
            <button class="uk-button kp-btn-primary kp-btn-sm" data-action="dash-node-open" data-nid="${n.id}" uk-tooltip="Open the Node">
                <span uk-icon="icon: sign-in;"></span> ${escapeHtml(n.name)}
            </button>`).join("")}
        </div>
        ` : ""}

        <!-- global traffic -->
        <div class="kp-view-header uk-margin-top">
            <h2 class="kp-view-title" style="font-size:1.25rem">Traffic
                <span class="kp-muted uk-text-small" style="font-weight:400"> — last 24 hours</span>
            </h2>
            ${isAdmin ? `
            <div id="dash-traffic-scope" class="uk-flex" style="gap:6px">
                ${[["all", "All"], ["sites", "Sites"], ["panel", "Panel"]].map(([v, l]) => `
                <button class="uk-button ${v === "all" ? "kp-btn-primary" : "kp-btn-ghost"} kp-btn-sm"
                    data-action="dash-scope" data-scope="${v}">${l}</button>`).join("")}
            </div>
            ` : ""}
        </div>
        <div class="kp-card uk-padding-small uk-margin-medium-bottom">
            <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-small-bottom" uk-grid>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-2xx" style="font-size:1.6rem;color:var(--kp-success)">
                        ${(traffic?.status_codes?.['2xx'] ?? 0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-success)">2xx Success</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-3xx" style="font-size:1.6rem;color:var(--kp-cyan)">
                        ${(traffic?.status_codes?.['3xx'] ?? 0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-cyan)">3xx Redirect</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-4xx" style="font-size:1.6rem;color:var(--kp-warning)">
                        ${(traffic?.status_codes?.['4xx'] ?? 0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-warning)">4xx Client Err</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-5xx" style="font-size:1.6rem;color:var(--kp-danger)">
                        ${(traffic?.status_codes?.['5xx'] ?? 0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-danger)">5xx Server Err</div>
                </div></div>
            </div>
            <div class="uk-margin-small-bottom" style="color:var(--kp-text-dim);font-size:0.85rem">
                Total Bandwidth:
                <span id="dash-traffic-bw" style="color:var(--kp-cyan);font-family:'JetBrains Mono',monospace">
                    ${fmtBytes(traffic?.total_bandwidth ?? 0)}
                </span>
            </div>
            <div style="position:relative;height:180px">
                <canvas id="dash-traffic-chart"></canvas>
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

        <!-- global pod aggregate + top sites -->
        <div class="uk-grid-small uk-child-width-1-1 uk-child-width-1-2@m uk-margin-medium-bottom" uk-grid>
            <div>

                <!-- recent sites -->
                <div class="kp-view-header">
                    <h2 class="kp-view-title" style="font-size:1.25rem">Recent Sites</h2>
                </div>
                <div class="">
                    ${sites.length === 0 ? 
                        emptyState("world", "No sites yet") : 
                        sites.slice(-3).reverse().map(s => siteCard(s, sites)).join("")
                    }
                </div>

            </div>
            <div>

                <!-- top traffic sites -->
                <div class="kp-view-header">
                    <h2 class="kp-view-title" style="font-size:1.25rem">Top Sites by Traffic</h2>
                </div>
                <div class="kp-table-wrap">
                    <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                        <thead><tr>
                            <th style="color:var(--kp-text-dim);font-size:0.75rem">Host</th>
                            <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                        </tr></thead>
                        <tbody>
                            ${(traffic?.top_sites ?? []).length === 0
                                ? `<tr><td colspan="2" class="kp-muted uk-text-small">No traffic data</td></tr>`
                                : (traffic?.top_sites ?? []).map((s) => `
                                    <tr>
                                        <td class="kp-mono" style="font-size:0.8rem">${escapeHtml(s.name)}</td>
                                        <td style="text-align:right;color:var(--kp-cyan);
                                            font-family:'JetBrains Mono',monospace;font-size:0.8rem">
                                            ${s.count.toLocaleString()}
                                        </td>
                                    </tr>`).join('')
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        `;

    // fire up the host stats
    if (isAdmin) wireHostStats();

    // open a paired node in a new tab
    document.getElementById("dash-nodes")?.addEventListener("click", async (e) => {
        const btn = e.target.closest('[data-action="dash-node-open"]');
        if (!btn) return;
        try {
            const res = await api.post(`/nodes/${btn.dataset.nid}/sso`);
            openNodeLink(res.link);
        } catch (err) { toast.error(err.message); }
    });

    // render hits-per-hour chart once Chart.js is ready
    await renderDashChart(traffic, "all");
    if (signal.aborted) return;

    // scope toggle — re-pulls traffic for the chosen scope and redraws the
    // stat cards and chart; Top Sites is left on its initial site-only data
    let scopeRequest = 0;
    root.querySelector("#dash-traffic-scope")?.addEventListener("click", async (e) => {
        const btn = e.target.closest('[data-action="dash-scope"]');
        if (!btn || btn.classList.contains("kp-btn-primary")) return;

        const scope = btn.dataset.scope;
        const request = ++scopeRequest;
        let data;
        try {
            data = await api.get(`/stats/traffic?scope=${scope}`);
        } catch (err) {
            if (!signal.aborted && request === scopeRequest) toast.error(err.message);
            return;
        }

        if (signal.aborted || request !== scopeRequest || !data) return;
        btn.parentElement.querySelectorAll('[data-action="dash-scope"]').forEach((b) => {
            b.classList.toggle("kp-btn-primary", b === btn);
            b.classList.toggle("kp-btn-ghost", b !== btn);
        });

        for (const k of ["2xx", "3xx", "4xx", "5xx"]) {
            document.getElementById(`dash-traffic-${k}`).textContent = (data?.status_codes?.[k] ?? 0).toLocaleString();
        }
        document.getElementById("dash-traffic-bw").textContent = fmtBytes(data?.total_bandwidth ?? 0);

        await renderDashChart(data, scope);
    });

    document.getElementById("dash-new-site")
        ?.addEventListener("click", () => showCreateSiteModal());
}
