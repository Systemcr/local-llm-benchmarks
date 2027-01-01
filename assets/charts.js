// assets/charts.js — Curated Chart.js 4 builders for Local LLM Benchmarks Observatory

const activeCharts = new Map();

export const COLORS = {
  rtx5090: "#38bdf8",
  rtx5090Fill: "rgba(56, 189, 248, 0.22)",
  strata: "#f59e0b",
  strataFill: "rgba(245, 158, 11, 0.22)",
  muse: "#a78bfa",
  museFill: "rgba(167, 139, 250, 0.22)",
  turbo: "#34d399",
  turboFill: "rgba(52, 211, 153, 0.24)",
  danger: "#fb7185",
  dangerFill: "rgba(251, 113, 133, 0.24)",
  muted: "#94a3b8",
  grid: "rgba(148, 163, 184, 0.11)",
  tick: "#94a3b8",
  text: "#f1f5f9"
};

export function seriesColor(item) {
  const rt = (item.runtime || "").toLowerCase();
  const fam = (item.family || "").toLowerCase();
  if (item.hw === "RTX 5090" && (rt.includes("nemochonk") || fam === "nemochonk" || (item.model || "").toLowerCase().includes("nemochonk"))) return "#a855f7";
  if (rt.includes("iq3_s") && (rt.includes("nemochonk") || fam === "nemochonk")) return "#f59e0b";
  if (rt.includes("nemochonk ultra") || (item.model || "").toLowerCase().includes("ultra")) return "#ef4444";
  if (rt.includes("nemochonk") || fam === "nemochonk") return "#fb923c";
  if (rt.includes("llamampere") || rt.includes("ai5")) return "#10b981";
  if (rt.includes("forge")) return "#f472b6";
  if (rt.includes("ud-q5_k_l")) return "#818cf8";
  if (rt.includes("ud-q5_k_m")) return "#22d3ee";
  if (rt.includes("ud-iq4_xs")) return "#a3e635";
  if (rt.includes("unsloth") || rt.includes("ud-q4_k_xl")) return "#facc15";
  if (rt.includes("glimmer-turbo")) return COLORS.turbo;
  if (item.hw === "RTX 3090" && (rt.includes("strata") || fam === "qwen4")) return COLORS.strata;
  if (fam === "muse" || (item.model || "").toLowerCase().includes("muse")) return COLORS.muse;
  return COLORS.rtx5090;
}

export function destroyAllCharts() {
  for (const ch of activeCharts.values()) {
    try { ch.destroy(); } catch (_) {}
  }
  activeCharts.clear();
}

function mountChart(canvasId, config) {
  const el = document.getElementById(canvasId);
  if (!el) return null;
  if (activeCharts.has(canvasId)) {
    activeCharts.get(canvasId).destroy();
  }
  const chart = new Chart(el, config);
  activeCharts.set(canvasId, chart);
  return chart;
}

const baseFont = { family: "'Inter', -apple-system, sans-serif", size: 12 };
const monoFont = { family: "'JetBrains Mono', monospace", size: 11 };

const commonTooltip = {
  backgroundColor: "rgba(15, 23, 42, 0.96)",
  borderColor: "#304261",
  borderWidth: 1,
  titleColor: "#f8fafc",
  bodyColor: "#cbd5e1",
  padding: 11,
  cornerRadius: 8,
  titleFont: { ...baseFont, weight: "700" },
  bodyFont: monoFont
};

