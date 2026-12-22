import { state, setSelected } from '../state/store.js';
import { buildEnrichedAdminGeo, buildAllLayerGeoJSON } from './geojson-builders.js';
import { buildInfluenceRingsGeo } from '../services/spatial.js';
import { escapeHtml } from '../utils/sanitize.js';

const BASEMAPS = {
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
};

export const MOROCCO_DEFAULT_VIEW = {
  center: [-7.9, 29.8],
  zoom: 4.9,
  pitch: 0,
  bearing: 0,
};

let map = null;
let popup = null;
let hoveredAdminId = null;
let currentBasemapTheme = null;
let layersWired = false;
let animFrameId = null;

export function getMap() {
  return map;
}

export function initMap(initialView = MOROCCO_DEFAULT_VIEW) {
  currentBasemapTheme = state.theme;
  map = new maplibregl.Map({
    container: 'map',
    style: BASEMAPS[state.theme] || BASEMAPS.dark,
    center: initialView.center || MOROCCO_DEFAULT_VIEW.center,
    zoom: initialView.zoom || MOROCCO_DEFAULT_VIEW.zoom,
    pitch: initialView.pitch || 0,
    bearing: initialView.bearing || 0,
    minZoom: 3.5,
    maxZoom: 14,
    attributionControl: true,
  });

  map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'bottom-left');
  popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, maxWidth: '260px' });

  map.on('style.load', () => {
    layersWired = false;
    wireAllSourcesAndLayers();
    syncMapData();
    syncLayerVisibility();
    syncTerrain3D();
    startMapAnimations();
  });

  return map;
}

export function resetCamera() {
  if (!map) return;
  map.flyTo({ ...MOROCCO_DEFAULT_VIEW, duration: 1100 });
}

export function flyToCoords(coords, zoom = 7.4, pitch = 25) {
  if (!map || !coords) return;
  map.flyTo({ center: coords, zoom, pitch, duration: 1200 });
}

export function syncThemeBasemap() {
  if (!map || currentBasemapTheme === state.theme) return;
  currentBasemapTheme = state.theme;
  map.setStyle(BASEMAPS[state.theme] || BASEMAPS.dark);
}

function getChoroplethFillExpr() {
  const m = state.choropleth;
  if (m === 'temp') {
    return [
      'case', ['==', ['get', 'temp'], null], 'rgba(45,212,191,0.04)',
      ['interpolate', ['linear'], ['get', 'temp'],
        10, '#1D4ED8', 18, '#0D9488', 25, '#D97706', 33, '#EA580C', 42, '#DC2626']
    ];
  }
  if (m === 'dust') {
    return [
      'case', ['==', ['get', 'dust'], null], 'rgba(45,212,191,0.04)',
      ['interpolate', ['linear'], ['get', 'dust'],
        0, 'rgba(15,118,110,0.12)', 25, 'rgba(217,119,6,0.28)', 80, 'rgba(234,88,12,0.48)', 180, 'rgba(220,38,38,0.65)']
    ];
  }
  if (m === 'population') {
    return [
      'interpolate', ['linear'], ['coalesce', ['get', 'population'], 0],
      200000, '#0F2942', 1500000, '#0F5269', 4000000, '#0D9488', 7700000, '#2DD4BF'
    ];
  }
  if (m === 'density') {
    return [
      'interpolate', ['linear'], ['coalesce', ['get', 'density'], 0],
      2, '#0F2942', 50, '#1D4ED8', 150, '#0D9488', 400, '#F59E0B'
    ];
  }
  return state.theme === 'dark' ? 'rgba(45, 212, 191, 0.05)' : 'rgba(11, 83, 97, 0.06)';
}

