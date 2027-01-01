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
} from "./charts.js?v=20261231-ao1";

let DATA = null;

const state = {
  view: "overview",
  paradoxX: "tokens",          // 'tokens' | 'tps'
  paradoxHw: "all",            // 'all' | 'RTX 5090' | 'RTX 3090'
  paradoxModel: "all",         // 'all' | 'Muse' | 'Qwen4' | 'Qwen3.8' | 'NemoChonk'
  paradoxRuntime: "all",       // 'all' | 'glimmer-turbo' | 'glimmer-forge' | 'Strata' | 'llama.cpp'
  agenticHw: "all",            // 'all' | 'RTX 5090' | 'RTX 3090'
  agenticModel: "all",         // 'all' | 'Muse' | 'Qwen4' | 'Qwen3.8' | 'NemoChonk'
  agenticRuntime: "all",       // 'all' | 'glimmer-turbo' | 'glimmer-forge' | 'Strata' | 'llama.cpp'
  agenticScope: "champions",   // 'champions' | 'clean_low'
  agenticMetric: "wall_min",   // 'wall_min' | 'tg_tps' | 'output_tokens' | 'pp_tps'
  arenaSuite: "horse",         // 'horse' | 'thoroughbench' | 'voxel'
  arenaEffort: "all",
  arenaHw: "all",
  arenaModel: "all",
  arenaRuntime: "all",
  arenaSort: "latest",         // 'latest' | 'tg_tps' | 'wall_s' | 'tokens' | 'lines' | 'effort'
  arenaSortDir: "desc",        // 'desc' | 'asc'
  compareList: [],             // up to 2 demo items for side-by-side modal
  archiveSuite: "runs",        // 'runs' | 'horse' | 'thoroughbench' | 'voxel' | 'llama_bench'
  archiveSearch: "",
  archiveHw: "all",
  archiveSort: { col: null, dir: "asc" }
};