// 1. Overview: The Tok/s Paradox (Efficiency Frontier)
export function renderParadoxChart(canvasId, champions, xMode = "tokens") {
  const byCat = {
    "RTX 5090 · Qwen4 / Qwen3.8": { color: COLORS.rtx5090, data: [] },
    "RTX 3090 · Qwen4 Strata": { color: COLORS.strata, data: [] },
    "RTX 3090 · Muse (llama-server)": { color: COLORS.muse, data: [] },
    "RTX 3090 · Muse (glimmer-turbo)": { color: COLORS.turbo, data: [] },
    "RTX 3090 · Muse (glimmer-forge)": { color: "#f472b6", data: [] },
    "RTX 3090 · Muse (glimmer-turbo UD-Q4_K_XL)": { color: "#facc15", data: [] },
    "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-IQ4_XS)": { color: "#a3e635", data: [] },
    "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-Q5_K_M)": { color: "#22d3ee", data: [] },
    "RTX 3090 · Muse (llamAmpere 0.9.6.6 AI5 5.0bpw)": { color: "#10b981", data: [] },
    "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-Q5_K_L)": { color: "#818cf8", data: [] },
    "RTX 3090 · NemoChonk-95B Strata": { color: "#fb923c", data: [] },
    "RTX 5090 · NemoChonk-95B Ultra (Strata)": { color: "#a855f7", data: [] }
  };

  for (const c of champions) {
    const rt = (c.runtime || "").toLowerCase();
    let bucket = "RTX 5090 · Qwen4 / Qwen3.8";
    if ((rt.includes("nemochonk") || (c.family || "").toLowerCase() === "nemochonk") && c.hw === "RTX 5090") bucket = "RTX 5090 · NemoChonk-95B Ultra (Strata)";
    else if (rt.includes("nemochonk") || (c.family || "").toLowerCase() === "nemochonk") bucket = "RTX 3090 · NemoChonk-95B Strata";
    else if (rt.includes("llamampere") || rt.includes("ai5")) bucket = "RTX 3090 · Muse (llamAmpere 0.9.6.6 AI5 5.0bpw)";
    else if (rt.includes("forge")) bucket = "RTX 3090 · Muse (glimmer-forge)";
    else if (rt.includes("ud-q5_k_l")) bucket = "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-Q5_K_L)";
    else if (rt.includes("ud-q5_k_m")) bucket = "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-Q5_K_M)";
    else if (rt.includes("ud-iq4_xs")) bucket = "RTX 3090 · Muse (glimmer-turbo 0.8.0 UD-IQ4_XS)";
    else if (rt.includes("unsloth") || rt.includes("ud-q4_k_xl")) bucket = "RTX 3090 · Muse (glimmer-turbo UD-Q4_K_XL)";
    else if (rt.includes("glimmer-turbo")) bucket = "RTX 3090 · Muse (glimmer-turbo)";
    else if (c.hw === "RTX 3090" && rt.includes("strata")) bucket = "RTX 3090 · Qwen4 Strata";
    else if (c.hw === "RTX 3090") bucket = "RTX 3090 · Muse (llama-server)";

    const defects = c.totalRetries + c.totalClaims + c.failures;
    byCat[bucket].data.push({
      x: xMode === "tokens" ? +(c.avgOut / 1000).toFixed(1) : +c.avgTg.toFixed(1),
      y: +c.avgWall.toFixed(2),
      r: Math.max(7, Math.min(18, 7 + defects * 1.4)),
      meta: c
    });
  }

  const datasets = Object.entries(byCat)
    .filter(([, v]) => v.data.length > 0)
    .map(([label, v]) => ({
      label,
      data: v.data,
      backgroundColor: v.color + "55",
      borderColor: v.color,
      borderWidth: 2,
      hoverBorderWidth: 3
    }));

  return mountChart(canvasId, {
    type: "bubble",
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: { color: COLORS.text, font: baseFont, usePointStyle: true, padding: 14 }
        },
        tooltip: {
          ...commonTooltip,
          callbacks: {
            title: items => items[0]?.raw?.meta?.shortLabel || "",
            label: ctx => {
              const m = ctx.raw.meta;
              return [
                `GPU / Batch: ${m.hw} · Batch ${m.batch}`,
                `Wall Time:   ${m.avgWall.toFixed(2)} min (lower is better)`,
                `Decode:      ${m.avgTg.toFixed(1)} tok/s`,
                `Out Tokens:  ${Math.round(m.avgOut).toLocaleString()} avg`,
                `Defects:     ${m.totalRetries} retries · ${m.totalClaims} claims · ${m.failures} fails`
              ];
            }
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: xMode === "tokens"
              ? "Avg Output Tokens per Run (thousands) — Lower = More Concise"
              : "Avg Decode Speed (tokens/sec) — Notice Higher tok/s ≠ Faster Wall Time!",
            color: COLORS.tick,
            font: baseFont
          },
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        },
        y: {
          title: {
            display: true,
            text: "Avg End-to-End Wall Time (minutes) — Lower is Better",
            color: COLORS.tick,
            font: baseFont
          },
          min: 0,
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        }
      }
    }
  });
}