function registerPlaneIcon() {
  if (!map || map.hasImage('plane-icon')) return;
  const size = 28;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = '#060D15';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(2.5, -3);
  ctx.lineTo(10, 1);
  ctx.lineTo(10, 3.5);
  ctx.lineTo(2.5, 2);
  ctx.lineTo(2, 7.5);
  ctx.lineTo(5, 9.5);
  ctx.lineTo(5, 11);
  ctx.lineTo(0, 9.5);
  ctx.lineTo(-5, 11);
  ctx.lineTo(-5, 9.5);
  ctx.lineTo(-2, 7.5);
  ctx.lineTo(-2.5, 2);
  ctx.lineTo(-10, 3.5);
  ctx.lineTo(-10, 1);
  ctx.lineTo(-2.5, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const imgData = ctx.getImageData(0, 0, size, size);
  map.addImage('plane-icon', imgData, { pixelRatio: 2 });
}

function wireAllSourcesAndLayers() {
  if (!map || !state.staticData.regionsGeo) return;
  registerPlaneIcon();

  const empty = { type: 'FeatureCollection', features: [] };
  const sources = [
    'admin', 'influence', 'dams', 'desalination', 'waterTransfers', 'quakes', 'eonet',
    'solar', 'wind', 'pipelines', 'mining', 'industry',
    'ports', 'rail', 'airports', 'flights', 'cables', 'cableNodes', 'hubs2030', 'newsGeo',
  ];
  sources.forEach((id) => {
    if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: empty });
  });

  // Insert admin fill below basemap place labels for clean cartography
  const firstSymbol = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;

  map.addLayer({
    id: 'admin-fill',
    type: 'fill',
    source: 'admin',
    paint: {
      'fill-color': getChoroplethFillExpr(),
      'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.55, 0.34],
    },
  }, firstSymbol);

  map.addLayer({
    id: 'admin-line',
    type: 'line',
    source: 'admin',
    paint: {
      'line-color': state.theme === 'dark' ? 'rgba(45, 212, 191, 0.42)' : 'rgba(11, 83, 97, 0.48)',
      'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 2.2, 1],
    },
  }, firstSymbol);

  // GEODESIC 50km / 150km INFLUENCE RINGS
  map.addLayer({
    id: 'layer-influence-fill',
    type: 'fill',
    source: 'influence',
    paint: {
      'fill-color': '#2DD4BF',
      'fill-opacity': ['match', ['get', 'radiusKm'], 50, 0.09, 0.04],
    },
  }, firstSymbol);

  map.addLayer({
    id: 'layer-influence-line',
    type: 'line',
    source: 'influence',
    paint: {
      'line-color': '#2DD4BF',
      'line-width': ['match', ['get', 'radiusKm'], 50, 1.6, 1.1],
      'line-opacity': 0.55,
      'line-dasharray': [4, 3],
    },
  }, firstSymbol);

  // LINE LAYERS + SUBTLE CORRIDOR GLOWS
  map.addLayer({
    id: 'layer-waterTransfers',
    type: 'line',
    source: 'waterTransfers',
    paint: { 'line-color': '#0EA5E9', 'line-width': 3.2, 'line-dasharray': [2, 1.5] },
  });

  map.addLayer({
    id: 'layer-pipelines',
    type: 'line',
    source: 'pipelines',
    paint: {
      'line-color': ['match', ['get', 'kind'], 'slurry', '#C084FC', '#F59E0B'],
      'line-width': 2.8,
      'line-dasharray': [3, 1.5],
    },
  });

  map.addLayer({
    id: 'layer-rail-glow',
    type: 'line',
    source: 'rail',
    filter: ['==', ['get', 'kind'], 'hsr'],
    paint: { 'line-color': '#F43F5E', 'line-width': 8, 'line-opacity': 0.22, 'line-blur': 4 },
  });

  map.addLayer({
    id: 'layer-rail',
    type: 'line',
    source: 'rail',
    filter: ['!=', ['get', 'kind'], 'planned'],
    paint: {
      'line-color': ['match', ['get', 'kind'], 'hsr', '#F43F5E', '#38BDF8'],
      'line-width': ['match', ['get', 'kind'], 'hsr', 3.2, 2.4],
    },
  });

  map.addLayer({
    id: 'layer-rail-planned',
    type: 'line',
    source: 'rail',
    filter: ['==', ['get', 'kind'], 'planned'],
    paint: {
      'line-color': '#FB7185',
      'line-width': 2.2,
      'line-dasharray': [2, 2],
    },
  });

  map.addLayer({
    id: 'layer-cables-glow',
    type: 'line',
    source: 'cables',
    paint: { 'line-color': '#A78BFA', 'line-width': 7, 'line-opacity': 0.2, 'line-blur': 4 },
  });

  map.addLayer({
    id: 'layer-cables',
    type: 'line',
    source: 'cables',
    paint: { 'line-color': '#C4B5FD', 'line-width': 2.2, 'line-opacity': 0.9, 'line-dasharray': [0, 2, 3] },
  });

  // PULSING RADAR HALOS (Critical Dams, Earthquakes, EONET, Gibraltar Chokepoint)
  map.addLayer({
    id: 'layer-dams-pulse',
    type: 'circle',
    source: 'dams',
    filter: ['all', ['>=', ['get', 'fill'], 0], ['<', ['get', 'fill'], 25]],
    paint: { 'circle-radius': 14, 'circle-color': 'rgba(244, 93, 93, 0)', 'circle-stroke-color': '#F45D5D', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.7 },
  });

  map.addLayer({
    id: 'layer-quakes-pulse',
    type: 'circle',
    source: 'quakes',
    paint: { 'circle-radius': 18, 'circle-color': 'rgba(248, 113, 113, 0)', 'circle-stroke-color': '#F87171', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.65 },
  });

  map.addLayer({
    id: 'layer-eonet-pulse',
    type: 'circle',
    source: 'eonet',
    paint: { 'circle-radius': 16, 'circle-color': 'rgba(251, 146, 60, 0)', 'circle-stroke-color': '#FB923C', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.65 },
  });

  map.addLayer({
    id: 'layer-ports-pulse',
    type: 'circle',
    source: 'ports',
    filter: ['any', ['==', ['get', 'type'], 'chokepoint'], ['>=', ['coalesce', ['get', 'wave'], 0], 2.5]],
    paint: { 'circle-radius': 16, 'circle-color': 'rgba(34, 211, 238, 0)', 'circle-stroke-color': '#22D3EE', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.6 },
  });

  // POINT LAYERS
  map.addLayer({
    id: 'layer-dams',
    type: 'circle',
    source: 'dams',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'volume'], 50], 10, 5.5, 500, 8.5, 2500, 12],
      'circle-color': [
        'step', ['coalesce', ['get', 'fill'], -1],
        '#64748B', 0, '#EF4444', 25, '#F59E0B', 50, '#2DD4BF'
      ],
      'circle-stroke-color': '#09131D',
      'circle-stroke-width': 1.5,
      'circle-opacity': 0.92,
    },
  });

  map.addLayer({
    id: 'layer-desalination',
    type: 'circle',
    source: 'desalination',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'capacity'], 20], 10, 6, 300, 11],
      'circle-color': '#06B6D4',
      'circle-stroke-color': '#ECFEFF',
      'circle-stroke-width': 1.8,
    },
  });

  map.addLayer({
    id: 'layer-quakes',
    type: 'circle',
    source: 'quakes',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mag'], 2.5], 2.5, 6, 4, 11, 5.5, 18],
      'circle-color': 'rgba(248, 113, 113, 0.35)',
      'circle-stroke-color': '#F87171',
      'circle-stroke-width': 2,
    },
  });

  map.addLayer({
    id: 'layer-eonet',
    type: 'circle',
    source: 'eonet',
    paint: {
      'circle-radius': 8,
      'circle-color': 'rgba(251, 146, 60, 0.4)',
      'circle-stroke-color': '#FB923C',
      'circle-stroke-width': 2,
    },
  });

  map.addLayer({
    id: 'layer-solar',
    type: 'circle',
    source: 'solar',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mw'], 50], 20, 6, 800, 12],
      'circle-color': '#FBBF24',
      'circle-stroke-color': '#09131D',
      'circle-stroke-width': 1.5,
    },
  });

  map.addLayer({
    id: 'layer-wind',
    type: 'circle',
    source: 'wind',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mw'], 100], 100, 6, 400, 10],
      'circle-color': '#34D399',
      'circle-stroke-color': '#09131D',
      'circle-stroke-width': 1.5,
    },
  });

  map.addLayer({
    id: 'layer-mining',
    type: 'circle',
    source: 'mining',
    paint: {
      'circle-radius': 7.5,
      'circle-color': '#C084FC',
      'circle-stroke-color': '#09131D',
      'circle-stroke-width': 1.5,
    },
  });

  map.addLayer({
    id: 'layer-industry',
    type: 'circle',
    source: 'industry',
    paint: {
      'circle-radius': 7.5,
      'circle-color': '#818CF8',
      'circle-stroke-color': '#EEF2FF',
      'circle-stroke-width': 1.5,
    },
  });

  map.addLayer({
    id: 'layer-ports',
    type: 'circle',
    source: 'ports',
    paint: {
      'circle-radius': ['case', ['==', ['get', 'type'], 'chokepoint'], 11, 7.5],
      'circle-color': [
        'case',
        ['>=', ['coalesce', ['get', 'wave'], 0], 2.5], '#F59E0B',
        '#22D3EE'
      ],
      'circle-stroke-color': '#09131D',
      'circle-stroke-width': 1.8,
    },
  });

  map.addLayer({
    id: 'layer-airports',
    type: 'circle',
    source: 'airports',
    paint: {
      'circle-radius': 5.5,
      'circle-color': '#E2E8F0',
      'circle-stroke-color': '#0F172A',
      'circle-stroke-width': 1.5,
    },
  });

  map.addLayer({
    id: 'layer-flights',
    type: 'symbol',
    source: 'flights',
    layout: {
      'icon-image': 'plane-icon',
      'icon-size': 0.95,
      'icon-rotate': ['coalesce', ['get', 'heading'], 0],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
    },
  });

  map.addLayer({
    id: 'layer-cableNodes',
    type: 'circle',
    source: 'cableNodes',
    paint: {
      'circle-radius': 7,
      'circle-color': '#A78BFA',
      'circle-stroke-color': '#F5F3FF',
      'circle-stroke-width': 1.6,
    },
  });

  map.addLayer({
    id: 'layer-hubs2030',
    type: 'circle',
    source: 'hubs2030',
    paint: {
      'circle-radius': 8.5,
      'circle-color': '#10B981',
      'circle-stroke-color': '#ECFDF5',
      'circle-stroke-width': 1.8,
    },
  });

  map.addLayer({
    id: 'layer-newsGeo',
    type: 'circle',
    source: 'newsGeo',
    paint: {
      'circle-radius': 7,
      'circle-color': '#F472B6',
      'circle-stroke-color': '#FDF2F8',
      'circle-stroke-width': 1.6,
    },
  });

  bindInteractions();
  layersWired = true;
}

