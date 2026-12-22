import { state } from '../state/store.js';
import { t, fmtNum } from '../i18n/index.js';
import { showToast } from './topbar.js';

// Generates a publication-ready 1200x630 PNG Intelligence Snapshot Card
export function exportIntelCard() {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const isDark = state.theme === 'dark';
  const bg = isDark ? '#09131D' : '#F4F6F8';
  const card = isDark ? '#101D2B' : '#FFFFFF';
  const ink = isDark ? '#EDF4F8' : '#0C1A24';
  const muted = isDark ? '#839BB0' : '#5C7080';
  const accent = isDark ? '#2DD4BF' : '#0B5361';
  const signal = isDark ? '#F59E0B' : '#C26D1F';
  const border = isDark ? '#1F3448' : '#D5DFE8';

  // Background & subtle grid
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = isDark ? 'rgba(45,212,191,0.06)' : 'rgba(11,83,97,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 6);

  // Header
  ctx.fillStyle = accent;
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  const kicker = state.selected ? `MAROCMONITOR · ${state.selected.type.toUpperCase()} BRIEF` : 'MAROCMONITOR · NATIONAL INTELLIGENCE BRIEF';
  ctx.fillText(kicker, 56, 68);

  ctx.fillStyle = ink;
  ctx.font = '600 48px Georgia, serif';
  const title = state.selected ? state.selected.name : 'Kingdom of Morocco';
  ctx.fillText(title.slice(0, 38), 56, 128);

  const utc = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  ctx.fillStyle = muted;
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText(`SNAPSHOT: ${utc}   ·   LENS: ${state.lens.toUpperCase()}`, 56, 162);

  // 4 KPI Cards
  const dams = state.live.dams || [];
  const fills = dams.map((d) => d.fill).filter((v) => v !== null);
  const avgFill = fills.length ? `${(fills.reduce((a, b) => a + b, 0) / fills.length).toFixed(1)}%` : '—';
  const dustVals = Object.values(state.live.dust || {}).map((d) => d.dust).filter((v) => v !== undefined);
  const peakDust = dustVals.length ? `${Math.round(Math.max(...dustVals))} µg/m³` : '—';
  const waveVals = Object.values(state.live.marine || {}).map((m) => m.wave_height).filter((v) => v !== undefined);
  const maxWave = waveVals.length ? `${Math.max(...waveVals).toFixed(1)} m` : '—';

  const kpis = [
    { lbl: 'RGPH 2024 POP.', val: '36.83M', sub: '12 Regions · 75 Provinces' },
    { lbl: 'AVG DAM FILL', val: avgFill, sub: `${dams.length} Monitored Dams` },
    { lbl: 'PEAK SAHARAN DUST', val: peakDust, sub: 'Copernicus CAMS Live' },
    { lbl: 'MAX PORT SWELL', val: maxWave, sub: 'Strait & Atlantic Ports' },
  ];

  kpis.forEach((k, i) => {
    const x = 56 + i * 276;
    const y = 200;
    ctx.fillStyle = card;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, 256, 126);
    ctx.strokeRect(x, y, 256, 126);

    ctx.fillStyle = muted;
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.fillText(k.lbl, x + 18, y + 32);

    ctx.fillStyle = ink;
    ctx.font = '700 34px "IBM Plex Mono", monospace';
    ctx.fillText(k.val, x + 18, y + 80);

    ctx.fillStyle = muted;
    ctx.font = '400 13px sans-serif';
    ctx.fillText(k.sub, x + 18, y + 108);
  });

  // Top Live Alerts section
  ctx.fillStyle = signal;
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText('ACTIVE PHYSICAL SIGNALS', 56, 376);

  const topAlerts = (state.alerts || []).slice(0, 3);
  if (topAlerts.length) {
    topAlerts.forEach((a, i) => {
      const y = 396 + i * 54;
      ctx.fillStyle = card;
      ctx.strokeStyle = border;
      ctx.fillRect(56, y, 1088, 44);
      ctx.strokeRect(56, y, 1088, 44);
      ctx.fillStyle = a.severity === 'crit' ? '#F87171' : signal;
      ctx.fillRect(56, y, 5, 44);

      ctx.fillStyle = ink;
      ctx.font = '600 15px sans-serif';
      ctx.fillText(`[${a.badge}]  ${a.title}  —  ${a.meta}`, 76, y + 27);
    });
  } else {
    ctx.fillStyle = muted;
    ctx.font = '400 15px sans-serif';
    ctx.fillText('All verified live feeds within nominal physical thresholds.', 56, 424);
  }

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('SOURCES: MoroccoAPI (Maadialna/ABHT) · Open-Meteo (Weather/CAMS/Marine/GloFAS) · USGS CDN · NASA EONET · RGPH 2024', 56, 594);
  ctx.fillStyle = accent;
  ctx.fillText('mossawiii.github.io/maroc-monitor', 880, 594);

  const link = document.createElement('a');
  link.download = `marocmonitor-${(state.selected?.id || 'national').toLowerCase()}-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast(t('toast.exported'));
}