// 2. Agentic Pipeline: Dot-Strip + Mean Horizontal Chart
export function renderAgenticStripChart(canvasId, groups, metric = "wall_min") {
  const metricCfg = {
    wall_min: { label: "Wall Time (minutes — lower is better)", fmt: v => `${v.toFixed(2)}m`, key: "wall_min", meanKey: "avgWall" },
    tg_tps: { label: "Decode Speed (tokens/sec — higher is better)", fmt: v => `${v.toFixed(1)} t/s`, key: "tg_tps", meanKey: "avgTg" },
    output_tokens: { label: "Output Tokens (lower = more token-efficient)", fmt: v => Math.round(v).toLocaleString(), key: "output_tokens", meanKey: "avgOut" },
    pp_tps: { label: "Prompt Prefill Speed (tokens/sec — higher is better)", fmt: v => `${Math.round(v).toLocaleString()} t/s`, key: "pp_tps", meanKey: "avgPp" }
  }[metric];

  const labels = groups.map(g => g.shortLabel);
  const barData = groups.map(g => g[metricCfg.meanKey]);
  const barColors = groups.map(g => seriesColor(g) + "44");
  const borderColors = groups.map(g => seriesColor(g));

  // Individual ticker points overlaid on each row
  const tickerColors = { ANT: "#f8fafc", GOOGL: "#fde047", NVDA: "#67e8f9", "NA.TO": "#fda4af" };
  const byTicker = {};
  groups.forEach((g, idx) => {
    for (const r of g.runs) {
      const val = r[metricCfg.key];
      if (val == null) continue;
      if (!byTicker[r.ticker]) byTicker[r.ticker] = [];
      byTicker[r.ticker].push({ x: val, y: labels[idx], run: r });
    }
  });

  const scatterDatasets = Object.entries(byTicker).map(([ticker, pts]) => ({
    type: "scatter",
    label: `Ticker: ${ticker}`,
    data: pts,
    backgroundColor: tickerColors[ticker] || "#e2e8f0",
    borderColor: "#090d16",
    borderWidth: 1.5,
    pointRadius: 5,
    pointHoverRadius: 7,
    order: 0
  }));

  return mountChart(canvasId, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          type: "bar",
          label: "Group Mean",
          data: barData,
          backgroundColor: barColors,
          borderColor: borderColors,
          borderWidth: 1.5,
          borderRadius: 4,
          barPercentage: 0.65,
          order: 1
        },
        ...scatterDatasets
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: { color: COLORS.text, font: baseFont, usePointStyle: true, padding: 12 }
        },
        tooltip: {
          ...commonTooltip,
          callbacks: {
            label: ctx => {
              if (ctx.raw && ctx.raw.run) {
                const r = ctx.raw.run;
                return `${r.ticker} (Batch ${r.batch}): ${metricCfg.fmt(ctx.raw.x)} · ${r.outcome}`;
              }
              return `Mean: ${metricCfg.fmt(ctx.parsed.x)}`;
            }
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: metricCfg.label, color: COLORS.tick, font: baseFont },
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        },
        y: {
          grid: { display: false },
          ticks: { color: COLORS.text, font: { ...baseFont, size: 11.5 } }
        }
      }
    }
  });
}

