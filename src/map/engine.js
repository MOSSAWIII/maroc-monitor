import { state, setSelected } from '../state/store.js';
import { buildEnrichedAdminGeo, buildAllLayerGeoJSON } from './geojson-builders.js';
import { buildInfluenceRingsGeo } from '../services/spatial.js';
import { escapeHtml } from '../utils/sanitize.js';
import { startMapAnimations } from './animations.js';
import { applyTerrain3D } from './terrain.js';
import {
  INTERACTIVE_POINT_LAYERS,
  LAYER_VISIBILITY_MAP,
  getChoroplethFillExpr,
  wireAllSourcesAndLayers,
} from './layers-wire.js';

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
    if (state.staticData.regionsGeo) {
      wireAllSourcesAndLayers(map, state);
      bindInteractions();
      layersWired = true;
    }
    syncMapData();
    syncLayerVisibility();
    syncTerrain3D();
    startMapAnimations(() => map, () => layersWired);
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

function bindInteractions() {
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

  map.on('click', (e) => {
    const ptHits = map.queryRenderedFeatures(e.point, { layers: INTERACTIVE_POINT_LAYERS.filter((id) => map.getLayer(id)) });
    if (ptHits.length) {
      const f = ptHits[0];
      const p = f.properties;
      setSelected({ type: p.type, id: p.id, name: p.name, regionCode: p.region || null, coords: f.geometry.coordinates, props: p });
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
    map.setPaintProperty('admin-fill', 'fill-color', getChoroplethFillExpr(state.choropleth, state.theme));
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
  applyTerrain3D(map, state.terrain3d, state.theme);
}

export function syncLayerVisibility() {
  if (!map || !layersWired) return;
  Object.entries(LAYER_VISIBILITY_MAP).forEach(([layerKey, mapIds]) => {
    const vis = state.activeLayers.has(layerKey) ? 'visible' : 'none';
    mapIds.forEach((mid) => {
      if (map.getLayer(mid)) map.setLayoutProperty(mid, 'visibility', vis);
    });
  });
}
