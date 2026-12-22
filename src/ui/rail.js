import { LAYER_DEFS } from '../config/layers.js';
import { state, toggleLayer, setChoropleth, toggleAdminLevel, toggleTerrain3D } from '../state/store.js';
import { pickName, t } from '../i18n/index.js';
import { resetCamera } from '../map/engine.js';
import { showToast } from './topbar.js';
import { toggleBriefing } from './briefing.js';
import { escapeHtml } from '../utils/sanitize.js';

function getLayerCount(id) {
  const s = state.staticData;
  const l = state.live;
  switch (id) {
    case 'dams': return l.dams?.length || 0;
    case 'desalination': return s.water?.desalination?.length || 0;
    case 'waterTransfers': return s.water?.waterTransfers?.length || 0;
    case 'quakes': return l.quakes?.length || 0;
    case 'eonet': return l.eonet?.length || 0;
    case 'solar': return s.energy?.solar?.length || 0;
    case 'wind': return s.energy?.wind?.length || 0;
    case 'pipelines': return (s.energy?.pipelines?.length || 0) + (s.industry?.slurryPipeline?.length || 0);
    case 'mining': return (s.industry?.mining?.length || 0) + (s.energy?.hydrogenZones?.length || 0);
    case 'industry': return s.industry?.hubs?.length || 0;
    case 'ports': return (s.maritime?.ports?.length || 0) + 1;
    case 'rail': return (s.maritime?.rail?.length || 0) + (s.maritime?.expressway?.length || 0);
    case 'airports': return s.maritime?.airports?.length || 0;
    case 'flights': return l.flights?.length || 0;
    case 'cables': return (s.digital?.cables?.length || 0) + (s.digital?.landings?.length || 0);
    case 'hubs2030': return s.hubs2030?.length || 0;
    case 'newsGeo': return (l.news || []).filter((n) => Array.isArray(n.coords)).length;
    case 'agri': return s.agri?.ormva?.length || 0;
    case 'snowpack': return s.agri?.snowPeaks?.length || 0;
    case 'fires': return l.fires?.length || 0;
    case 'fisheries': return (s.blueCyber?.fishingPorts?.length || 0) + (s.blueCyber?.ferries?.length || 0);
    case 'datacenters': return s.blueCyber?.datacenters?.length || 0;
    case 'health': return s.social?.hospitals?.length || 0;
    case 'borders': return (s.social?.borders?.length || 0) + (s.social?.unesco?.length || 0);
    case 'gdelt': return l.gdelt?.length || 0;
    default: return 0;
  }
}

export function initRail() {
  const layersPopover = document.getElementById('layers-popover');
  const btnLayers = document.getElementById('btn-layers');
  const btnClose = document.getElementById('layers-close');
  const btnAdmin = document.getElementById('btn-admin-toggle');
  const btnTerrain = document.getElementById('btn-terrain-3d');
  const btnBriefing = document.getElementById('btn-briefing');
  const btnReset = document.getElementById('btn-reset-cam');
  const btnShare = document.getElementById('btn-share');
  const btnDossier = document.getElementById('btn-dossier-toggle');
  const choroSelect = document.getElementById('choropleth-select');

  // Start with layers panel collapsed on narrow screens
  if (window.innerWidth < 1180) {
    layersPopover?.classList.add('hidden');
    document.body.classList.add('layers-closed');
    btnLayers?.classList.remove('active');
    btnLayers?.setAttribute('aria-pressed', 'false');
  }

  function setLayersOpen(open) {
    layersPopover?.classList.toggle('hidden', !open);
    document.body.classList.toggle('layers-closed', !open);
    btnLayers?.classList.toggle('active', open);
    btnLayers?.setAttribute('aria-pressed', String(open));
  }

  btnLayers?.addEventListener('click', () => setLayersOpen(layersPopover.classList.contains('hidden')));
  btnClose?.addEventListener('click', () => setLayersOpen(false));
  btnAdmin?.addEventListener('click', () => toggleAdminLevel());
  btnTerrain?.addEventListener('click', () => toggleTerrain3D());
  btnBriefing?.addEventListener('click', () => toggleBriefing());
  btnReset?.addEventListener('click', () => resetCamera());

  btnShare?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(t('toast.copied'));
    } catch {
      showToast(window.location.href);
    }
  });

  btnDossier?.addEventListener('click', () => {
    const closed = document.body.classList.toggle('dossier-closed');
    btnDossier.setAttribute('aria-pressed', String(!closed));
  });

  choroSelect?.addEventListener('change', () => setChoropleth(choroSelect.value));

  renderLayersList();
}

export function renderLayersList() {
  const container = document.getElementById('layers-list');
  const badge = document.getElementById('active-layers-badge');
  const adminTxt = document.getElementById('admin-toggle-txt');
  const choroSelect = document.getElementById('choropleth-select');

  if (badge) badge.textContent = String(state.activeLayers.size);
  if (adminTxt) adminTxt.textContent = state.adminLevel === 'provinces' ? '75P' : '12R';
  const btnTerrain = document.getElementById('btn-terrain-3d');
  if (btnTerrain) {
    btnTerrain.classList.toggle('active', state.terrain3d);
    btnTerrain.setAttribute('aria-pressed', String(state.terrain3d));
  }
  if (choroSelect) choroSelect.value = state.choropleth;
  if (!container) return;

  const groups = [
    { id: 'water', title: t('lens.water') },
    { id: 'energy', title: t('lens.energy') },
    { id: 'maritime', title: t('lens.maritime') },
    { id: 'territorial', title: t('lens.territorial') },
  ];

  let html = '';
  for (const g of groups) {
    const list = LAYER_DEFS.filter((l) => l.group === g.id);
    html += `<div class="layer-group-hdr">${escapeHtml(g.title)}</div>`;
    for (const layer of list) {
      const on = state.activeLayers.has(layer.id);
      const cnt = getLayerCount(layer.id);
      html += `
        <button class="layer-row ${on ? 'on' : ''}" type="button" data-layer="${escapeHtml(layer.id)}">
          <span class="layer-row-left">
            <span class="layer-swatch ${layer.geom === 'line' ? 'line' : ''}" style="background:${escapeHtml(layer.color)}"></span>
            <span class="layer-name">${escapeHtml(pickName(layer.label))}</span>
          </span>
          <span class="layer-cnt tabular">${cnt}</span>
        </button>
      `;
    }
  }

  container.innerHTML = html;
  container.querySelectorAll('.layer-row').forEach((btn) => {
    btn.addEventListener('click', () => toggleLayer(btn.dataset.layer));
  });

  // Render quick layer chips for active lens over the map
  const chipsEl = document.getElementById('quick-chips');
  if (chipsEl) {
    const lensLayers = LAYER_DEFS.filter((l) => l.lenses.includes(state.lens));
    chipsEl.innerHTML = lensLayers.map((layer) => {
      const on = state.activeLayers.has(layer.id);
      const cnt = getLayerCount(layer.id);
      return `
        <button class="q-chip ${on ? 'on' : ''}" type="button" data-qlayer="${escapeHtml(layer.id)}">
          <span class="q-chip-dot" style="background:${escapeHtml(layer.color)}"></span>
          <span>${escapeHtml(pickName(layer.label))}</span>
          <span class="layer-cnt tabular">${cnt}</span>
        </button>
      `;
    }).join('');
    chipsEl.querySelectorAll('.q-chip').forEach((btn) => {
      btn.addEventListener('click', () => toggleLayer(btn.dataset.qlayer));
    });
  }
}