// 3. Agentic Pipeline: Reliability & Defect Breakdown
export function renderReliabilityChart(canvasId, groups) {
  const labels = groups.map(g => g.shortLabel);
  return mountChart(canvasId, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Format Retries",
          data: groups.map(g => g.totalRetries),
          backgroundColor: "rgba(245, 158, 11, 0.72)",
          borderColor: "#f59e0b",
          borderWidth: 1,
          borderRadius: 3
        },
        {
          label: "Unsupported Claims Flagged",
          data: groups.map(g => g.totalClaims),
          backgroundColor: "rgba(251, 113, 133, 0.78)",
          borderColor: "#fb7185",
          borderWidth: 1,
          borderRadius: 3
        },
        {
          label: "Hard Failures (Overflow / Crash)",
          data: groups.map(g => g.failures),
          backgroundColor: "rgba(239, 68, 68, 0.92)",
          borderColor: "#ef4444",
          borderWidth: 1,
          borderRadius: 3
        }
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: { color: COLORS.text, font: baseFont, usePointStyle: true }
        },
        tooltip: commonTooltip
      },
      scales: {
        x: {
          stacked: true,
          title: { display: true, text: "Total Model / Runtime Defects Across 3 Tickers (0 = Perfect)", color: COLORS.tick, font: baseFont },
          grid: { color: COLORS.grid },
          ticks: { stepSize: 1, color: COLORS.tick, font: monoFont }
        },
        y: {
          stacked: true,
          grid: { display: false },
          ticks: { color: COLORS.text, font: { ...baseFont, size: 11.5 } }
        }
      }
    }
  });
}