const INTERACTIVE_POINT_LAYERS = [
  'layer-dams', 'layer-desalination', 'layer-quakes', 'layer-eonet',
  'layer-solar', 'layer-wind', 'layer-mining', 'layer-industry',
  'layer-ports', 'layer-airports', 'layer-flights', 'layer-cableNodes', 'layer-hubs2030', 'layer-newsGeo',
];

function bindInteractions() {
  // Hover on admin polygons
  map.on('mousemove', 'admin-fill', (e) => {
    if (!e.features?.length) return;
    const f = e.features[0];
    if (hoveredAdminId !== null) map.setFeatureState({ source: 'admin', id: hoveredAdminId }, { hover: false });
    hoveredAdminId = f.id;
    map.setFeatureState({ source: 'admin', id: hoveredAdminId }, { hover: true });
    map.getCanvas().style.cursor = 'pointer';
  });

  map.on('mouseleave', 'admin-fill', () => {
    if (hoveredAdminId !== null) map.setFeatureState({ source: 'admin', id: hoveredAdminId }, { hover: false });
    hoveredAdminId = null;
    map.getCanvas().style.cursor = '';
  });

  // Hover popups on point layers
  INTERACTIVE_POINT_LAYERS.forEach((layerId) => {
    map.on('mouseenter', layerId, (e) => {
      map.getCanvas().style.cursor = 'pointer';
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties;
      let sub = p.status || p.role || p.sector || p.sub || '';
      if (p.type === 'dam' && p.fill >= 0) {
        const yoy = p.prevFill >= 0 ? ` (${p.fill - p.prevFill >= 0 ? '+' : ''}${Math.round(p.fill - p.prevFill)} pts YoY)` : '';
        sub = `Fill: ${Math.round(p.fill)}%${yoy} · ${p.volume} Mm³ (${p.basin})`;
      }
      if (p.type === 'quake') sub = `Magnitude M${Number(p.mag).toFixed(1)} · Depth ${Math.round(p.depth)} km`;
      if (p.type === 'port' && p.wave >= 0) sub = `Live Swell: ${Number(p.wave).toFixed(1)} m · ${p.role}`;
      if (p.type === 'solar' || p.type === 'wind') sub = `${p.mw} MW · ${p.status}`;
      if (p.type === 'desalination') sub = `${p.capacity}M m³/yr · ${p.status}`;
      if (p.type === 'flight') sub = `${p.origin} · Alt ${p.altitude} m · ${Math.round((p.velocity || 0) * 3.6)} km/h`;
      if (p.type === 'news') sub = `${p.source} · ${p.place} (${p.topic})`;
      popup.setLngLat(f.geometry.coordinates)
        .setHTML(`<strong>${escapeHtml(p.name)}</strong>${sub ? `<div style="font-size:11px;opacity:.8;margin-top:2px">${escapeHtml(sub)}</div>` : ''}`)
        .addTo(map);
    });
    map.on('mouseleave', layerId, () => {
      map.getCanvas().style.cursor = '';
      popup.remove();
    });
  });

  // Unified click handler (points take priority over polygons)
  map.on('click', (e) => {
    const ptHits = map.queryRenderedFeatures(e.point, { layers: INTERACTIVE_POINT_LAYERS.filter((id) => map.getLayer(id)) });
    if (ptHits.length) {
      const f = ptHits[0];
      const p = f.properties;
      setSelected({
        type: p.type,
        id: p.id,
        name: p.name,
        regionCode: p.region || null,
        coords: f.geometry.coordinates,
        props: p,
      });
      return;
    }
    const adminHits = map.queryRenderedFeatures(e.point, { layers: ['admin-fill'] });
    if (adminHits.length) {
      const f = adminHits[0];
      const p = f.properties;
      setSelected({
        type: state.adminLevel === 'provinces' ? 'province' : 'region',
        id: p.code,
        name: state.lang === 'ar' ? (p.name_ar || p.name_fr) : p.name_fr,
        regionCode: p.regCode,
        coords: [e.lngLat.lng, e.lngLat.lat],
        props: p,
      });
    }
  });
}

