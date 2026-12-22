import { state } from '../state/store.js';
import { t } from '../i18n/index.js';
import { escapeHtml } from '../utils/sanitize.js';

const SCALES = {
  temp: {
    key: 'choro.temp',
    gradient: 'linear-gradient(90deg, #1D4ED8, #0D9488, #D97706, #EA580C, #DC2626)',
    ticks: ['10°', '20°', '30°', '42°+'],
  },
  dust: {
    key: 'choro.dust',
    gradient: 'linear-gradient(90deg, rgba(15,118,110,0.45), rgba(217,119,6,0.7), rgba(234,88,12,0.85), rgba(220,38,38,0.95))',
    ticks: ['0', '25', '80', '180+'],
  },
  population: {
    key: 'choro.pop',
    gradient: 'linear-gradient(90deg, #0F2942, #0F5269, #0D9488, #2DD4BF)',
    ticks: ['0.2M', '1.5M', '4.0M', '7.7M'],
  },
  density: {
    key: 'choro.density',
    gradient: 'linear-gradient(90deg, #0F2942, #1D4ED8, #0D9488, #F59E0B)',
    ticks: ['2', '50', '150', '400+'],
  },
};

export function renderLegend() {
  const el = document.getElementById('map-legend');
  if (!el) return;

  const scale = SCALES[state.choropleth];
  const showDams = state.activeLayers.has('dams');

  if (!scale && !showDams) {
    el.classList.add('hidden');
    return;
  }

  let html = '';
  if (scale) {
    html += `
      <div class="legend-title">${escapeHtml(t(scale.key))}</div>
      <div class="legend-bar" style="background:${scale.gradient}"></div>
      <div class="legend-ticks">${scale.ticks.map((tk) => `<span>${escapeHtml(tk)}</span>`).join('')}</div>
    `;
  }
  if (showDams) {
    html += `
      <div class="legend-dots" style="${scale ? '' : 'margin-top:0;padding-top:0;border-top:none'}">
        <span class="legend-dot-item"><span class="legend-dot" style="background:#EF4444"></span>&lt;25%</span>
        <span class="legend-dot-item"><span class="legend-dot" style="background:#F59E0B"></span>25-50%</span>
        <span class="legend-dot-item"><span class="legend-dot" style="background:#2DD4BF"></span>&gt;50%</span>
      </div>
    `;
  }

  el.innerHTML = html;
  el.classList.remove('hidden');
}