// 4. Scaling: MTP Speculative Decoding Ablation (RTX 5090, D -> G -> F -> H)
export function renderMtpAblationChart(canvasId, runs) {
  const quants = ["Q4_K_S", "Q4_K_M", "Q4_K_XL", "Q5_K_S", "Q5_K_M", "Q5_K_XL"];
  const stages = [
    { batch: "D", label: "Baseline (No MTP · Batch D)", color: "#64748b" },
    { batch: "G", label: "MTP n=1 (Batch G)", color: "#38bdf8" },
    { batch: "F", label: "MTP n=2 (Batch F)", color: "#a78bfa" },
    { batch: "H", label: "Dec 7 Official MTP n=2 (Batch H)", color: "#34d399" }
  ];

  const datasets = stages.map(s => ({
    label: s.label,
    data: quants.map(q => {
      const sub = runs.filter(r => r.batch === s.batch && r.quant === q && r.tg_tps != null);
      return sub.length ? +(sub.reduce((a, b) => a + b.tg_tps, 0) / sub.length).toFixed(1) : null;
    }),
    backgroundColor: s.color + "aa",
    borderColor: s.color,
    borderWidth: 1.5,
    borderRadius: 4
  }));

  return mountChart(canvasId, {
    type: "bar",
    data: { labels: quants, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
        tooltip: {
          ...commonTooltip,
          callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y} t/s` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: COLORS.text, font: monoFont } },
        y: {
          title: { display: true, text: "Avg Decode Speed (tok/s)", color: COLORS.tick, font: baseFont },
          min: 120,
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        }
      }
    }
  });
}

// 5. Scaling: Muse-Glimmer 3090 Optimization Timeline (M -> X)
export function renderMuseEvolutionChart(canvasId, runs) {
  const order = ["M", "N", "O", "P", "Q", "R", "S", "V", "W", "X"];
  const shortNames = {
    M: "M (128K/16K)",
    N: "N (96K q8)",
    O: "O (DFlash*)",
    P: "P (64K base)",
    Q: "Q (942c)",
    R: "R (OptA 417c)",
    S: "S (384K unl)",
    V: "V (b13548 #1)",
    W: "W (b13548 #2)",
    X: "X (turbo 1M)"
  };

  const walls = [];
  const defects = [];
  for (const b of order) {
    const sub = runs.filter(r => r.batch === b);
    const w = sub.reduce((a, r) => a + (r.wall_min || 0), 0) / (sub.length || 1);
    const d = sub.reduce((a, r) => a + (r.format_retries || 0) + (r.claims_flagged || 0) + (r.outcome_class === "failed" ? 1 : 0), 0);
    walls.push(+w.toFixed(2));
    defects.push(d);
  }

  return mountChart(canvasId, {
    type: "bar",
    data: {
      labels: order.map(b => shortNames[b]),
      datasets: [
        {
          type: "line",
          label: "Avg Wall Time (min)",
          data: walls,
          borderColor: COLORS.turbo,
          backgroundColor: COLORS.turbo,
          borderWidth: 2.5,
          tension: 0.25,
          pointRadius: 5,
          yAxisID: "y"
        },
        {
          type: "bar",
          label: "Total Defects (Retries + Claims + Fails)",
          data: defects,
          backgroundColor: "rgba(251, 113, 133, 0.45)",
          borderColor: COLORS.danger,
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: "y1"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
        tooltip: commonTooltip
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: COLORS.tick, font: monoFont, maxRotation: 35 } },
        y: {
          position: "left",
          min: 0,
          max: 10,
          title: { display: true, text: "Avg Wall Time (min)", color: COLORS.turbo, font: baseFont },
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.turbo, font: monoFont }
        },
        y1: {
          position: "right",
          min: 0,
          suggestedMax: 8,
          title: { display: true, text: "Defects (count)", color: COLORS.danger, font: baseFont },
          grid: { drawOnChartArea: false },
          ticks: { stepSize: 1, color: COLORS.danger, font: monoFont }
        }
      }
    }
  });
}

// 6. Scaling: Reasoning Effort Tax (off vs low vs high on RTX 5090)
export function renderEffortTaxChart(canvasId, runs) {
  const models = ["Qwen4 Q4_K_S", "Qwen4 Q5_K_XL", "Qwen3.8 Q6_K_M"];
  const configs = [
    { label: "Reasoning OFF (Batch E, 96K)", batch: "E", color: "#34d399" },
    { label: "Reasoning LOW (Batch D, 96K)", batch: "D", color: "#38bdf8" },
    { label: "Template Default HIGH/XHIGH (Batch A, 128K)", batch: "A", color: "#fb7185" }
  ];

  const datasets = configs.map(c => ({
    label: c.label,
    data: models.map(m => {
      const sub = runs.filter(r => r.batch === c.batch && r.model === m);
      return sub.length ? +(sub.reduce((a, r) => a + r.wall_min, 0) / sub.length).toFixed(2) : null;
    }),
    backgroundColor: c.color + "99",
    borderColor: c.color,
    borderWidth: 1.5,
    borderRadius: 4
  }));

  return mountChart(canvasId, {
    type: "bar",
    data: { labels: models, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
        tooltip: {
          ...commonTooltip,
          callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y} min` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: COLORS.text, font: baseFont } },
        y: {
          title: { display: true, text: "Avg Wall Time (minutes)", color: COLORS.tick, font: baseFont },
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        }
      }
    }
  });
}

