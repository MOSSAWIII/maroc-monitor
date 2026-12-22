import { state, subscribe, setLens, setSelected, setChoropleth } from './state/store.js';
import { initI18n } from './i18n/index.js';
import { loadStaticDatasets, ensureProvincesGeo, refreshAllLiveFeeds } from './services/feeds.js';
import { initMap, syncMapData, syncLayerVisibility, syncThemeBasemap, syncTerrain3D, syncInfluenceRings, getMap, MOROCCO_DEFAULT_VIEW } from './map/engine.js';
import { initTopbar, syncTopbar } from './ui/topbar.js';
import { initRail, renderLayersList } from './ui/rail.js';
import { initDossier, renderDossier } from './ui/dossier.js';
import { initHealthModal, renderHealthModal } from './ui/health-modal.js';
import { initBriefingControls, stopBriefing } from './ui/briefing.js';
import { renderLegend } from './ui/legend.js';

function readUrlState() {
  const p = new URLSearchParams(window.location.search);
  if (p.get('lens')) setLens(p.get('lens'));
  if (p.get('choro')) setChoropleth(p.get('choro'));
  if (p.get('admin') === 'provinces' || p.get('admin') === 'regions') state.adminLevel = p.get('admin');
  const lat = parseFloat(p.get('lat'));
  const lng = parseFloat(p.get('lng'));
  const z = parseFloat(p.get('z'));
  return {
    center: (!Number.isNaN(lng) && !Number.isNaN(lat)) ? [lng, lat] : MOROCCO_DEFAULT_VIEW.center,
    zoom: !Number.isNaN(z) ? z : MOROCCO_DEFAULT_VIEW.zoom,
  };
}

let urlTimer = null;
function writeUrlNow() {
  const map = getMap();
  const p = new URLSearchParams();
  p.set('lens', state.lens);
  p.set('admin', state.adminLevel);
  if (state.choropleth !== 'none') p.set('choro', state.choropleth);
  p.set('theme', state.theme);
  p.set('lang', state.lang);
  if (map) {
    const c = map.getCenter();
    p.set('lat', c.lat.toFixed(2));
    p.set('lng', c.lng.toFixed(2));
    p.set('z', map.getZoom().toFixed(2));
  }
  const nextUrl = `${window.location.pathname}?${p.toString()}`;
  window.history.replaceState(null, '', nextUrl);
}

function syncUrlState(immediate = false) {
  clearTimeout(urlTimer);
  if (immediate) {
    writeUrlNow();
    return;
  }
  urlTimer = setTimeout(writeUrlNow, 250);
}

function bindKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
      e.preventDefault();
      document.getElementById('search-input')?.focus();
    } else if (e.key === 'Escape') {
      const healthModal = document.getElementById('health-modal');
      const searchRes = document.getElementById('search-results');
      if (healthModal && !healthModal.classList.contains('hidden')) {
        healthModal.classList.add('hidden');
      } else if (searchRes && searchRes.classList.contains('open')) {
        searchRes.classList.remove('open');
      } else if (state.briefingActive) {
        stopBriefing();
      } else if (state.selected) {
        setSelected(null);
      }
    }
  });
}

async function bootstrap() {
  await initI18n(state.lang);
  const initialView = readUrlState();

  initTopbar();
  initRail();
  initDossier();
  initHealthModal();
  initBriefingControls();
  renderLegend();
  bindKeyboardShortcuts();

  // Load static Morocco territory & 8 strategic pillars first (instant offline-proof render)
  await loadStaticDatasets();
  if (state.adminLevel === 'provinces') ensureProvincesGeo();

  // Initialize MapLibre GL JS
  const map = initMap(initialView);
  map.on('moveend', () => syncUrlState(false));

  // Subscribe UI & Map to reactive state updates
  subscribe((topic) => {
    if (topic === 'admin' && state.adminLevel === 'provinces') ensureProvincesGeo();
    if (topic === 'selection' && state.selected?.type === 'province') ensureProvincesGeo();
    syncTopbar();
    renderLayersList();
    renderDossier();
    renderHealthModal();
    renderLegend();
    if (topic === 'theme') syncThemeBasemap();
    if (topic === 'terrain') syncTerrain3D();
    if (topic === 'selection') syncInfluenceRings();
    if (['static', 'live', 'choropleth', 'admin', 'lens', 'lang'].includes(topic)) syncMapData();
    if (['layers', 'lens', 'static'].includes(topic)) syncLayerVisibility();
    syncUrlState(['lens', 'lang', 'theme', 'admin', 'choropleth'].includes(topic));
  });

  // Stream all 8 live CORS APIs in parallel
  refreshAllLiveFeeds();
}

bootstrap().catch((err) => console.error('[MarocMonitor bootstrap failed]', err));
