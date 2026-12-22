import { state } from '../state/store.js';
import { pickName } from '../i18n/index.js';
import { TARGETS_2030, SOVEREIGNTY_CHAINS } from '../config/chains.js';
import { showToast } from './topbar.js';

// Generates a timestamped, executive-ready Strategic Situation Brief in Markdown (.md)
export function exportStrategicBriefMd() {
  const utc = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const dams = state.live.dams || [];
  const fills = dams.map((d) => d.fill).filter((v) => typeof v === 'number');
  const avgFill = fills.length ? `${(fills.reduce((a, b) => a + b, 0) / fills.length).toFixed(1)}%` : 'N/A';

  const dustVals = Object.values(state.live.dust || {}).map((d) => d.dust).filter((v) => typeof v === 'number');
  const peakDust = dustVals.length ? `${Math.round(Math.max(...dustVals))} µg/m³` : 'N/A';

  const waveVals = Object.values(state.live.marine || {}).map((m) => m.wave_height).filter((v) => typeof v === 'number');
  const maxWave = waveVals.length ? `${Math.max(...waveVals).toFixed(1)} m` : 'N/A';

  const fx = state.live.fx;
  const fxLine = fx
    ? `EUR/MAD: **${fx.eurMad?.toFixed(2) ?? '—'}** · USD/MAD: **${fx.usdMad?.toFixed(2) ?? '—'}**`
    : 'FX telemetry unavailable';

  const topAlerts = (state.alerts || []).slice(0, 8);
  const alertsMd = topAlerts.length
    ? topAlerts.map((a) => `- **[${a.badge}]** ${a.title} — ${a.meta} *(Source: ${a.source})*`).join('\n')
    : '- No active physical threshold alerts across verified feeds.';

  const yoyDams = dams
    .filter((d) => typeof d.fill === 'number' && typeof d.prevFill === 'number' && d.prevFill >= 0)
    .map((d) => ({ ...d, delta: Math.round(d.fill - d.prevFill) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 6);

  const yoyMd = yoyDams.length
    ? yoyDams.map((d) => `- **${pickName(d.name)}** (${d.basin}): **${Math.round(d.fill)}%** (${d.delta >= 0 ? '+' : ''}${d.delta} pts YoY · ${d.volume ?? '—'} Mm³)`).join('\n')
    : '- No YoY dam comparison data available.';

  const chainsMd = SOVEREIGNTY_CHAINS.map((c) =>
    `- **${pickName(c.name)}** (${c.tag}): ${c.riskCheck(state)}`
  ).join('\n');

  const targetsMd = TARGETS_2030.map((t) =>
    `- **${pickName(t.label)}:** ${t.current} / ${t.target} ${t.unit} (${Math.round((t.current / t.target) * 100)}%) — ${t.note}`
  ).join('\n');

  const news = (state.live.news || []).slice(0, 6);
  const newsMd = news.length
    ? news.map((n) => `- [${n.title}](${n.link}) — *${n.source}*`).join('\n')
    : '- No live RSS headlines loaded.';

  const healthMd = Object.values(state.health)
    .map((h) => `- ${h.name}: **${h.status.toUpperCase()}**${h.latency ? ` (${h.latency} ms)` : ''}`)
    .join('\n');

  const md = `# MarocMonitor — Strategic Situation Brief

**Generated:** ${utc}  
**Atlas URL:** https://mossawiii.github.io/maroc-monitor/  
**Scope:** Kingdom of Morocco (12 Regions · 75 Provinces · RGPH 2024: 36.83M)

---

## 1. Executive Telemetry Snapshot
- **Average Monitored Dam Fill:** ${avgFill} (${dams.length} dams)
- **Peak Saharan Dust (CAMS):** ${peakDust}
- **Max Strategic Port Swell:** ${maxWave}
- **Seismic Events (30d, M≥2.5):** ${state.live.quakes?.length ?? 0}
- **Airborne Aircraft Over Morocco (OpenSky):** ${state.live.flights?.length ?? 0}
- **Macro FX:** ${fxLine}

## 2. Active Physical Alerts
${alertsMd}

## 3. Sovereignty Chains Status
${chainsMd}

## 4. Hydraulic Recovery (Year-over-Year Dam Deltas)
${yoyMd}

## 5. National Sovereignty Trajectories (Vision 2030)
${targetsMd}

## 6. Morocco Live Wire (RSS)
${newsMd}

## 7. Source Telemetry & Provenance
${healthMd}
`;

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marocmonitor-brief-${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Strategic Brief downloaded (.md)');
}
