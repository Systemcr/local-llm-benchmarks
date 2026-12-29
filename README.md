# Local LLM Benchmarks Observatory (RTX 5090 & RTX 3090)

**Live Dashboard:** https://systemcr.github.io/local-llm-benchmarks/

A controlled, multi-GPU local LLM benchmark observatory spanning **231 verified runs** across **RTX 5090 (32 GB)** and **RTX 3090 (24 GB)**, comparing **Qwen4-35B-A3B**, **Muse-Glimmer-1.5-30B**, **Qwen3.8-27B**, and **Qwen3.6-35B-A3B** across `llama.cpp`, `Strata`, `glimmer-turbo`, and `Hermes Agent`.

> Replaces the earlier [`rtx5090-qwen4-benchmarks`](https://github.com/Systemcr/rtx5090-qwen4-benchmarks) repository, whose name no longer reflected the multi-GPU, multi-model scope.

---

## Key Findings

1. **The Tok/s Paradox (Token Efficiency Beats Raw Speed in Agentic Pipelines):**
   On an RTX 3090, `Muse-Glimmer-1.5-30B` (`glimmer-turbo-win b68`, Batch `X`, 1M ctx) completes the TradingAgents-Lab pipeline in **3.99 min avg** (0 format retries, 21.1K output tokens) — **2.1× faster in wall time** than `Qwen4 Q4_K_XL` on an RTX 5090 (**8.51 min**, 95.6K output tokens, Batch `H`) despite 5× lower raw decode tok/s (`41.5` vs `211.6 t/s`).
2. **Zero-Defect Reliability on 24 GB VRAM:**
   `Muse-Glimmer-1.5-30B` (`llama-server b13548`, Batches `V` & `W`, 384K ctx, Option A 417c prompt) achieved **0 format retries and 0 unsupported financial claims** across 6 consecutive runs (`6.70–7.00 min avg`).
3. **24 GB MoE Runtime Engineering (`Strata` & `glimmer-turbo`):**
   - `Qwen4 Strata Q4_K_S` on RTX 3090 sustains **230–231 t/s** and finishes TradingAgents in **7.58 min avg**, outpacing RTX 5090 `llama.cpp` MTP (`8.51 min`).
   - `glimmer-turbo v0.6.0` accelerates Muse 3D code generation on RTX 3090 by **+75.8% to +110.5%** over stock `llama-server` (peaking at **343.9 t/s** on ThoroughBench Low and **341.7 t/s** on Voxel Castle Low).
4. **MTP Speculative Decoding Scales Cleanly on RTX 5090:**
   Across 6 controlled Qwen4 quants (`ANT / GOOGL / NVDA`), MTP lifts average decode throughput from **162.1 t/s** (Batch `D`) → **184.5 t/s** (`n=1`, +13.8%) → **194.5 t/s** (`n=2`, +20.0%) → **208.5 t/s** (`Dec 7 Official n=2`, +28.6%), cutting wall time from `10.9m` to `8.0m`.

---

## Repository Structure

```text
local-llm-benchmarks/
├── index.html                  # Main SPA dashboard
├── dataset.json                # Unified benchmark dataset (453 records)
├── assets/                     # SPA logic, Chart.js builders, styles
│   ├── app.js
│   ├── charts.js
│   └── styles.css
├── demos/                      # Interactive 3D WebGL HTML outputs by suite
│   ├── horse/                  # Horse Frontier 3D
│   ├── thoroughbench_horse/    # ThoroughBench Realistic Horse
│   └── voxel_castle/           # Voxel Fantasy Castle 3D
├── previews/                   # Preview screenshots grouped by suite
│   ├── horse/
│   ├── thoroughbench_horse/
│   └── voxel_castle/
└── reports/                    # Standalone comparison reports
    └── muse_3090_compare.html
```

---

## Dataset Inventory (`dataset.json`)

| Suite | Records | Hardware & Scope |
| :--- | :---: | :--- |
| **TradingAgents-Lab Pipeline** | **166** | Batches `A`–`H` on RTX 5090 (124) · Batches `K`–`L`, `T`–`U` Strata on RTX 3090 (12) · Batches `M`–`S`, `V`–`X` Muse on RTX 3090 (30) |
| **Horse Frontier 3D** | **31** | 19 on RTX 5090 · 4 Strata IQ3_S + 4 Muse `llama-server` + 4 Muse `glimmer-turbo v0.6.0` on RTX 3090 |
| **ThoroughBench Realistic Horse** | **8** | RTX 3090 Muse-Glimmer-1.5-30B (`glimmer-turbo v0.6.0` vs Hermes Agent `llama-server b13494`) |
| **Voxel Fantasy Castle 3D** | **8** | RTX 3090 Muse-Glimmer-1.5-30B (`glimmer-turbo v0.6.0` vs stock `llama-server`, 64K max) |
| **`llama-bench` Context Scaling** | **18** | RTX 5090 (`32K / 64K / 96K`, `pp512` & `tg128`, 3 reps ± stddev) |
| **Total** | **231** | Unified in [`dataset.json`](dataset.json) |

---

## Methodology Highlights

- **No discredited heuristic scores:** The early Batch `A` 0–100% quality score (which counted report length/keywords and passed 200/200 random dollar amounts) is excluded from all charts.
- **Harness vs. model separation:** `REVIEW: no portfolio supplied` is triggered on every directional call because the test harness supplies no portfolio; it is separated from true model/runtime defects (`unsupported-figure flag`, `format_retries`, `context overflow`, `exit=1`).
- **Transparent variance:** Small-sample (`n=3`) agentic comparisons plot individual ticker runs (`ANT`, `GOOGL`, `NVDA`) alongside group means.