export function syncMapData() {
  if (!map || !layersWired) return;
  const adminSrc = map.getSource('admin');
  if (adminSrc) adminSrc.setData(buildEnrichedAdminGeo(state, state.adminLevel));

  const datasets = buildAllLayerGeoJSON(state);
  Object.entries(datasets).forEach(([key, geo]) => {
    const src = map.getSource(key);
    if (src) src.setData(geo);
  });

  if (map.getLayer('admin-fill')) {
    map.setPaintProperty('admin-fill', 'fill-color', getChoroplethFillExpr());
  }

  syncInfluenceRings();
}

export function syncInfluenceRings() {
  if (!map || !layersWired) return;
  const infSrc = map.getSource('influence');
  if (!infSrc) return;
  const sel = state.selected;
  const ringTypes = new Set(['port', 'desalination', 'solar', 'wind', 'industry', 'mining', 'hub2030', 'dam']);
  if (sel && ringTypes.has(sel.type) && Array.isArray(sel.coords)) {
    infSrc.setData(buildInfluenceRingsGeo(sel.coords));
  } else {
    infSrc.setData({ type: 'FeatureCollection', features: [] });
  }
}

export function syncTerrain3D() {
  if (!map || !layersWired) return;
  try {
    if (state.terrain3d) {
      if (!map.getSource('morocco-dem')) {
        map.addSource('morocco-dem', {
          type: 'raster-dem',
          tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 12,
        });
      }
      if (!map.getLayer('morocco-hillshade')) {
        const before = map.getLayer('admin-fill') ? 'admin-fill' : undefined;
        map.addLayer({
          id: 'morocco-hillshade',
          type: 'hillshade',
          source: 'morocco-dem',
          paint: {
            'hillshade-exaggeration': 0.55,
            'hillshade-shadow-color': state.theme === 'dark' ? '#02060B' : '#475569',
            'hillshade-highlight-color': state.theme === 'dark' ? '#334E68' : '#FFFFFF',
          },
        }, before);
      } else {
        map.setLayoutProperty('morocco-hillshade', 'visibility', 'visible');
      }
      map.setTerrain({ source: 'morocco-dem', exaggeration: 1.6 });
      if (map.getPitch() < 35) map.easeTo({ pitch: 48, duration: 900 });
    } else {
      map.setTerrain(null);
      if (map.getLayer('morocco-hillshade')) {
        map.setLayoutProperty('morocco-hillshade', 'visibility', 'none');
      }
      if (map.getPitch() > 20) map.easeTo({ pitch: 0, duration: 700 });
    }
  } catch (err) {
    console.warn('[Terrain 3D]', err.message);
  }
}

