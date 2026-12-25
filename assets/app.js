// assets/app.js — Local LLM Benchmarks Observatory SPA

import {
  destroyAllCharts,
  renderParadoxChart,
  renderAgenticStripChart,
  renderReliabilityChart,
  renderMtpAblationChart,
  renderMuseEvolutionChart,
  renderEffortTaxChart,
  renderLlamaBenchCharts,
  renderArenaCharts
} from "./charts.js";

let DATA = null;

const state = {
  view: "overview",
  paradoxX: "tokens",          // 'tokens' | 'tps'
  agenticHw: "all",            // 'all' | 'RTX 5090' | 'RTX 3090'
  agenticScope: "champions",   // 'champions' | 'clean_low'
  agenticMetric: "wall_min",   // 'wall_min' | 'tg_tps' | 'output_tokens' | 'pp_tps'
  arenaSuite: "horse",         // 'horse' | 'thoroughbench' | 'voxel'
  arenaEffort: "all",
  arenaHw: "all",
  compareList: [],             // up to 2 demo items for side-by-side modal
  archiveSuite: "runs",        // 'runs' | 'horse' | 'thoroughbench' | 'voxel' | 'llama_bench'
  archiveSearch: "",
  archiveHw: "all",
  archiveSort: { col: null, dir: "asc" }
};

