import { LENS_CONFIG } from '../config/layers.js';

const listeners = new Set();

export const state = {
  lens: 'water',
  activeLayers: new Set(LENS_CONFIG.water.layers),
  choropleth: LENS_CONFIG.water.defaultChoropleth,
  adminLevel: LENS_CONFIG.water.defaultAdmin, // 'regions' | 'provinces'
  terrain3d: false,
  theme: document.documentElement.getAttribute('data-theme') || 'dark',
  lang: document.documentElement.getAttribute('lang') || 'en',
  selected: null, // { type, id, name, regionCode, coords, data }
  staticData: {
    regionsGeo: null,
    provincesGeo: null,
    regionsMeta: [],
    damCoords: {},
    water: null,
    energy: null,
    industry: null,
    maritime: null,
    digital: null,
    hubs2030: null,
    agri: null,
    social: null,
    blueCyber: null,
    finance: null,
  },
  live: {
    dams: [],
    weather: {},      // keyed by region code MA-01..MA-12
    weatherDaily: {}, // 7-day sparkline arrays keyed by region code
    dust: {},         // keyed by region code
    marine: {},       // keyed by port id
    flood: {},        // keyed by basin id
    agriSoil: {},     // keyed by ormva id
    snowpack: {},     // keyed by snow peak id
    quakes: [],
    eonet: [],
    fx: null,
    news: [],
    flights: [],
    gdelt: [],
    fires: [],
    internetHealth: null,
    history: [],
    macro: null,
  },
  health: {
    dams: { name: 'MoroccoAPI Dams', status: 'loading', latency: null, updatedAt: null, source: 'moroccoapi.dev' },
    weather: { name: 'Open-Meteo Weather', status: 'loading', latency: null, updatedAt: null, source: 'open-meteo.com' },
    dust: { name: 'Open-Meteo CAMS Dust/AQI', status: 'loading', latency: null, updatedAt: null, source: 'air-quality-api.open-meteo.com' },
    marine: { name: 'Open-Meteo Marine', status: 'loading', latency: null, updatedAt: null, source: 'marine-api.open-meteo.com' },
    flood: { name: 'Open-Meteo GloFAS Flood', status: 'loading', latency: null, updatedAt: null, source: 'flood-api.open-meteo.com' },
    quakes: { name: 'USGS Seismic CDN', status: 'loading', latency: null, updatedAt: null, source: 'earthquake.usgs.gov' },
    eonet: { name: 'NASA EONET v3 Hazards', status: 'loading', latency: null, updatedAt: null, source: 'eonet.gsfc.nasa.gov' },
    fx: { name: 'Open ER API (MAD FX)', status: 'loading', latency: null, updatedAt: null, source: 'open.er-api.com' },
  },
  alerts: [],
  briefingActive: false,
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit(topic = 'all') {
  listeners.forEach((fn) => {
    try { fn(topic, state); } catch (err) { console.error('[store listener]', err); }
  });
}

export function setLens(lens) {
  if (!LENS_CONFIG[lens]) return;
  state.lens = lens;
  state.activeLayers = new Set(LENS_CONFIG[lens].layers);
  state.choropleth = LENS_CONFIG[lens].defaultChoropleth;
  state.adminLevel = LENS_CONFIG[lens].defaultAdmin;
  emit('lens');
}

export function toggleLayer(layerId) {
  if (state.activeLayers.has(layerId)) state.activeLayers.delete(layerId);
  else state.activeLayers.add(layerId);
  emit('layers');
}

export function setChoropleth(metric) {
  state.choropleth = metric;
  emit('choropleth');
}

export function toggleAdminLevel() {
  state.adminLevel = state.adminLevel === 'regions' ? 'provinces' : 'regions';
  emit('admin');
}

export function toggleTerrain3D() {
  state.terrain3d = !state.terrain3d;
  emit('terrain');
}

export function setSelected(entity) {
  state.selected = entity;
  emit('selection');
}

export function setTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  try { localStorage.setItem('mm_theme', state.theme); } catch {}
  emit('theme');
}