export function syncLayerVisibility() {
  if (!map || !layersWired) return;
  const mapping = {
    dams: ['layer-dams', 'layer-dams-pulse'],
    desalination: ['layer-desalination'],
    waterTransfers: ['layer-waterTransfers'],
    quakes: ['layer-quakes', 'layer-quakes-pulse'],
    eonet: ['layer-eonet', 'layer-eonet-pulse'],
    solar: ['layer-solar'],
    wind: ['layer-wind'],
    pipelines: ['layer-pipelines'],
    mining: ['layer-mining'],
    industry: ['layer-industry'],
    ports: ['layer-ports', 'layer-ports-pulse'],
    rail: ['layer-rail', 'layer-rail-planned', 'layer-rail-glow'],
    airports: ['layer-airports'],
    flights: ['layer-flights'],
    cables: ['layer-cables', 'layer-cables-glow', 'layer-cableNodes'],
    hubs2030: ['layer-hubs2030'],
    newsGeo: ['layer-newsGeo'],
  };

  Object.entries(mapping).forEach(([layerKey, mapIds]) => {
    const vis = state.activeLayers.has(layerKey) ? 'visible' : 'none';
    mapIds.forEach((mid) => {
      if (map.getLayer(mid)) map.setLayoutProperty(mid, 'visibility', vis);
    });
  });
}