// Curated champion configurations (1 clean representative per hardware/runtime/model family, reasoning=low, ANT/GOOGL/NVDA)
const CHAMPION_KEYS = [
  { batch: "X", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo (X)", note: "Fastest overall (1M ctx, 0 retries)" },
  { batch: "Y", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-forge (Y)", note: "glimmer-forge v0.1.1 (1M ctx, 75.4 t/s avg decode)" },
  { batch: "Z", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo Unsloth (Z)", note: "glimmer-turbo-win (2026-12-25) + Unsloth UD-Q4_K_XL (1M ctx)" },
  { batch: "AA", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo INT4 12-25 (AA)", note: "New fastest overall: 3.84m avg (2026-12-25 INT4-Q4_K, 1M ctx)" },
  { batch: "AB", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo INT4 12-25 r2 (AB)", note: "4.08m avg · 4,070 t/s prefill (2026-12-25 r2 INT4-Q4_K)" },
  { batch: "AC", model: "NemoChonk-Nano-95B-A7B Compact", shortLabel: "[3090] NemoChonk-95B · Strata Compact (AC)", note: "95B MoE (6.7B active) on 24GB 3090 + DDR4 (256K ctx, DMTP5)" },
  { batch: "W", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · llama-server b13548 (W)", note: "Zero-defect champion (0 retries, 0 claims)" },
  { batch: "T", model: "Qwen4 Strata Q4_K_S", shortLabel: "[3090] Qwen4 Strata Q4_K_S (T)", note: "Fastest 24GB MoE (Opt A 417c)" },
  { batch: "L", model: "Qwen4 Strata IQ3_S", shortLabel: "[3090] Qwen4 Strata IQ3_S (L)", note: "Peak 249.6 t/s sustained decode" },
  { batch: "H", model: "Qwen4 Q4_K_S", shortLabel: "[5090] Qwen4 Q4_K_S · MTP n=2 (H)", note: "Fastest 5090 clean low run" },
  { batch: "H", model: "Qwen4 Q4_K_XL", shortLabel: "[5090] Qwen4 Q4_K_XL · MTP n=2 (H)", note: "Best 5090 balance (0 claims)" },
  { batch: "D", model: "Qwen4 Q4_K_XL", shortLabel: "[5090] Qwen4 Q4_K_XL · Baseline (D)", note: "Pre-MTP 5090 reference" },
  { batch: "D", model: "Qwen3.8 Q6_K", shortLabel: "[5090] Qwen3.8-27B Dense Q6_K (D)", note: "Dense 27B reference" }
];

const mean = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
const sum = arr => arr.reduce((a, b) => a + b, 0);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function hwPill(hw) {
  return hw === "RTX 5090"
    ? `<span class="pill pill-5090">5090</span>`
    : `<span class="pill pill-3090">3090</span>`;
}

function runtimePill(rt) {
  const low = (rt || "").toLowerCase();
  if (low.includes("unsloth")) return `<span class="pill" style="background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#fef08a">${esc(rt)}</span>`;
  if (low.includes("glimmer-turbo")) return `<span class="pill pill-turbo">${esc(rt)}</span>`;
  if (low.includes("glimmer-forge")) return `<span class="pill" style="background:rgba(244,114,182,0.18);border:1px solid #f472b6;color:#fbcfe8">${esc(rt)}</span>`;
  if (low.includes("nemochonk")) return `<span class="pill" style="background:rgba(251,146,60,0.18);border:1px solid #fb923c;color:#fed7aa">${esc(rt)}</span>`;
  if (low.includes("strata")) return `<span class="pill pill-3090">${esc(rt)}</span>`;
  if (low.includes("hermes") || low.includes("b13548") || low.includes("b13494")) return `<span class="pill pill-muse">${esc(rt)}</span>`;
  return `<span class="pill pill-muted">${esc(rt)}</span>`;
}

function aggregateGroup(runs, shortLabel, note = "") {
  const r0 = runs[0];
  const validWall = runs.map(r => r.wall_min).filter(v => v != null);
  const validTg = runs.map(r => r.tg_tps).filter(v => v != null);
  const validPp = runs.map(r => r.pp_tps).filter(v => v != null);
  const validOut = runs.map(r => r.output_tokens).filter(v => v != null);
  return {
    batch: r0.batch,
    model: r0.model,
    family: r0.family,
    quant: r0.quant,
    hw: r0.hw,
    runtime: r0.runtime,
    reasoning: r0.reasoning,
    context: r0.context,
    shortLabel,
    note,
    n: runs.length,
    runs,
    avgWall: mean(validWall),
    avgTg: mean(validTg),
    avgPp: mean(validPp),
    avgOut: mean(validOut),
    totalRetries: sum(runs.map(r => r.format_retries || 0)),
    totalClaims: sum(runs.map(r => r.claims_flagged || 0)),
    failures: runs.filter(r => r.outcome_class === "failed").length,
    ratingsIssued: runs.filter(r => r.outcome_class === "rating_issued").length,
    harnessReviews: runs.filter(r => r.outcome_class === "harness_no_portfolio").length
  };
}

function getChampionGroups() {
  return CHAMPION_KEYS.map(ck => {
    const sub = DATA.runs.filter(r => r.batch === ck.batch && r.model === ck.model);
    return sub.length ? aggregateGroup(sub, ck.shortLabel, ck.note) : null;
  }).filter(Boolean);
}

function getCleanLowGroups() {
  // All clean reasoning=low groups on ANT/GOOGL/NVDA
  const cleanBatches = new Set(["D", "F", "G", "H", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "AA", "AB", "AC"]);
  const map = new Map();
  for (const r of DATA.runs) {
    if (!cleanBatches.has(r.batch) || r.reasoning !== "low") continue;
    const key = `${r.batch}__${r.model}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  const out = [];
  for (const [, rows] of map) {
    const r0 = rows[0];
    const tag = r0.hw === "RTX 5090" ? "[5090]" : "[3090]";
    out.push(aggregateGroup(rows, `${tag} ${r0.model} (Batch ${r0.batch})`));
  }
  return out.sort((a, b) => a.avgWall - b.avgWall);
}

// ---------- VIEW 1: OVERVIEW ----------
function renderOverview() {
  const champions = getChampionGroups();
  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="page-hero">
      <h1>RTX 5090 &amp; RTX 3090 Local LLM Benchmarks</h1>
      <p>
        A controlled empirical study of <strong>${DATA.meta.counts.total} verified runs</strong> across agentic financial pipelines
        (TradingAgents-Lab), multi-effort 3D WebGL code generation (Horse Frontier, ThoroughBench, Voxel Castle), and raw
        context-depth scaling (<code>llama-bench</code> 32K → 96K).
      </p>
    </section>

    <div class="kpi-grid">
      <div class="kpi-card" style="--accent-bar: var(--c-turbo)">
        <div class="kpi-label">Fastest Agentic Pipeline</div>
        <div class="kpi-value">3.99 min</div>
        <div class="kpi-sub">Muse-Glimmer-1.5-30B · glimmer-turbo b68</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill pill-turbo">1M ctx · 0 retries</span></div>
      </div>

      <div class="kpi-card" style="--accent-bar: var(--c-muse)">
        <div class="kpi-label">Zero-Defect Agentic Winner</div>
        <div class="kpi-value">0 / 0</div>
        <div class="kpi-sub">0 retries · 0 unsupported claims (6 runs, V+W)</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill pill-muse">6.70m avg · b13548</span></div>
      </div>

      <div class="kpi-card" style="--accent-bar: var(--c-strata)">
        <div class="kpi-label">Fastest 24GB MoE Pipeline</div>
        <div class="kpi-value">231 t/s</div>
        <div class="kpi-sub">Qwen4 Strata Q4_K_S · 7.58m avg (beats 5090 MTP)</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill pill-3090">Strata · 0 claims</span></div>
      </div>

      <div class="kpi-card" style="--accent-bar: var(--c-5090)">
        <div class="kpi-label">Peak 3D Code-Gen Speedup</div>
        <div class="kpi-value">343.9 t/s</div>
        <div class="kpi-sub">+110.5% over stock llama-server on RTX 3090</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill pill-turbo">glimmer-turbo v0.6.0</span></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">The Tok/s Paradox: Efficiency Frontier (Clean <code>low</code> Reasoning, ANT / GOOGL / NVDA)</div>
          <div class="panel-sub">Bubble size = total defects (retries + claims + failures). Lower-left is best for tokens; notice how Muse finishes 2× faster than 5090 Qwen4 despite 5× lower raw tok/s.</div>
        </div>
        <div class="filter-group">
          <span class="filter-label">X-Axis</span>
          <button class="seg-btn ${state.paradoxX === "tokens" ? "active" : ""}" data-paradox-x="tokens">Output Tokens (K)</button>
          <button class="seg-btn ${state.paradoxX === "tps" ? "active" : ""}" data-paradox-x="tps">Decode Speed (tok/s)</button>
        </div>
      </div>
      <div class="chart-wrap tall"><canvas id="paradoxChart"></canvas></div>
    </div>

    <div class="findings-grid">
      <div class="finding-card">
        <div class="finding-num">Finding 01 · Token Efficiency Dominates Latency</div>
        <h3>Raw tok/s misleads in multi-turn agentic workloads</h3>
        <p>
          In TradingAgents-Lab, <code>Qwen4 Q4_K_XL</code> on an RTX 5090 decodes at <strong>211.6 t/s</strong> yet takes <strong>8.51 min</strong> because it emits <strong>95.6K tokens</strong> per run.
          <code>Muse-Glimmer-1.5-30B</code> on an RTX 3090 decodes at <strong>41.5 t/s</strong> yet finishes in <strong>3.99 min</strong> by solving the same task in <strong>21.1K tokens</strong> with <strong>0 format retries</strong>.
        </p>
        <a class="finding-link" href="#agentic">Explore Agentic Pipeline Showdown →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 02 · Runtime Engineering Beats Raw Hardware</div>
        <h3>An optimized RTX 3090 outruns stock RTX 5090 builds</h3>
        <p>
          Both <code>glimmer-turbo</code> (up to <strong>+110.5%</strong> decode speedup on Voxel Castle, <strong>3.99m</strong> on TradingAgents) and <code>Strata Q4_K_S</code> (<strong>230.4 t/s</strong>, <strong>7.58m</strong>)
          demonstrate that custom 24 GB runtimes and prompt discipline (<code>Option A 417c</code>) outweigh raw VRAM bandwidth on consumer GPUs.
        </p>
        <a class="finding-link" href="#scaling">See MTP, Strata &amp; Muse Ablations →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 03 · Speculative Decoding Scales Linearly</div>
        <h3>MTP n=2 delivers +28.6% sustained decode on RTX 5090</h3>
        <p>
          Across 6 controlled Qwen4 quants (<code>Q4_K_S</code> through <code>Q5_K_XL</code>), built-in MTP lifts RTX 5090 decode from
          <strong>162.1 t/s</strong> (Batch D) → <strong>184.5 t/s</strong> (n=1) → <strong>194.5 t/s</strong> (n=2) → <strong>208.5 t/s</strong> (Dec 7 Official n=2),
          trimming average wall time from <strong>10.9m → 8.0m</strong>.
        </p>
        <a class="finding-link" href="#scaling">Inspect Engineering &amp; Scaling Charts →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 04 · Methodological Hygiene Matters</div>
        <h3>Retiring heuristic scores &amp; separating harness artifacts</h3>
        <p>
          Earlier reports mixed a discredited 0–100% keyword/length score (which passed 200/200 random dollar amounts) and lumped harness-induced
          <code>no portfolio supplied</code> holds with model errors. Every chart here uses objective telemetry and shows individual ticker variance (<code>n=3</code>).
        </p>
        <a class="finding-link" href="#archive">Read Methodology &amp; Comparability Matrix →</a>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Curated Champions Matrix (Clean <code>reasoning_effort=low</code>, ANT / GOOGL / NVDA)</div>
          <div class="panel-sub">One verified representative per hardware, runtime, and model family. Click <strong>Agentic Pipeline</strong> to inspect all 166 runs.</div>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>GPU</th>
              <th>Model &amp; Config</th>
              <th>Runtime</th>
              <th class="num">Batch</th>
              <th class="num">Avg Wall</th>
              <th class="num">Decode</th>
              <th class="num">Out Tokens</th>
              <th class="num">Retries</th>
              <th class="num">Claims</th>
              <th>Takeaway</th>
            </tr>
          </thead>
          <tbody>
            ${champions.sort((a, b) => a.avgWall - b.avgWall).map(c => `
              <tr>
                <td>${hwPill(c.hw)}</td>
                <td class="strong">${esc(c.model)}</td>
                <td>${runtimePill(c.runtime)}</td>
                <td class="num"><code>${c.batch}</code></td>
                <td class="num strong">${c.avgWall.toFixed(2)}m</td>
                <td class="num">${c.avgTg.toFixed(1)} t/s</td>
                <td class="num">${Math.round(c.avgOut).toLocaleString()}</td>
                <td class="num">${c.totalRetries === 0 ? `<span class="pill pill-turbo">0</span>` : c.totalRetries}</td>
                <td class="num">${c.totalClaims === 0 ? `<span class="pill pill-turbo">0</span>` : `<span class="pill pill-danger">${c.totalClaims}</span>`}</td>
                <td>${esc(c.note)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderParadoxChart("paradoxChart", champions, state.paradoxX);

  app.querySelectorAll("[data-paradox-x]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.paradoxX = btn.dataset.paradoxX;
      renderOverview();
    });
  });
}

// ---------- VIEW 2: AGENTIC PIPELINE ----------
function renderAgentic() {
  let groups = state.agenticScope === "champions" ? getChampionGroups() : getCleanLowGroups();
  if (state.agenticHw !== "all") {
    groups = groups.filter(g => g.hw === state.agenticHw);
  }

  const sortAsc = state.agenticMetric === "wall_min" || state.agenticMetric === "output_tokens";
  const meanKey = { wall_min: "avgWall", tg_tps: "avgTg", output_tokens: "avgOut", pp_tps: "avgPp" }[state.agenticMetric];
  groups = [...groups].sort((a, b) => sortAsc ? a[meanKey] - b[meanKey] : b[meanKey] - a[meanKey]);

  const chartHeight = Math.max(320, groups.length * 34 + 70);
  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="page-hero">
      <h1>Agentic Pipeline Showdown (TradingAgents-Lab)</h1>
      <p>
        Controlled apples-to-apples comparison on <code>reasoning_effort=low</code> across the same 3 tickers (<code>ANT</code>, <code>GOOGL</code>, <code>NVDA</code>).
        Individual ticker dots are plotted over group means so small-sample variance (<code>n=3</code>) stays transparent.
      </p>
    </section>

    <div class="callout">
      <strong>Analyst Note on Validation Outcomes:</strong> <code>REVIEW: no portfolio supplied</code> occurs on every directional call because the benchmark harness supplies no portfolio — it is <em>not</em> a model error. The Reliability Scorecard below tracks only true model/runtime defects: <strong>format retries</strong>, <strong>unsupported financial claims</strong>, and <strong>hard failures</strong> (context overflow / exit=1).
    </div>

    <div class="toolbar">
      <div class="filter-group">
        <span class="filter-label">Scope</span>
        <button class="seg-btn ${state.agenticScope === "champions" ? "active" : ""}" data-scope="champions">Curated Champions (${CHAMPION_KEYS.length})</button>
        <button class="seg-btn ${state.agenticScope === "clean_low" ? "active" : ""}" data-scope="clean_low">All Clean Low Batches</button>
      </div>
      <div class="filter-group">
        <span class="filter-label">GPU</span>
        <button class="seg-btn ${state.agenticHw === "all" ? "active" : ""}" data-hw="all">All GPUs</button>
        <button class="seg-btn ${state.agenticHw === "RTX 5090" ? "active" : ""}" data-hw="RTX 5090">RTX 5090</button>
        <button class="seg-btn ${state.agenticHw === "RTX 3090" ? "active" : ""}" data-hw="RTX 3090">RTX 3090</button>
      </div>
      <div class="filter-group">
        <span class="filter-label">Metric</span>
        <button class="seg-btn ${state.agenticMetric === "wall_min" ? "active" : ""}" data-metric="wall_min">Wall Time</button>
        <button class="seg-btn ${state.agenticMetric === "tg_tps" ? "active" : ""}" data-metric="tg_tps">Decode t/s</button>
        <button class="seg-btn ${state.agenticMetric === "output_tokens" ? "active" : ""}" data-metric="output_tokens">Out Tokens</button>
        <button class="seg-btn ${state.agenticMetric === "pp_tps" ? "active" : ""}" data-metric="pp_tps">Prefill t/s</button>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">Per-Run Distribution &amp; Group Mean</div>
            <div class="panel-sub">Bars show 3-ticker mean; overlaid dots show exact ANT / GOOGL / NVDA runs.</div>
          </div>
        </div>
        <div class="chart-wrap" style="height:${chartHeight}px"><canvas id="agenticStrip"></canvas></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">Reliability &amp; Grounding Defect Scorecard</div>
            <div class="panel-sub">Sum of format retries, unsupported claims, and crashes across 3 tickers (0 = clean).</div>
          </div>
        </div>
        <div class="chart-wrap" style="height:${chartHeight}px"><canvas id="agenticReliability"></canvas></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Filtered Configuration Breakdown (${groups.length} configs)</div>
          <div class="panel-sub">Sorted by active metric. Full 166-run raw table (including Batches A, B, C, E) lives in Archive &amp; Methods.</div>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>GPU</th>
              <th>Batch</th>
              <th>Model</th>
              <th>Runtime</th>
              <th class="num">Ctx</th>
              <th class="num">Avg Wall</th>
              <th class="num">Decode</th>
              <th class="num">Prefill</th>
              <th class="num">Avg Out Tok</th>
              <th class="num">Retries</th>
              <th class="num">Claims</th>
              <th class="num">Fails</th>
            </tr>
          </thead>
          <tbody>
            ${groups.map(g => `
              <tr>
                <td>${hwPill(g.hw)}</td>
                <td><code>${g.batch}</code></td>
                <td class="strong">${esc(g.model)}</td>
                <td>${runtimePill(g.runtime)}</td>
                <td class="num">${Math.round((g.context || 0) / 1024)}K</td>
                <td class="num strong">${g.avgWall.toFixed(2)}m</td>
                <td class="num">${g.avgTg.toFixed(1)} t/s</td>
                <td class="num">${Math.round(g.avgPp).toLocaleString()}</td>
                <td class="num">${Math.round(g.avgOut).toLocaleString()}</td>
                <td class="num">${g.totalRetries === 0 ? `<span class="pill pill-turbo">0</span>` : g.totalRetries}</td>
                <td class="num">${g.totalClaims === 0 ? `<span class="pill pill-turbo">0</span>` : `<span class="pill pill-danger">${g.totalClaims}</span>`}</td>
                <td class="num">${g.failures > 0 ? `<span class="pill pill-danger">${g.failures}</span>` : "0"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderAgenticStripChart("agenticStrip", groups, state.agenticMetric);
  renderReliabilityChart("agenticReliability", groups);

  app.querySelectorAll("[data-scope]").forEach(b => b.addEventListener("click", () => { state.agenticScope = b.dataset.scope; renderAgentic(); }));
  app.querySelectorAll("[data-hw]").forEach(b => b.addEventListener("click", () => { state.agenticHw = b.dataset.hw; renderAgentic(); }));
  app.querySelectorAll("[data-metric]").forEach(b => b.addEventListener("click", () => { state.agenticMetric = b.dataset.metric; renderAgentic(); }));
}

// ---------- VIEW 3: ENGINEERING & SCALING ----------
function renderScaling() {
  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="page-hero">
      <h1>Inference Engineering &amp; Scaling Ablations</h1>
      <p>
        Four controlled experiments isolating the real levers of local LLM performance: <strong>MTP speculative decoding</strong>,
        <strong>Muse-Glimmer runtime &amp; prompt tuning</strong>, <strong>reasoning effort tax</strong>, and <strong>context-depth scaling</strong> (32K → 96K).
      </p>
    </section>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">1. MTP Speculative Decoding Ablation (RTX 5090)</div>
            <div class="panel-sub">6 identical Qwen4 quants on ANT/GOOGL/NVDA: +13.8% (n=1) → +20.0% (n=2) → +28.6% (Dec 7 Official n=2).</div>
          </div>
          ${hwPill("RTX 5090")}
        </div>
        <div class="chart-wrap"><canvas id="mtpChart"></canvas></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">2. Muse-Glimmer 3090 Optimization Timeline (Batches M → X)</div>
            <div class="panel-sub">From 7.85m (Batch Q) → 6.70m / 0 defects (V/W, b13548) → 3.99m (Batch X, glimmer-turbo 1M ctx). *Batch O DFlash crashed on 1 run.</div>
          </div>
          ${hwPill("RTX 3090")}
        </div>
        <div class="chart-wrap"><canvas id="museEvoChart"></canvas></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">3. Reasoning Effort Tax (OFF vs LOW vs Template HIGH/XHIGH)</div>
            <div class="panel-sub">Turning reasoning off halves wall time (~6.7m vs 10.9m), but Batch E suffered 2 context overflows on Q4_K_S / Q5_K_M.</div>
          </div>
          ${hwPill("RTX 5090")}
        </div>
        <div class="chart-wrap short"><canvas id="effortTaxChart"></canvas></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">Key Quantization &amp; Runtime Takeaways</div>
            <div class="panel-sub">Distilled from Batches A–H (5090) and K–X (3090)</div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Lever</th><th>Measured Impact</th><th>Caveat / Sweet Spot</th></tr>
            </thead>
            <tbody>
              <tr>
                <td class="strong">MTP n=2 (Dec 7)</td>
                <td><code>162.1 → 208.5 t/s</code> (+28.6%), wall <code>10.9m → 8.0m</code></td>
                <td>Batch H Q4_K_M hit 1 context overflow; Q4_K_XL had 0 claims</td>
              </tr>
              <tr>
                <td class="strong">Q4 vs Q5 (MoE)</td>
                <td>Only ~3% decode gap (<code>211.6</code> vs <code>204.6 t/s</code>)</td>
                <td>Avoid Q6_K_XL on 32 GB (spills/slows to <code>99.3 t/s</code>, <code>36.7m</code>)</td>
              </tr>
              <tr>
                <td class="strong">Option A 417c Prompt</td>
                <td>Cut Muse wall time ~15% &amp; eliminated claims on V/W</td>
                <td>Consistent across both <code>b13548</code> and <code>Strata Q4_K_S</code></td>
              </tr>
              <tr>
                <td class="strong">glimmer-turbo (3090)</td>
                <td><strong>3.99m</strong> TradingAgents (1M ctx); <strong>+76–111%</strong> 3D code-gen</td>
                <td>Batch X had 1 unsupported-figure flag (0 retries)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">4. Raw Context-Depth Scaling — <code>llama-bench</code> (RTX 5090, 32K → 96K, 3 reps ± 1σ)</div>
          <div class="panel-sub">MoE models (Qwen3.6 / Qwen4) maintain 129–176 t/s decode even at 96K context; Dense Qwen3.8-27B stays at 49–59 t/s.</div>
        </div>
        ${hwPill("RTX 5090")}
      </div>
      <div class="grid-2" style="margin-bottom:0">
        <div class="chart-wrap short"><canvas id="lbTgChart"></canvas></div>
        <div class="chart-wrap short"><canvas id="lbPpChart"></canvas></div>
      </div>
    </div>
  `;

  renderMtpAblationChart("mtpChart", DATA.runs);
  renderMuseEvolutionChart("museEvoChart", DATA.runs);
  renderEffortTaxChart("effortTaxChart", DATA.runs);
  renderLlamaBenchCharts("lbTgChart", "lbPpChart", DATA.llama_bench);
}

// ---------- VIEW 4: 3D CODE-GEN ARENA ----------
function getArenaItems() {
  if (state.arenaSuite === "thoroughbench") return DATA.thoroughbench_horse.map((x, idx) => ({ ...x, _id: `tb_${idx}`, suite: "thoroughbench" }));
  if (state.arenaSuite === "voxel") return DATA.voxel_castle.map((x, idx) => ({ ...x, _id: `vx_${idx}`, suite: "voxel" }));
  return DATA.horse.map((x, idx) => ({ ...x, _id: `hs_${idx}`, suite: "horse" }));
}

function renderArena3D() {
  const allItems = getArenaItems();
  const filtered = allItems.filter(it => {
    if (state.arenaEffort !== "all" && it.effort !== state.arenaEffort) return false;
    if (state.arenaHw !== "all" && it.hw !== state.arenaHw) return false;
    return true;
  });

  const total3d = DATA.horse.length + DATA.thoroughbench_horse.length + DATA.voxel_castle.length;
  const suiteTitle = {
    horse: `Horse Frontier 3D (${DATA.horse.length} Runs · Models × Effort Levels)`,
    thoroughbench: `ThoroughBench Realistic Horse (${DATA.thoroughbench_horse.length} Runs · Multi-Engine Comparison)`,
    voxel: `Voxel Fantasy Castle 3D (${DATA.voxel_castle.length} Runs · 64K max_tokens · Multi-Engine Comparison)`
  }[state.arenaSuite];

  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="page-hero">
      <h1>3D WebGL Code-Gen Arena</h1>
      <p>
        Unified showcase for all <strong>${total3d} single-shot 3D Three.js/HTML generation runs</strong>. Cards load zero WebGL contexts upfront for instant performance — click any card to launch its live interactive 3D render, or select any 2 cards to compare side-by-side.
      </p>
    </section>

    <div class="toolbar">
      <div class="filter-group">
        <span class="filter-label">Suite</span>
        <button class="seg-btn ${state.arenaSuite === "horse" ? "active" : ""}" data-suite="horse">Horse Frontier (${DATA.horse.length})</button>
        <button class="seg-btn ${state.arenaSuite === "thoroughbench" ? "active" : ""}" data-suite="thoroughbench">ThoroughBench Horse (${DATA.thoroughbench_horse.length})</button>
        <button class="seg-btn ${state.arenaSuite === "voxel" ? "active" : ""}" data-suite="voxel">Voxel Castle (${DATA.voxel_castle.length})</button>
      </div>

      <div class="filter-group">
        <span class="filter-label">Effort</span>
        ${["all", "off", "low", "medium", "high", "xhigh"].map(e =>
          `<button class="seg-btn ${state.arenaEffort === e ? "active" : ""}" data-effort="${e}">${e === "all" ? "All" : e.toUpperCase()}</button>`
        ).join("")}
      </div>

      ${state.arenaSuite === "horse" ? `
      <div class="filter-group">
        <span class="filter-label">GPU</span>
        <button class="seg-btn ${state.arenaHw === "all" ? "active" : ""}" data-hw="all">All</button>
        <button class="seg-btn ${state.arenaHw === "RTX 5090" ? "active" : ""}" data-hw="RTX 5090">5090</button>
        <button class="seg-btn ${state.arenaHw === "RTX 3090" ? "active" : ""}" data-hw="RTX 3090">3090</button>
      </div>` : ""}
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">${state.arenaSuite === "thoroughbench" ? "Token Output by Effort" : "Decode Speed by Effort (tok/s)"}</div>
            <div class="panel-sub">${suiteTitle}</div>
          </div>
        </div>
        <div class="chart-wrap short"><canvas id="arenaSpeedChart"></canvas></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">Wall Time by Effort (seconds — lower is better)</div>
            <div class="panel-sub">${state.arenaSuite === "voxel" ? "glimmer-turbo v0.6.0 achieves +75.8% to +110.5% speedup over stock llama-server." : "Higher reasoning effort scales wall time 3×–5×; Muse reasoning tokens are unsplit in logs."}</div>
          </div>
        </div>
        <div class="chart-wrap short"><canvas id="arenaWallChart"></canvas></div>
      </div>
    </div>

    ${state.compareList.length > 0 ? `
      <div class="compare-bar">
        <div>
          <strong>Side-by-Side Compare (${state.compareList.length}/2):</strong>
          ${state.compareList.map(c => `<span class="pill pill-turbo">${esc(c.label)}</span>`).join(" vs ")}
        </div>
        <div style="display:flex;gap:8px">
          ${state.compareList.length === 2 ? `<button class="btn btn-turbo" id="launchCompareBtn" type="button">Launch Side-by-Side 3D ⛶</button>` : `<span class="panel-sub">Select 1 more card to compare</span>`}
          <button class="ghost-btn" id="clearCompareBtn" type="button">Clear</button>
        </div>
      </div>
    ` : ""}

    <div class="arena-grid">
      ${filtered.map(it => {
        const label = `${it.model} · ${it.effort.toUpperCase()}`;
        const isSel = state.compareList.some(c => c.file === it.file);
        const speedStr = it.tg_tps != null ? `${it.tg_tps.toFixed(1)} t/s` : "—";
        const wallStr = `${it.wall_approx ? "~" : ""}${it.wall_s}s`;
        const speedupBadge = it.speedup_pct > 0 ? `<span class="pill pill-turbo">+${it.speedup_pct}%</span>` : "";
        return `
          <article class="demo-card ${isSel ? "selected" : ""} ${!it.valid_html ? "invalid" : ""}">
            <div class="demo-thumb" ${it.valid_html ? `data-open-file="${esc(it.file)}" data-open-title="${esc(label)}" data-open-sub="${esc(`${it.hw} · ${it.runtime} · ${wallStr} · ${speedStr}`)}"` : ""}>
              ${it.preview_jpg
                ? `<img src="${esc(it.preview_jpg)}" alt="${esc(label)}" loading="lazy" />`
                : `<div class="demo-thumb-placeholder">
                     <div class="demo-thumb-icon">${state.arenaSuite === "voxel" ? "🏰" : "🐎"}</div>
                     <span class="demo-thumb-cta">${it.valid_html ? "Click to Launch Live 3D ↗" : "Timed Out / Empty Output (0 B)"}</span>
                   </div>`
              }
              <div class="demo-thumb-overlay">
                ${hwPill(it.hw)}
                <span class="pill ${it.valid_html ? "pill-muted" : "pill-danger"}">${esc(it.effort.toUpperCase())}</span>
              </div>
            </div>
            <div class="demo-body">
              <div class="demo-title">${esc(it.model)} ${speedupBadge}</div>
              <div class="demo-sub">${esc(it.runtime)}</div>
              <div class="demo-stats">
                <div><div class="demo-stat-k">Wall</div><div class="demo-stat-v">${wallStr}</div></div>
                <div><div class="demo-stat-k">Decode</div><div class="demo-stat-v">${speedStr}</div></div>
                <div><div class="demo-stat-k">Lines / Tok</div><div class="demo-stat-v">${it.lines || 0}L / ${Math.round((it.tokens || 0)/1000)}K</div></div>
              </div>
              <div class="demo-actions">
                ${it.valid_html ? `
                  <button class="btn btn-primary" type="button" data-open-file="${esc(it.file)}" data-open-title="${esc(label)}" data-open-sub="${esc(`${it.hw} · ${it.runtime} · ${wallStr} · ${speedStr}`)}">Launch 3D</button>
                  <button class="ghost-btn" type="button" data-toggle-compare="${esc(it.file)}" data-compare-label="${esc(label)}">${isSel ? "✓ Selected" : "+ Compare"}</button>
                ` : `<span class="pill pill-danger">Invalid / Timed Out</span>`}
              </div>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;

  renderArenaCharts("arenaSpeedChart", "arenaWallChart", state.arenaSuite, allItems);

  app.querySelectorAll("[data-suite]").forEach(b => b.addEventListener("click", () => {
    state.arenaSuite = b.dataset.suite;
    state.arenaEffort = "all";
    state.arenaHw = "all";
    renderArena3D();
  }));
  app.querySelectorAll("[data-effort]").forEach(b => b.addEventListener("click", () => { state.arenaEffort = b.dataset.effort; renderArena3D(); }));
  app.querySelectorAll("[data-hw]").forEach(b => b.addEventListener("click", () => { state.arenaHw = b.dataset.hw; renderArena3D(); }));

  app.querySelectorAll("[data-open-file]").forEach(el => {
    el.addEventListener("click", () => {
      openModalSingle(el.dataset.openFile, el.dataset.openTitle, el.dataset.openSub);
    });
  });

  app.querySelectorAll("[data-toggle-compare]").forEach(btn => {
    btn.addEventListener("click", () => {
      const file = btn.dataset.toggleCompare;
      const label = btn.dataset.compareLabel;
      const idx = state.compareList.findIndex(c => c.file === file);
      if (idx >= 0) state.compareList.splice(idx, 1);
      else {
        if (state.compareList.length >= 2) state.compareList.shift();
        state.compareList.push({ file, label });
      }
      renderArena3D();
    });
  });

  document.getElementById("launchCompareBtn")?.addEventListener("click", () => {
    if (state.compareList.length === 2) openModalCompare(state.compareList[0], state.compareList[1]);
  });
  document.getElementById("clearCompareBtn")?.addEventListener("click", () => {
    state.compareList = [];
    renderArena3D();
  });
}

// ---------- VIEW 5: ARCHIVE & METHODOLOGY ----------
function getArchiveSchema() {
  const schemas = {
    runs: {
      rows: DATA.runs,
      cols: [
        { k: "batch", label: "Batch" },
        { k: "hw", label: "GPU" },
        { k: "model", label: "Model" },
        { k: "runtime", label: "Runtime" },
        { k: "ticker", label: "Ticker" },
        { k: "reasoning", label: "Effort" },
        { k: "wall_min", label: "Wall (m)", num: true, fmt: v => v != null ? v.toFixed(2) : "—" },
        { k: "tg_tps", label: "Decode t/s", num: true, fmt: v => v != null ? v.toFixed(1) : "—" },
        { k: "pp_tps", label: "Prefill t/s", num: true, fmt: v => v != null ? Math.round(v).toLocaleString() : "—" },
        { k: "output_tokens", label: "Out Tok", num: true, fmt: v => v != null ? Math.round(v).toLocaleString() : "—" },
        { k: "format_retries", label: "Retries", num: true },
        { k: "claims_flagged", label: "Claims", num: true },
        { k: "outcome", label: "Outcome" }
      ]
    },
    horse: {
      rows: DATA.horse,
      cols: [
        { k: "hw", label: "GPU" },
        { k: "model", label: "Model" },
        { k: "runtime", label: "Runtime" },
        { k: "effort", label: "Effort" },
        { k: "wall_s", label: "Wall (s)", num: true },
        { k: "tg_tps", label: "Decode t/s", num: true },
        { k: "tokens", label: "Tokens", num: true, fmt: v => v?.toLocaleString() },
        { k: "lines", label: "Lines", num: true },
        { k: "valid_html", label: "Valid", fmt: v => v ? "Yes" : "Failed" }
      ]
    },
    thoroughbench: {
      rows: DATA.thoroughbench_horse,
      cols: [
        { k: "hw", label: "GPU" },
        { k: "model", label: "Model" },
        { k: "runtime", label: "Runtime" },
        { k: "effort", label: "Effort" },
        { k: "wall_s", label: "Wall (s)", num: true },
        { k: "tg_tps", label: "Decode t/s", num: true, fmt: v => v != null ? v.toFixed(1) : "—" },
        { k: "tokens", label: "Tokens", num: true, fmt: v => v?.toLocaleString() },
        { k: "lines", label: "Lines", num: true }
      ]
    },
    voxel: {
      rows: DATA.voxel_castle,
      cols: [
        { k: "hw", label: "GPU" },
        { k: "model", label: "Model" },
        { k: "runtime", label: "Runtime" },
        { k: "effort", label: "Effort" },
        { k: "wall_s", label: "Wall (s)", num: true },
        { k: "tg_tps", label: "Decode t/s", num: true },
        { k: "speedup_pct", label: "Speedup %", num: true, fmt: v => v > 0 ? `+${v}%` : "base" },
        { k: "tokens", label: "Tokens", num: true, fmt: v => v?.toLocaleString() },
        { k: "lines", label: "Lines", num: true }
      ]
    },
    llama_bench: {
      rows: DATA.llama_bench,
      cols: [
        { k: "label", label: "Model" },
        { k: "depth", label: "Context Depth", num: true, fmt: v => v.toLocaleString() },
        { k: "test", label: "Test" },
        { k: "avg_ts", label: "Avg t/s", num: true, fmt: v => v.toFixed(2) },
        { k: "stddev_ts", label: "± Stddev", num: true, fmt: v => v.toFixed(2) },
        { k: "model_size_gib", label: "Size (GiB)", num: true }
      ]
    }
  };
  return schemas[state.archiveSuite];
}

function downloadCsv(cols, rows, filename) {
  const header = cols.map(c => `"${c.label}"`).join(",");
  const lines = rows.map(r => cols.map(c => `"${String(r[c.k] ?? "").replace(/"/g, '""')}"`).join(","));
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function renderArchive() {
  const { cols, rows } = getArchiveSchema();
  const q = state.archiveSearch.trim().toLowerCase();
  let filtered = rows.filter(r => {
    if (state.archiveHw !== "all" && r.hw && r.hw !== state.archiveHw) return false;
    if (!q) return true;
    return Object.values(r).some(v => String(v ?? "").toLowerCase().includes(q));
  });

  if (state.archiveSort.col) {
    const { col, dir } = state.archiveSort;
    const mult = dir === "asc" ? 1 : -1;
    filtered = [...filtered].sort((a, b) => {
      const av = a[col], bv = b[col];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return typeof av === "number" && typeof bv === "number"
        ? (av - bv) * mult
        : String(av).localeCompare(String(bv)) * mult;
    });
  }

  const app = document.getElementById("app");
  app.innerHTML = `
    <section class="page-hero">
      <h1>Master Archive &amp; Methodology</h1>
      <p>
        Complete audit trail of all <strong>${DATA.meta.counts.total} benchmark records</strong> with instant search, sorting, CSV export, and full experimental comparability rules.
      </p>
    </section>

    <div class="toolbar">
      <div class="filter-group">
        <span class="filter-label">Suite</span>
        <button class="seg-btn ${state.archiveSuite === "runs" ? "active" : ""}" data-asuite="runs">TradingAgents (${DATA.runs.length})</button>
        <button class="seg-btn ${state.archiveSuite === "horse" ? "active" : ""}" data-asuite="horse">Horse (${DATA.horse.length})</button>
        <button class="seg-btn ${state.archiveSuite === "thoroughbench" ? "active" : ""}" data-asuite="thoroughbench">ThoroughBench (${DATA.thoroughbench_horse.length})</button>
        <button class="seg-btn ${state.archiveSuite === "voxel" ? "active" : ""}" data-asuite="voxel">Voxel (${DATA.voxel_castle.length})</button>
        <button class="seg-btn ${state.archiveSuite === "llama_bench" ? "active" : ""}" data-asuite="llama_bench">llama-bench (${DATA.llama_bench.length})</button>
      </div>

      <div class="filter-group">
        <input id="archiveSearchInput" class="search-input" type="search" placeholder="Filter model, batch, ticker, runtime…" value="${esc(state.archiveSearch)}" />
        <button class="btn btn-primary" id="exportCsvBtn" type="button">Export CSV ↓</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Showing ${filtered.length} of ${rows.length} rows</div>
          <div class="panel-sub">Click any column header to sort.</div>
        </div>
      </div>
      <div class="table-wrap" style="max-height:520px; overflow:auto;">
        <table>
          <thead>
            <tr>
              ${cols.map(c => {
                const arrow = state.archiveSort.col === c.k ? (state.archiveSort.dir === "asc" ? " ▲" : " ▼") : "";
                return `<th class="sortable ${c.num ? "num" : ""}" data-sort="${c.k}">${esc(c.label)}${arrow}</th>`;
              }).join("")}
            </tr>
          </thead>
          <tbody>
            ${filtered.map(r => `
              <tr>
                ${cols.map(c => {
                  const val = c.fmt ? c.fmt(r[c.k]) : (r[c.k] ?? "—");
                  return `<td class="${c.num ? "num" : ""}">${c.k === "hw" ? hwPill(r[c.k]) : esc(val)}</td>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Methodology &amp; What Can / Cannot Be Compared</div>
          <div class="panel-sub">Documented experimental constraints across all 21 TradingAgents batches and 3D suites.</div>
        </div>
      </div>
      <div class="callout warn">
        <strong>Retired Metric:</strong> The early 0–100% "published quality" score (Batch A only) is intentionally excluded from all charts. It rewarded report length and keywords and passed 200/200 random whole-dollar amounts in its grounding test. Objective pipeline telemetry (wall time, token efficiency, format retries, unsupported financial claims, and hard failures) is used instead.
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Batch</th><th>GPU</th><th>Runtime</th><th>Context</th><th>Reasoning</th><th>Tickers</th><th>Comparability Group &amp; Notes</th></tr>
          </thead>
          <tbody>
            ${Object.entries(DATA.batches).map(([k, b]) => `
              <tr>
                <td class="strong"><code>${k}</code></td>
                <td>${hwPill(b.hw)}</td>
                <td>${esc(b.runtime)}</td>
                <td class="num">${Math.round((b.context || 0) / 1024)}K</td>
                <td><code>${esc(b.reasoning)}</code></td>
                <td><code>${esc((b.tickers || []).join(", "))}</code></td>
                <td>${esc(b.label)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  app.querySelectorAll("[data-asuite]").forEach(b => b.addEventListener("click", () => {
    state.archiveSuite = b.dataset.asuite;
    state.archiveSort = { col: null, dir: "asc" };
    renderArchive();
  }));
  const searchEl = document.getElementById("archiveSearchInput");
  searchEl?.addEventListener("input", e => {
    state.archiveSearch = e.target.value;
    renderArchive();
    const restored = document.getElementById("archiveSearchInput");
    if (restored) { restored.focus(); restored.setSelectionRange(restored.value.length, restored.value.length); }
  });
  app.querySelectorAll("[data-sort]").forEach(th => th.addEventListener("click", () => {
    const col = th.dataset.sort;
    state.archiveSort = state.archiveSort.col === col && state.archiveSort.dir === "asc"
      ? { col, dir: "desc" }
      : { col, dir: "asc" };
    renderArchive();
  }));
  document.getElementById("exportCsvBtn")?.addEventListener("click", () => {
    downloadCsv(cols, filtered, `local-llm-benchmarks-${state.archiveSuite}.csv`);
  });
}

// ---------- 3D MODAL CONTROLLER ----------
const modal = document.getElementById("modal3d");
const modalTitle = document.getElementById("modalTitle");
const modalSubtitle = document.getElementById("modalSubtitle");
const modalBody = document.getElementById("modalBody");
const modalNewTab = document.getElementById("modalNewTab");

function openModalSingle(file, title, sub) {
  modalTitle.textContent = title;
  modalSubtitle.textContent = sub || "";
  modalNewTab.href = file;
  modalNewTab.style.display = "inline-flex";
  modalBody.classList.remove("split");
  modalBody.innerHTML = `<div class="modal-pane"><iframe src="${esc(file)}" sandbox="allow-scripts allow-same-origin"></iframe></div>`;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function openModalCompare(a, b) {
  modalTitle.textContent = "Side-by-Side 3D Comparison";
  modalSubtitle.textContent = `${a.label}  vs.  ${b.label}`;
  modalNewTab.style.display = "none";
  modalBody.classList.add("split");
  modalBody.innerHTML = [a, b].map(item => `
    <div class="modal-pane">
      <div class="modal-pane-bar">
        <span>${esc(item.label)}</span>
        <a href="${esc(item.file)}" target="_blank" rel="noopener">New Tab ↗</a>
      </div>
      <iframe src="${esc(item.file)}" sandbox="allow-scripts allow-same-origin"></iframe>
    </div>
  `).join("");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  modalBody.innerHTML = "";
}

modal.querySelectorAll("[data-close-modal]").forEach(el => el.addEventListener("click", closeModal));
document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.classList.contains("open")) closeModal(); });
document.getElementById("modalFullscreen")?.addEventListener("click", () => {
  const dlg = modal.querySelector(".modal-dialog");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else dlg?.requestFullscreen?.().catch(() => {});
});

// ---------- ROUTER & BOOT ----------
const ROUTES = {
  overview: renderOverview,
  agentic: renderAgentic,
  scaling: renderScaling,
  arena3d: renderArena3D,
  archive: renderArchive
};

function navigate() {
  const hash = (location.hash || "#overview").replace("#", "");
  state.view = ROUTES[hash] ? hash : "overview";
  document.querySelectorAll(".nav-btn").forEach(a => {
    a.classList.toggle("active", a.dataset.view === state.view);
  });
  destroyAllCharts();
  ROUTES[state.view]();
  window.scrollTo({ top: 0, behavior: "instant" });
}

async function boot() {
  try {
    const res = await fetch("dataset.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    DATA = await res.json();
    document.getElementById("metaUpdated").textContent = DATA.meta.updated;
    document.getElementById("metaCount").textContent = DATA.meta.counts.total;
    window.addEventListener("hashchange", navigate);
    navigate();
  } catch (err) {
    document.getElementById("app").innerHTML = `
      <div class="callout warn">
        <strong>Could not load <code>dataset.json</code></strong> (${esc(err.message)}).
        If you opened <code>index.html</code> directly via <code>file://</code>, serve the folder over HTTP (e.g. <code>npx serve .</code>) or view it on GitHub Pages.
      </div>
    `;
  }
}

boot();