// 7. Scaling: llama-bench Context Depth (32K -> 96K, RTX 5090)
export function renderLlamaBenchCharts(tgCanvasId, ppCanvasId, rows) {
  const depths = [32768, 65536, 98304];
  const depthLabels = ["32K (32,768)", "64K (65,536)", "96K (98,304)"];
  const models = [
    { label: "Qwen3.6-35B-A3B UD-Q5_K_S", short: "Qwen3.6-35B-A3B (MoE · Q5_K_S)", color: "#34d399" },
    { label: "Qwen4-35B-A3B UD-Q4_K_S", short: "Qwen4-35B-A3B (MoE · Q4_K_S)", color: "#38bdf8" },
    { label: "Qwen3.8-27B UD-Q6_K_M", short: "Qwen3.8-27B (Dense · Q6_K_M)", color: "#fb7185" }
  ];

  const makeCfg = (testType, yLabel) => ({
    type: "line",
    data: {
      labels: depthLabels,
      datasets: models.map(m => {
        const pts = depths.map(d => rows.find(r => r.label === m.label && r.depth === d && r.test === testType));
        return {
          label: m.short,
          data: pts.map(p => p ? p.avg_ts : null),
          stddevs: pts.map(p => p ? p.stddev_ts : 0),
          borderColor: m.color,
          backgroundColor: m.color + "33",
          borderWidth: 2.5,
          pointRadius: 5,
          tension: 0.2
        };
      })
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
        tooltip: {
          ...commonTooltip,
          callbacks: {
            label: ctx => {
              const sd = ctx.dataset.stddevs?.[ctx.dataIndex] ?? 0;
              return `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)} ± ${sd.toFixed(2)} t/s`;
            }
          }
        }
      },
      scales: {
        x: { grid: { color: COLORS.grid }, ticks: { color: COLORS.text, font: monoFont } },
        y: {
          title: { display: true, text: yLabel, color: COLORS.tick, font: baseFont },
          min: 0,
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        }
      }
    }
  });

  mountChart(tgCanvasId, makeCfg("tg128", "Token Generation tg128 (tok/s)"));
  mountChart(ppCanvasId, makeCfg("pp512", "Prompt Processing pp512 (tok/s)"));
}