// Curated champion configurations (1 clean representative per hardware/runtime/model family, reasoning=low, ANT/GOOGL/NVDA)
const CHAMPION_KEYS = [
  { batch: "AO", model: "Muse-Glimmer-1.5-30B (llamAmpere 0.9.6.6 AI5 5.0bpw)", shortLabel: "[3090] Muse · llamAmpere 0.9.6.6 AI5 5.0bpw (AO)", note: "RTX 3090 24GB · llamAmpere v0.9.6.6 + DFlash-2 ATX AI5 5.0bpw (256K SJ-KVaRN KV, Dynamic Vision INT4, 5.61m avg, 47.3 t/s TA / 161.5 t/s peak 3D, 0 retries, 0 claims, 12/12 valid 3D)" },
  { batch: "AN", model: "NemoChonk-Nano-95B-A7B Ultra", shortLabel: "[5090] NemoChonk-95B · Strata 0.1.100 Ultra (AN)", note: "RTX 5090 32GB · Strata 0.1.100 cuda13 + DMTP5 Ultra MXFP4 (256K q8_0 KV, 13.98m avg, 156.2 t/s decode, 11,776 t/s prefill, 0 claims, 8/12 valid 3D)" },
  { batch: "AM", model: "NemoChonk-Nano-95B-A7B GSQ-RCO IQ3_S", shortLabel: "[3090] NemoChonk-95B · Strata 0.1.99 IQ3_S (AM)", note: "Strata 0.1.99 + DMTP5 GSQ-RCO IQ3_S (192K ctx, 13.02m avg, 112.7 t/s decode, 4,798 t/s prefill, 1 retry, 0 claims, 10/12 valid 3D)" },
  { batch: "AL", model: "Qwen4-35B-A3B", shortLabel: "[3090] Qwen4 Strata UD3.5 Q4_K_XL (AL)", note: "Strata 0.1.94 + MTP UD3.5 Q4_K_XL (192K ctx, 15.39m avg, 198.6 t/s decode, 9,122 t/s prefill, 3 retries, 0 empty, 12/12 valid 3D)" },
  { batch: "AK", model: "Qwen4-35B-A3B", shortLabel: "[3090] Qwen4 Strata UD3.5 Q6_K_XL (AK)", note: "Strata 0.1.94 + MTP UD3.5 Q6_K_XL (192K ctx, 18.96m avg, 157.5 t/s decode, 6,228 t/s prefill, 4 retries, 0 claims)" },
  { batch: "AJ", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo 0.8.0 (UD-Q5_K_L)", note: "glimmer-turbo-win 0.8.0 UD-Q5_K_L (256K ctx, 1 slot, 6.26m avg, 115.5 t/s decode, 4,059 t/s prefill, 1 retry, 12/12 valid 3D)" },
  { batch: "AI", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo 0.8.0 (UD-Q5_K_M)", note: "glimmer-turbo-win 0.8.0 UD-Q5_K_M (256K ctx, 1 slot, 6.24m avg, 119.1 t/s decode, 4,464 t/s prefill, 12/12 valid 3D)" },
  { batch: "AH", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo 0.8.0 (UD-IQ4_XS)", note: "glimmer-turbo-win 0.8.0 UD-IQ4_XS (1M ctx, 5.76m avg, 3,232 t/s prefill, 0 retries, 12/12 valid 3D)" },
  { batch: "AF", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo 0.7.5 (INT4)", note: "glimmer-turbo-win 0.7.5 INT4 (1M ctx, 4.07m avg, 4,031 t/s prefill, 12/12 valid 3D)" },
  { batch: "AG", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo 0.7.5 (UD-Q4_K_XL)", note: "glimmer-turbo-win 0.7.5 UD-Q4_K_XL (1M ctx, 5.28m avg, 3,099 t/s prefill, 11/12 valid 3D)" },
  { batch: "X", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-turbo (X)", note: "Fastest overall (1M ctx, 0 retries)" },
  { batch: "Y", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · glimmer-forge (Y)", note: "glimmer-forge v0.1.1 (1M ctx, 75.4 t/s avg decode)" },
  { batch: "AD", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · Forge 0.2.5 Unsloth+LoRA", note: "Forge 0.2.5 + Unsloth + F16 LoRA (1M ctx, 5.45m avg, 86.8 t/s, 0 retries)" },
  { batch: "AE", model: "Muse-Glimmer-1.5-30B", shortLabel: "[3090] Muse · Forge 0.2.5 (INT4)", note: "Forge 0.2.5 INT4 (1M ctx, 5.59m avg, 87.3 t/s, 12/12 valid 3D)" },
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

function runtimeEngine(rt) {
  const low = (rt || "").toLowerCase();
  if (low.includes("glimmer-turbo")) return "glimmer-turbo";
  if (low.includes("forge")) return "glimmer-forge";
  if (low.includes("strata") || low.includes("nemochonk")) return "Strata";
  return "llama.cpp";
}

function runtimePill(rt) {
  const low = (rt || "").toLowerCase();
  if (low.includes("llamampere") || low.includes("ai5")) return `<span class="pill" style="background:rgba(16,185,129,0.20);border:1px solid #10b981;color:#a7f3d0">${esc(rt)}</span>`;
  if (low.includes("forge")) return `<span class="pill" style="background:rgba(244,114,182,0.18);border:1px solid #f472b6;color:#fbcfe8">${esc(rt)}</span>`;
  if (low.includes("ud-q5_k_l")) return `<span class="pill" style="background:rgba(129,140,248,0.18);border:1px solid #818cf8;color:#e0e7ff">${esc(rt)}</span>`;
  if (low.includes("ud-q5_k_m")) return `<span class="pill" style="background:rgba(34,211,238,0.18);border:1px solid #22d3ee;color:#cffafe">${esc(rt)}</span>`;
  if (low.includes("ud-iq4_xs")) return `<span class="pill" style="background:rgba(163,230,53,0.18);border:1px solid #a3e635;color:#ecfccb">${esc(rt)}</span>`;
  if (low.includes("unsloth") || low.includes("ud-q4_k_xl")) return `<span class="pill" style="background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#fef08a">${esc(rt)}</span>`;
  if (low.includes("glimmer-turbo")) return `<span class="pill pill-turbo">${esc(rt)}</span>`;
  if (low.includes("nemochonk ultra")) return `<span class="pill" style="background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#fecaca">${esc(rt)}</span>`;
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
  const cleanBatches = new Set(["D", "F", "G", "H", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "AA", "AB", "AC", "AD", "AE", "AF", "AG", "AH", "AI", "AJ", "AK"]);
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
    const rt = r0.runtime || `Batch ${r0.batch}`;
    out.push(aggregateGroup(rows, `${tag} ${r0.model} · ${rt}`));
  }
  return out.sort((a, b) => a.avgWall - b.avgWall);
}

// ---------- VIEW 1: OVERVIEW ----------
function renderOverview() {
  const allChampions = getChampionGroups();
  const champions = allChampions.filter(c => {
    if (state.paradoxHw !== "all" && c.hw !== state.paradoxHw) return false;
    if (state.paradoxModel !== "all" && (c.family || "").toLowerCase() !== state.paradoxModel.toLowerCase()) return false;
    if (state.paradoxRuntime !== "all" && runtimeEngine(c.runtime) !== state.paradoxRuntime) return false;
    return true;
  });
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
        <div class="kpi-value">3.84 min</div>
        <div class="kpi-sub">Muse-Glimmer-1.5-30B · glimmer-turbo 12-25 INT4</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill pill-turbo">1M ctx · 0 retries · 0 claims</span></div>
      </div>

      <div class="kpi-card" style="--accent-bar: #fb923c">
        <div class="kpi-label">95B MoE on 24GB + DDR4</div>
        <div class="kpi-value">111.1 t/s</div>
        <div class="kpi-sub">NemoChonk-Nano-95B-A7B · 7,616 t/s prefill</div>
        <div class="kpi-meta">${hwPill("RTX 3090")} <span class="pill" style="background:rgba(251,146,60,0.18);border:1px solid #fb923c;color:#fed7aa">256K · 0 claims · 12/12 3D</span></div>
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
      <div class="toolbar" style="margin-bottom:14px">
        <div class="filter-group">
          <span class="filter-label">GPU</span>
          <button class="seg-btn ${state.paradoxHw === "all" ? "active" : ""}" data-paradox-hw="all">All GPUs</button>
          <button class="seg-btn ${state.paradoxHw === "RTX 5090" ? "active" : ""}" data-paradox-hw="RTX 5090">RTX 5090</button>
          <button class="seg-btn ${state.paradoxHw === "RTX 3090" ? "active" : ""}" data-paradox-hw="RTX 3090">RTX 3090</button>
        </div>
        <div class="filter-group">
          <span class="filter-label">Model</span>
          <button class="seg-btn ${state.paradoxModel === "all" ? "active" : ""}" data-paradox-model="all">All Models</button>
          <button class="seg-btn ${state.paradoxModel === "Muse" ? "active" : ""}" data-paradox-model="Muse">Muse-Glimmer</button>
          <button class="seg-btn ${state.paradoxModel === "Qwen4" ? "active" : ""}" data-paradox-model="Qwen4">Qwen4</button>
          <button class="seg-btn ${state.paradoxModel === "Qwen3.8" ? "active" : ""}" data-paradox-model="Qwen3.8">Qwen3.8</button>
          <button class="seg-btn ${state.paradoxModel === "NemoChonk" ? "active" : ""}" data-paradox-model="NemoChonk">NemoChonk</button>
        </div>
        <div class="filter-group">
          <span class="filter-label">Inference</span>
          <button class="seg-btn ${state.paradoxRuntime === "all" ? "active" : ""}" data-paradox-rt="all">All</button>
          <button class="seg-btn ${state.paradoxRuntime === "glimmer-turbo" ? "active" : ""}" data-paradox-rt="glimmer-turbo">glimmer-turbo</button>
          <button class="seg-btn ${state.paradoxRuntime === "glimmer-forge" ? "active" : ""}" data-paradox-rt="glimmer-forge">glimmer-forge</button>
          <button class="seg-btn ${state.paradoxRuntime === "Strata" ? "active" : ""}" data-paradox-rt="Strata">Strata</button>
          <button class="seg-btn ${state.paradoxRuntime === "llama.cpp" ? "active" : ""}" data-paradox-rt="llama.cpp">llama.cpp</button>
        </div>
      </div>
      <div class="chart-wrap tall"><canvas id="paradoxChart"></canvas></div>
    </div>

    <div class="findings-grid">
      <div class="finding-card">
        <div class="finding-num">Finding 01 · Token Efficiency Dominates Latency</div>
        <h3>Raw tok/s misleads in multi-turn agentic workloads</h3>
        <p>
          In TradingAgents-Lab, <code>Qwen4 Q4_K_XL</code> on an RTX 5090 decodes at <strong>211.6 t/s</strong> yet takes <strong>8.51 min</strong> because it emits <strong>95.6K tokens</strong> per run,
          and <code>NemoChonk-Nano-95B-A7B Compact</code> on an RTX 3090 decodes at <strong>111.1 t/s</strong> yet takes <strong>12.37 min</strong> because <strong>71.8%</strong> (<strong>50.7K</strong> of <strong>70.6K</strong>) are internal reasoning tokens.
          Meanwhile, <code>Muse-Glimmer-1.5-30B</code> on <code>glimmer-turbo 12-25 INT4</code> decodes at <strong>39.6–40.8 t/s</strong> yet finishes in <strong>3.84–4.08 min</strong> by solving the task in <strong>20.4K–20.8K tokens</strong> with <strong>0 retries &amp; 0 claims</strong> (Batches <code>AA+AB</code>).
        </p>
        <a class="finding-link" href="#agentic">Explore Agentic Pipeline Showdown →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 02 · Decode vs. Prefill Tradeoff (glimmer-turbo vs. glimmer-forge)</div>
        <h3>+81.7% faster decode still lost wall time when prefill dropped 45%</h3>
        <p>
          On the identical official Meta <code>INT4-Q4_K</code> GGUF at 1M context on RTX 3090, <code>glimmer-forge v0.1.1</code> (Rust/CUDA, Batch <code>Y</code>) lifted multi-turn TradingAgents decode to <strong>75.4 t/s</strong> vs. <strong>41.5 t/s</strong> on <code>glimmer-turbo-win b68</code> (<strong>+81.7%</strong>) and led <code>high</code>-effort 3D code-gen by <strong>+14.6% to +15.6%</strong>.
          Yet <code>glimmer-turbo-win</code> won end-to-end wall time (<strong>3.84–4.08m</strong> vs. <strong>5.16m</strong>) because 38–40-call agentic loops process <strong>310K–460K cumulative prompt tokens</strong> per ticker, making Turbo's <strong>~1.9× faster prefill</strong> (<strong>4,080 t/s</strong> vs. <strong>2,154 t/s</strong>) and conciseness (<strong>20.4K</strong> vs. <strong>28.2K</strong> tokens) decisive.
        </p>
        <a class="finding-link" href="#agentic">Compare glimmer-turbo vs. glimmer-forge →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 03 · Same-Engine Quantization A/B (Official INT4 vs. Unsloth UD-Q4_K_XL)</div>
        <h3>Official INT4-Q4_K runs 38% faster end-to-end with matching 0-claim grounding</h3>
        <p>
          Tested back-to-back on the exact same <code>glimmer-turbo-win (2026-12-25)</code> binary (1M ctx), Official Meta <code>INT4-Q4_K</code> (Batch <code>AA</code>) outperformed Unsloth <code>UD-Q4_K_XL</code> (Batch <code>Z</code>) by <strong>+17.6% on 3D coding decode</strong> (<strong>234.4</strong> vs. <strong>199.4 t/s</strong> across 12 runs), <strong>+20.2% on prefill</strong> (<strong>4,080</strong> vs. <strong>3,395 t/s</strong>), and <strong>-38.1% on TradingAgents wall time</strong> (<strong>3.84m</strong> vs. <strong>6.21m</strong>).
          Unsloth emitted <strong>+41.8% more agentic tokens</strong> (<strong>28.9K</strong> vs. <strong>20.4K</strong>) on the identical engine—proving quantization alone shifts multi-turn verbosity—while both achieved <strong>0 unsupported claims / 0 retries</strong> (and Unsloth went <strong>12/12</strong> valid 3D HTML vs. <strong>11/12</strong>).
        </p>
        <a class="finding-link" href="#agentic">Inspect Quantization A/B Batches Z &amp; AA →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 04 · Breaking the 24 GB Wall: 95B MoE via Expert Tiering + DMTP5</div>
        <h3>NemoChonk-Nano-95B-A7B sustains 111–135 t/s across 24 GB VRAM + PCIe 3.0 DDR4</h3>
        <p>
          Running a <strong>95.2B total / 6.7B active</strong> MoE (<code>NemoChonk-Nano-95B-A7B Compact</code>, 256K ctx) on a 24 GB RTX 3090 + Ryzen 5 5600G (<strong>PCIe 3.0 x16</strong>, dual-channel DDR4) avoids the typical ~15–25 t/s offload wall via <code>Strata ncx-serve-0</code> <strong>hot-expert GDDR6X tiering</strong> and <strong>5-token DMTP5 drafting</strong> (<strong>55–62% draft acceptance</strong>).
          It sustained <strong>111.1 t/s</strong> decode and <strong>7,616 t/s</strong> avg prefill (<strong>8,956 t/s</strong> peak on <code>NVDA</code>) with <strong>0 unsupported claims</strong> across <strong>256 tool calls</strong> (Batch <code>AC</code>), plus <strong>12/12 valid 3D HTMLs</strong> at <strong>124.6–135.0 t/s</strong> (up to <strong>1,238 lines</strong> on Voxel Castle <code>xhigh</code>). Upgrading to the larger <code>Ultra</code> pack (128K ctx) trades ~39% decode speed (<strong>73.7–82.9 t/s</strong>, <strong>65–70%</strong> DMTP5 accept, <strong>10/12</strong> valid) for higher weight precision across DDR4.
        </p>
        <a class="finding-link" href="#arena3d">Explore NemoChonk 3D Code-Gen &amp; Arena →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 05 · Custom 24 GB Runtimes Outrun Stock 32 GB Setups</div>
        <h3>Kernel fusion &amp; split SWA/global KV pools unlock 1M context on RTX 3090</h3>
        <p>
          Domain-tuned runtimes dramatically reshape hardware tiers: <code>glimmer-turbo-win</code> combines fused <code>sm_86</code> INT4 kernels, DFlash-2 speculative decoding, and separated SWA (<code>q8_0</code>) + global (<code>q4_1</code>) KV pools to fit a <strong>1,048,576-token context</strong> inside 24 GB VRAM while lifting 3D coding decode <strong>~1.9×</strong> over stock <code>llama-server</code> (<strong>~235–239 t/s</strong> vs. <strong>~126 t/s</strong>, peaking at <strong>343.9 t/s</strong>).
          Similarly, <code>Strata 0.1.77</code> runs <code>Qwen4-35B-A3B Q4_K_S</code> on RTX 3090 at <strong>230.4 t/s</strong> and <strong>7.58m</strong> (Batch <code>T</code>), beating most 32 GB RTX 5090 <code>llama.cpp</code> runs.
        </p>
        <a class="finding-link" href="#scaling">See MTP, Strata &amp; Muse Ablations →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 06 · Lossless Speculative Decoding Across Three Mechanisms</div>
        <h3>MTP, DFlash-2, and DMTP5 deliver 1.3×–2.0× speedups with exact verification</h3>
        <p>
          Target-verified drafting accelerates every model family without sacrificing accuracy: on RTX 5090, built-in <strong>MTP n=2</strong> boosts 6 <code>Qwen4</code> quants from <strong>162.1 t/s</strong> (Batch <code>D</code>) → <strong>184.5 t/s</strong> (<code>n=1</code>) → <strong>194.5 t/s</strong> (<code>n=2</code>) → <strong>208.5 t/s</strong> (Batch <code>H</code> Dec 7 Official, <strong>+28.6%</strong>, trimming wall time <strong>10.9m → 8.0m</strong>).
          On RTX 3090, <strong>DFlash-2</strong> delivers <strong>1.8×–2.0×</strong> dense 30B coding speedups in <code>glimmer-turbo</code> and <code>glimmer-forge</code>, while <strong>DMTP5</strong> amortizes DDR4 expert reads across 5-token blocks on 95B <code>NemoChonk</code>.
        </p>
        <a class="finding-link" href="#scaling">Inspect Engineering &amp; Scaling Charts →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 07 · Reasoning Effort Scaling &amp; 3D Code-Gen Dynamics (119 Runs)</div>
        <h3>Effort levels shift engine winners without bloating fixed-prompt code engines</h3>
        <p>
          Across <strong>119 single-shot Three.js builds</strong> (Horse Frontier <code>55</code>, ThoroughBench <code>32</code>, Voxel Castle <code>32</code>), scaling <code>reasoning_effort</code> (<code>low</code> → <code>xhigh</code>) multiplies Muse-Glimmer token volume <strong>3×–5×</strong> (<code>~6K</code> → <code>~39K</code>) and flips engine rankings: <code>glimmer-turbo</code> dominates <code>low</code> (<strong>298–344 t/s</strong>), whereas <code>glimmer-forge v0.1.1</code> pulls ahead on <code>high</code> (<strong>+14.6% to +15.6%</strong>).
          Across identical 12-run sweeps, total tokens across <code>llama-server</code> (<code>190.9K</code>), <code>glimmer-turbo</code> (<code>202.4K–208.6K</code>), <code>Unsloth</code> (<code>193.0K</code>), and <code>glimmer-forge</code> (<code>181.3K</code>) stay within <strong>±8%</strong>—while <code>Strata ncx-serve-0</code> currently uses its full ~75% thinking budget (<code>~24.6K</code> / <code>~49.2K</code>) across all 4 effort flags on NemoChonk.
        </p>
        <a class="finding-link" href="#arena3d">Launch Interactive 3D Code-Gen Arena →</a>
      </div>

      <div class="finding-card">
        <div class="finding-num">Finding 08 · Prompt Discipline &amp; Methodological Hygiene</div>
        <h3>Option A (417c) grounding, retired heuristic scores &amp; n=3 variance</h3>
        <p>
          A compact 417-character system instruction (<code>Option A</code>—enforcing delta-only debate rebuttals and exact dated tool figures expressed as <code>%</code> changes) cut Muse wall time ~15% and achieved <strong>0 unsupported financial claims</strong> across <code>b13548</code> (<code>V/W</code>), <code>glimmer-forge</code> (<code>Y</code>), <code>glimmer-turbo 12-25</code> (<code>Z/AA/AB</code>), <code>Qwen4 Strata</code> (<code>T</code>), and <code>NemoChonk-95B</code> (<code>AC</code>).
          Legacy 0–100% keyword/length scores were retired after passing 200/200 random dollar amounts, and harness-induced <code>no portfolio supplied</code> holds are strictly separated from true model defects.
        </p>
        <a class="finding-link" href="#archive">Read Methodology &amp; Comparability Matrix →</a>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">Curated Champions Matrix (Clean <code>reasoning_effort=low</code>, ANT / GOOGL / NVDA)</div>
          <div class="panel-sub">One verified representative per hardware, runtime, and model family (showing ${champions.length} of ${allChampions.length}). Click <strong>Agentic Pipeline</strong> to inspect all ${DATA.meta.counts.tradingagents} runs.</div>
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

  app.querySelectorAll("[data-paradox-hw]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.paradoxHw = btn.dataset.paradoxHw;
      renderOverview();
    });
  });

  app.querySelectorAll("[data-paradox-model]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.paradoxModel = btn.dataset.paradoxModel;
      renderOverview();
    });
  });

  app.querySelectorAll("[data-paradox-rt]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.paradoxRuntime = btn.dataset.paradoxRt;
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
  if (state.agenticModel !== "all") {
    groups = groups.filter(g => (g.family || "").toLowerCase() === state.agenticModel.toLowerCase());
  }
  if (state.agenticRuntime !== "all") {
    groups = groups.filter(g => runtimeEngine(g.runtime) === state.agenticRuntime);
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
        <span class="filter-label">Model</span>
        <button class="seg-btn ${state.agenticModel === "all" ? "active" : ""}" data-model="all">All Models</button>
        <button class="seg-btn ${state.agenticModel === "Muse" ? "active" : ""}" data-model="Muse">Muse-Glimmer</button>
        <button class="seg-btn ${state.agenticModel === "Qwen4" ? "active" : ""}" data-model="Qwen4">Qwen4</button>
        <button class="seg-btn ${state.agenticModel === "Qwen3.8" ? "active" : ""}" data-model="Qwen3.8">Qwen3.8</button>
        <button class="seg-btn ${state.agenticModel === "NemoChonk" ? "active" : ""}" data-model="NemoChonk">NemoChonk</button>
      </div>
      <div class="filter-group">
        <span class="filter-label">Inference</span>
        <button class="seg-btn ${state.agenticRuntime === "all" ? "active" : ""}" data-rt="all">All</button>
        <button class="seg-btn ${state.agenticRuntime === "glimmer-turbo" ? "active" : ""}" data-rt="glimmer-turbo">glimmer-turbo</button>
        <button class="seg-btn ${state.agenticRuntime === "glimmer-forge" ? "active" : ""}" data-rt="glimmer-forge">glimmer-forge</button>
        <button class="seg-btn ${state.agenticRuntime === "Strata" ? "active" : ""}" data-rt="Strata">Strata</button>
        <button class="seg-btn ${state.agenticRuntime === "llama.cpp" ? "active" : ""}" data-rt="llama.cpp">llama.cpp</button>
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
          <div class="panel-sub">Sorted by active metric. Full ${DATA.meta.counts.tradingagents}-run raw table (including Batches A, B, C, E) lives in Archive &amp; Methods.</div>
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
  app.querySelectorAll("[data-model]").forEach(b => b.addEventListener("click", () => { state.agenticModel = b.dataset.model; renderAgentic(); }));
  app.querySelectorAll("[data-rt]").forEach(b => b.addEventListener("click", () => { state.agenticRuntime = b.dataset.rt; renderAgentic(); }));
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
const EFFORT_RANK = { off: 0, low: 1, medium: 2, high: 3, xhigh: 4, "on (no levels)": 5 };

function getArenaItems() {
  if (state.arenaSuite === "thoroughbench") return DATA.thoroughbench_horse.map((x, idx) => ({ ...x, _id: `tb_${idx}`, suite: "thoroughbench" }));
  if (state.arenaSuite === "voxel") return DATA.voxel_castle.map((x, idx) => ({ ...x, _id: `vx_${idx}`, suite: "voxel" }));
  return DATA.horse.map((x, idx) => ({ ...x, _id: `hs_${idx}`, suite: "horse" }));
}

function renderArena3D() {
  const allItems = getArenaItems();
  const modelOptions = [...new Set(allItems.map(i => i.model).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const runtimeOptions = [...new Set(allItems.map(i => i.runtime).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  // Reset stale dropdown values if switching suites
  if (state.arenaModel !== "all" && !modelOptions.includes(state.arenaModel)) state.arenaModel = "all";
  if (state.arenaRuntime !== "all" && !runtimeOptions.includes(state.arenaRuntime)) state.arenaRuntime = "all";

  const filtered = allItems.filter(it => {
    if (state.arenaEffort !== "all" && it.effort !== state.arenaEffort) return false;
    if (state.arenaHw !== "all" && it.hw !== state.arenaHw) return false;
    if (state.arenaModel !== "all" && it.model !== state.arenaModel) return false;
    if (state.arenaRuntime !== "all" && it.runtime !== state.arenaRuntime) return false;
    return true;
  });

  const getIdx = item => Number(String(item._id || "").split("_")[1]) || 0;
  const dir = state.arenaSortDir === "asc" ? 1 : -1;
  const sortKey = state.arenaSort;
  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === "latest") {
      return (getIdx(a) - getIdx(b)) * dir;
    }
    // Keep invalid/empty entries at the bottom when sorting by performance metrics
    if (a.valid_html !== b.valid_html) return a.valid_html ? -1 : 1;
    let av = sortKey === "effort" ? (EFFORT_RANK[a.effort] ?? -1) : a[sortKey];
    let bv = sortKey === "effort" ? (EFFORT_RANK[b.effort] ?? -1) : b[sortKey];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return (av - bv) * dir;
  });

  const hasFilters = state.arenaEffort !== "all" || state.arenaHw !== "all" || state.arenaModel !== "all" || state.arenaRuntime !== "all";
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
        Unified showcase for all <strong>${total3d} single-shot 3D Three.js/HTML generation runs</strong>. Filter by model, inference runtime, effort, or GPU, and sort descending by performance. Click any card to launch its live interactive 3D render, or select any 2 cards to compare side-by-side.
      </p>
    </section>

    <div class="toolbar toolbar-stack">
      <div class="toolbar-row">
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

      <div class="toolbar-row">
        <div class="filter-group">
          <label class="filter-label" for="arenaModelSelect">Model</label>
          <select id="arenaModelSelect" class="select-input">
            <option value="all">All Models (${modelOptions.length})</option>
            ${modelOptions.map(m => `<option value="${esc(m)}" ${state.arenaModel === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="arenaRuntimeSelect">Inference</label>
          <select id="arenaRuntimeSelect" class="select-input">
            <option value="all">All Runtimes (${runtimeOptions.length})</option>
            ${runtimeOptions.map(rt => `<option value="${esc(rt)}" ${state.arenaRuntime === rt ? "selected" : ""}>${esc(rt)}</option>`).join("")}
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="arenaSortSelect">Sort</label>
          <select id="arenaSortSelect" class="select-input">
            <option value="latest" ${state.arenaSort === "latest" ? "selected" : ""}>Run Order (Latest → Oldest)</option>
            <option value="tg_tps" ${state.arenaSort === "tg_tps" ? "selected" : ""}>Decode t/s</option>
            <option value="wall_s" ${state.arenaSort === "wall_s" ? "selected" : ""}>Wall Time (s)</option>
            <option value="tokens" ${state.arenaSort === "tokens" ? "selected" : ""}>Tokens</option>
            <option value="lines" ${state.arenaSort === "lines" ? "selected" : ""}>Lines of Code</option>
            <option value="effort" ${state.arenaSort === "effort" ? "selected" : ""}>Effort Level</option>
          </select>
          <button class="seg-btn active" id="arenaSortDirBtn" type="button" title="Toggle sort direction">${state.arenaSortDir === "desc" ? "↓ Desc" : "↑ Asc"}</button>
        </div>

        <div class="filter-group" style="margin-left:auto">
          <span class="panel-sub" style="margin-top:0">Showing <strong>${sorted.length}</strong> of ${allItems.length} runs</span>
          ${hasFilters ? `<button class="ghost-btn" id="arenaResetBtn" type="button">Reset</button>` : ""}
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">${state.arenaSuite === "thoroughbench" ? "Token Output by Effort" : "Decode Speed by Effort (tok/s)"}</div>
            <div class="panel-sub">${suiteTitle}${hasFilters ? ` · Filtered (${sorted.length})` : ""}</div>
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
      ${sorted.map(it => {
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
    ${sorted.length === 0 ? `<div class="callout warn" style="margin-top:16px">No runs match the active filters. Click <strong>Reset</strong> to show all ${allItems.length} runs.</div>` : ""}
  `;

  renderArenaCharts("arenaSpeedChart", "arenaWallChart", state.arenaSuite, hasFilters ? sorted : allItems);

  app.querySelectorAll("[data-suite]").forEach(b => b.addEventListener("click", () => {
    state.arenaSuite = b.dataset.suite;
    state.arenaEffort = "all";
    state.arenaHw = "all";
    state.arenaModel = "all";
    state.arenaRuntime = "all";
    renderArena3D();
  }));
  app.querySelectorAll("[data-effort]").forEach(b => b.addEventListener("click", () => { state.arenaEffort = b.dataset.effort; renderArena3D(); }));
  app.querySelectorAll("[data-hw]").forEach(b => b.addEventListener("click", () => { state.arenaHw = b.dataset.hw; renderArena3D(); }));
  document.getElementById("arenaModelSelect")?.addEventListener("change", e => { state.arenaModel = e.target.value; renderArena3D(); });
  document.getElementById("arenaRuntimeSelect")?.addEventListener("change", e => { state.arenaRuntime = e.target.value; renderArena3D(); });
  document.getElementById("arenaSortSelect")?.addEventListener("change", e => { state.arenaSort = e.target.value; renderArena3D(); });
  document.getElementById("arenaSortDirBtn")?.addEventListener("click", () => {
    state.arenaSortDir = state.arenaSortDir === "desc" ? "asc" : "desc";
    renderArena3D();
  });
  document.getElementById("arenaResetBtn")?.addEventListener("click", () => {
    state.arenaEffort = "all";
    state.arenaHw = "all";
    state.arenaModel = "all";
    state.arenaRuntime = "all";
    renderArena3D();
  });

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