const DASH_STEPS = [
  [0, 2, 3],
  [1, 2, 2],
  [2, 2, 1],
  [3, 2, 0],
  [0, 1, 3, 1],
];

function startMapAnimations() {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  let lastDashTick = 0;
  let dashIdx = 0;

  function frame(ts) {
    if (!map || !layersWired) {
      animFrameId = requestAnimationFrame(frame);
      return;
    }
    const phase = (ts % 2200) / 2200; // 0..1 smooth pulse cycle
    const radius = 10 + phase * 14;
    const opacity = Math.max(0.05, 0.78 * (1 - phase));

    for (const id of ['layer-dams-pulse', 'layer-quakes-pulse', 'layer-eonet-pulse', 'layer-ports-pulse']) {
      if (map.getLayer(id)) {
        map.setPaintProperty(id, 'circle-radius', radius);
        map.setPaintProperty(id, 'circle-stroke-opacity', opacity);
      }
    }

    if (ts - lastDashTick > 160) {
      lastDashTick = ts;
      dashIdx = (dashIdx + 1) % DASH_STEPS.length;
      if (map.getLayer('layer-cables')) {
        map.setPaintProperty('layer-cables', 'line-dasharray', DASH_STEPS[dashIdx]);
      }
    }

    animFrameId = requestAnimationFrame(frame);
  }

  animFrameId = requestAnimationFrame(frame);
}