// 8. 3D Code-Gen Arena Charts
export function renderArenaCharts(speedCanvasId, wallCanvasId, suite, items) {
  const effortOrder = ["off", "low", "medium", "high", "xhigh"];

  if (suite === "voxel" || suite === "thoroughbench") {
    const efforts = ["low", "medium", "high", "xhigh"];
    const runtimes = [...new Set(items.map(i => i.runtime))];
    const rtColor = rt => {
      const l = (rt || "").toLowerCase();
      if (l.includes("nemochonk ultra")) return "#ef4444";
      if (l.includes("nemochonk")) return "#fb923c";
      if (l.includes("glimmer-turbo 0.8.0 (ud-q5_k_l)")) return "#818cf8";
      if (l.includes("glimmer-turbo 0.8.0 (ud-q5_k_m)")) return "#22d3ee";
      if (l.includes("glimmer-turbo 0.8.0 (ud-iq4_xs)")) return "#a3e635";
      if (l.includes("glimmer-turbo 0.7.5 (ud-q4_k_xl)")) return "#fde047";
      if (l.includes("glimmer-turbo 0.7.5")) return "#2dd4bf";
      if (l.includes("forge 0.2.5 (int4)")) return "#c084fc";
      if (l.includes("forge 0.2.5")) return "#e879f9";
      if (l.includes("unsloth")) return "#facc15";
      if (l.includes("forge")) return "#f472b6";
      if (l.includes("turbo")) return COLORS.turbo;
      if (l.includes("strata")) return COLORS.strata;
      return COLORS.muse;
    };

    const buildBar = (field, yLabel) => ({
      type: "bar",
      data: {
        labels: efforts.map(e => e.toUpperCase()),
        datasets: runtimes.map(rt => ({
          label: rt,
          data: efforts.map(e => {
            const match = items.find(i => i.runtime === rt && i.effort === e);
            return match ? match[field] : null;
          }),
          backgroundColor: rtColor(rt) + "aa",
          borderColor: rtColor(rt),
          borderWidth: 1.5,
          borderRadius: 4
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
          tooltip: commonTooltip
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: COLORS.text, font: monoFont } },
          y: {
            title: { display: true, text: yLabel, color: COLORS.tick, font: baseFont },
            min: 0,
            grid: { color: COLORS.grid },
            ticks: { color: COLORS.tick, font: monoFont }
          }
        }
      }
    });

    // For ThoroughBench, Hermes doesn't have tg_tps, so show Tokens instead of missing speed
    if (suite === "thoroughbench") {
      mountChart(speedCanvasId, buildBar("tokens", "Total Tokens Generated"));
    } else {
      mountChart(speedCanvasId, buildBar("tg_tps", "Decode Speed (tok/s — higher is better)"));
    }
    mountChart(wallCanvasId, buildBar("wall_s", "Wall Time (seconds — lower is better)"));
    return;
  }

  // Horse Frontier: compare key models across efforts (include all when filtered down)
  const validItems = items.filter(i => i.valid_html && i.effort !== "on (no levels)");
  const allModels = [...new Set(validItems.map(i => i.model))];
  const models = allModels.length > 3
    ? allModels.filter(m => !m.includes("Qwen3.8") && m !== "Qwen4 Q6_K_XL")
    : allModels;
  const palette = {
    "Qwen4-35B-A3B (Strata 0.1.94 + MTP UD3.5 Q4_K_XL)": "#f59e0b",
    "Qwen4-35B-A3B (Strata 0.1.94 + MTP UD3.5 Q6_K_XL)": "#38bdf8",
    "NemoChonk-Nano-95B-A7B Ultra": "#ef4444",
    "NemoChonk-Nano-95B-A7B Compact": "#fb923c",
    "Muse-Glimmer-1.5-30B (glimmer-turbo)": COLORS.turbo,
    "Muse-Glimmer-1.5-30B (glimmer-turbo 0.7.5 INT4)": "#2dd4bf",
    "Muse-Glimmer-1.5-30B (glimmer-turbo 0.8.0 UD-Q5_K_L)": "#818cf8",
    "Muse-Glimmer-1.5-30B (glimmer-turbo 0.8.0 UD-Q5_K_M)": "#22d3ee",
    "Muse-Glimmer-1.5-30B (glimmer-turbo 0.8.0 UD-IQ4_XS)": "#a3e635",
    "Muse-Glimmer-1.5-30B (glimmer-turbo 0.7.5 UD-Q4_K_XL)": "#fde047",
    "Muse-Glimmer-1.5-30B (glimmer-forge)": "#f472b6",
    "Muse-Glimmer-1.5-30B (Forge 0.2.5 Unsloth+LoRA)": "#e879f9",
    "Muse-Glimmer-1.5-30B (Forge 0.2.5 INT4)": "#c084fc",
    "Muse-Glimmer-1.5-30B": COLORS.muse,
    "Qwen4 Strata IQ3_S": COLORS.strata,
    "Qwen4 Q4_K_S": COLORS.rtx5090,
    "Qwen4 Q5_K_XL": "#60a5fa",
    "Qwen3.6 Q5_K_S": "#cbd5e1"
  };

  const makeLine = (field, yLabel) => ({
    type: "line",
    data: {
      labels: effortOrder.map(e => e.toUpperCase()),
      datasets: models.map(m => ({
        label: m,
        data: effortOrder.map(e => {
          const hit = validItems.find(i => i.model === m && i.effort === e);
          return hit ? hit[field] : null;
        }),
        borderColor: palette[m] || COLORS.rtx5090,
        backgroundColor: (palette[m] || COLORS.rtx5090) + "33",
        borderWidth: 2.2,
        pointRadius: 4.5,
        spanGaps: true,
        tension: 0.2
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { color: COLORS.text, font: baseFont, usePointStyle: true } },
        tooltip: commonTooltip
      },
      scales: {
        x: { grid: { color: COLORS.grid }, ticks: { color: COLORS.text, font: monoFont } },
        y: {
          title: { display: true, text: yLabel, color: COLORS.tick, font: baseFont },
          min: 0,
          grid: { color: COLORS.grid },
          ticks: { color: COLORS.tick, font: monoFont }
        }
      }
    }
  });

  mountChart(speedCanvasId, makeLine("tg_tps", "Decode Speed (tok/s)"));
  mountChart(wallCanvasId, makeLine("wall_s", "Wall Time (seconds — lower is better)"));
}
