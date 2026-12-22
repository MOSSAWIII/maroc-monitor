export const INTERACTIVE_POINT_LAYERS = [
  'layer-dams', 'layer-desalination', 'layer-quakes', 'layer-eonet',
  'layer-solar', 'layer-wind', 'layer-mining', 'layer-industry',
  'layer-ports', 'layer-airports', 'layer-flights', 'layer-cableNodes', 'layer-hubs2030', 'layer-newsGeo',
  'layer-agri', 'layer-snowpack', 'layer-fires', 'layer-fisheries', 'layer-datacenters', 'layer-health', 'layer-borders', 'layer-gdelt',
];

export const LAYER_VISIBILITY_MAP = {
  dams: ['layer-dams', 'layer-dams-pulse', 'layer-dams-labels'],
  desalination: ['layer-desalination'],
  waterTransfers: ['layer-waterTransfers'],
  quakes: ['layer-quakes', 'layer-quakes-pulse'],
  eonet: ['layer-eonet', 'layer-eonet-pulse'],
  agri: ['layer-agri'],
  snowpack: ['layer-snowpack'],
  fires: ['layer-fires'],
  solar: ['layer-solar'],
  wind: ['layer-wind'],
  pipelines: ['layer-pipelines'],
  mining: ['layer-mining'],
  industry: ['layer-industry'],
  ports: ['layer-ports', 'layer-ports-pulse', 'layer-ports-labels'],
  rail: ['layer-rail', 'layer-rail-planned', 'layer-rail-glow'],
  airports: ['layer-airports'],
  flights: ['layer-flights'],
  cables: ['layer-cables', 'layer-cables-glow', 'layer-cableNodes'],
  fisheries: ['layer-fisheries', 'layer-ferries'],
  datacenters: ['layer-datacenters'],
  hubs2030: ['layer-hubs2030'],
  newsGeo: ['layer-newsGeo'],
  health: ['layer-health'],
  borders: ['layer-borders', 'layer-motorways'],
  gdelt: ['layer-gdelt'],
};

export function getChoroplethFillExpr(choropleth, theme) {
  if (choropleth === 'temp') {
    return ['case', ['==', ['get', 'temp'], null], 'rgba(45,212,191,0.04)',
      ['interpolate', ['linear'], ['get', 'temp'], 10, '#1D4ED8', 18, '#0D9488', 25, '#D97706', 33, '#EA580C', 42, '#DC2626']];
  }
  if (choropleth === 'dust') {
    return ['case', ['==', ['get', 'dust'], null], 'rgba(45,212,191,0.04)',
      ['interpolate', ['linear'], ['get', 'dust'], 0, 'rgba(15,118,110,0.12)', 25, 'rgba(217,119,6,0.28)', 80, 'rgba(234,88,12,0.48)', 180, 'rgba(220,38,38,0.65)']];
  }
  if (choropleth === 'population') {
    return ['interpolate', ['linear'], ['coalesce', ['get', 'population'], 0], 200000, '#0F2942', 1500000, '#0F5269', 4000000, '#0D9488', 7700000, '#2DD4BF'];
  }
  if (choropleth === 'density') {
    return ['interpolate', ['linear'], ['coalesce', ['get', 'density'], 0], 2, '#0F2942', 50, '#1D4ED8', 150, '#0D9488', 400, '#F59E0B'];
  }
  return theme === 'dark' ? 'rgba(45, 212, 191, 0.05)' : 'rgba(11, 83, 97, 0.06)';
}

function registerPlaneIcon(map) {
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
  ctx.moveTo(0, -10); ctx.lineTo(2.5, -3); ctx.lineTo(10, 1); ctx.lineTo(10, 3.5);
  ctx.lineTo(2.5, 2); ctx.lineTo(2, 7.5); ctx.lineTo(5, 9.5); ctx.lineTo(5, 11);
  ctx.lineTo(0, 9.5); ctx.lineTo(-5, 11); ctx.lineTo(-5, 9.5); ctx.lineTo(-2, 7.5);
  ctx.lineTo(-2.5, 2); ctx.lineTo(-10, 3.5); ctx.lineTo(-10, 1); ctx.lineTo(-2.5, -3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  map.addImage('plane-icon', ctx.getImageData(0, 0, size, size), { pixelRatio: 2 });
}

export function wireAllSourcesAndLayers(map, state) {
  registerPlaneIcon(map);
  const empty = { type: 'FeatureCollection', features: [] };
  const sources = [
    'admin', 'influence', 'dams', 'desalination', 'waterTransfers', 'quakes', 'eonet',
    'solar', 'wind', 'pipelines', 'mining', 'industry',
    'ports', 'rail', 'airports', 'flights', 'cables', 'cableNodes', 'hubs2030', 'newsGeo',
    'agri', 'snowpack', 'fires', 'fisheries', 'ferries', 'datacenters', 'health', 'borders', 'motorways', 'gdelt',
  ];
  sources.forEach((id) => {
    if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: empty });
  });

  const firstSymbol = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  const isDark = state.theme === 'dark';

  map.addLayer({
    id: 'admin-fill', type: 'fill', source: 'admin',
    paint: {
      'fill-color': getChoroplethFillExpr(state.choropleth, state.theme),
      'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.55, 0.34],
    },
  }, firstSymbol);

  map.addLayer({
    id: 'admin-line', type: 'line', source: 'admin',
    paint: {
      'line-color': isDark ? 'rgba(45, 212, 191, 0.42)' : 'rgba(11, 83, 97, 0.48)',
      'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 2.2, 1],
    },
  }, firstSymbol);

  map.addLayer({
    id: 'layer-influence-fill', type: 'fill', source: 'influence',
    paint: { 'fill-color': '#2DD4BF', 'fill-opacity': ['match', ['get', 'radiusKm'], 50, 0.09, 0.04] },
  }, firstSymbol);
  map.addLayer({
    id: 'layer-influence-line', type: 'line', source: 'influence',
    paint: { 'line-color': '#2DD4BF', 'line-width': ['match', ['get', 'radiusKm'], 50, 1.6, 1.1], 'line-opacity': 0.55, 'line-dasharray': [4, 3] },
  }, firstSymbol);

  // Line layers + corridor glows
  map.addLayer({ id: 'layer-waterTransfers', type: 'line', source: 'waterTransfers', paint: { 'line-color': '#0EA5E9', 'line-width': 3.2, 'line-dasharray': [2, 1.5] } });
  map.addLayer({ id: 'layer-pipelines', type: 'line', source: 'pipelines', paint: { 'line-color': ['match', ['get', 'kind'], 'slurry', '#C084FC', '#F59E0B'], 'line-width': 2.8, 'line-dasharray': [3, 1.5] } });
  map.addLayer({ id: 'layer-rail-glow', type: 'line', source: 'rail', filter: ['==', ['get', 'kind'], 'hsr'], paint: { 'line-color': '#F43F5E', 'line-width': 8, 'line-opacity': 0.22, 'line-blur': 4 } });
  map.addLayer({ id: 'layer-rail', type: 'line', source: 'rail', filter: ['!=', ['get', 'kind'], 'planned'], paint: { 'line-color': ['match', ['get', 'kind'], 'hsr', '#F43F5E', '#38BDF8'], 'line-width': ['match', ['get', 'kind'], 'hsr', 3.2, 2.4] } });
  map.addLayer({ id: 'layer-rail-planned', type: 'line', source: 'rail', filter: ['==', ['get', 'kind'], 'planned'], paint: { 'line-color': '#FB7185', 'line-width': 2.2, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'layer-cables-glow', type: 'line', source: 'cables', paint: { 'line-color': '#A78BFA', 'line-width': 7, 'line-opacity': 0.2, 'line-blur': 4 } });
  map.addLayer({ id: 'layer-cables', type: 'line', source: 'cables', paint: { 'line-color': '#C4B5FD', 'line-width': 2.2, 'line-opacity': 0.9, 'line-dasharray': [0, 2, 3] } });

  // Pulsing radar halos
  map.addLayer({ id: 'layer-dams-pulse', type: 'circle', source: 'dams', filter: ['all', ['>=', ['get', 'fill'], 0], ['<', ['get', 'fill'], 25]], paint: { 'circle-radius': 14, 'circle-color': 'rgba(244, 93, 93, 0)', 'circle-stroke-color': '#F45D5D', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.7 } });
  map.addLayer({ id: 'layer-quakes-pulse', type: 'circle', source: 'quakes', paint: { 'circle-radius': 18, 'circle-color': 'rgba(248, 113, 113, 0)', 'circle-stroke-color': '#F87171', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.65 } });
  map.addLayer({ id: 'layer-eonet-pulse', type: 'circle', source: 'eonet', paint: { 'circle-radius': 16, 'circle-color': 'rgba(251, 146, 60, 0)', 'circle-stroke-color': '#FB923C', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.65 } });
  map.addLayer({ id: 'layer-ports-pulse', type: 'circle', source: 'ports', filter: ['any', ['==', ['get', 'type'], 'chokepoint'], ['>=', ['coalesce', ['get', 'wave'], 0], 2.5]], paint: { 'circle-radius': 16, 'circle-color': 'rgba(34, 211, 238, 0)', 'circle-stroke-color': '#22D3EE', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.6 } });

  // Point layers
  map.addLayer({
    id: 'layer-dams', type: 'circle', source: 'dams',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'volume'], 50], 10, 5.5, 500, 8.5, 2500, 12],
      'circle-color': ['step', ['coalesce', ['get', 'fill'], -1], '#64748B', 0, '#EF4444', 25, '#F59E0B', 50, '#2DD4BF'],
      'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.5, 'circle-opacity': 0.92,
    },
  });
  map.addLayer({ id: 'layer-desalination', type: 'circle', source: 'desalination', paint: { 'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'capacity'], 20], 10, 6, 300, 11], 'circle-color': '#06B6D4', 'circle-stroke-color': '#ECFEFF', 'circle-stroke-width': 1.8 } });
  map.addLayer({ id: 'layer-quakes', type: 'circle', source: 'quakes', paint: { 'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mag'], 2.5], 2.5, 6, 4, 11, 5.5, 18], 'circle-color': 'rgba(248, 113, 113, 0.35)', 'circle-stroke-color': '#F87171', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'layer-eonet', type: 'circle', source: 'eonet', paint: { 'circle-radius': 8, 'circle-color': 'rgba(251, 146, 60, 0.4)', 'circle-stroke-color': '#FB923C', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'layer-solar', type: 'circle', source: 'solar', paint: { 'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mw'], 50], 20, 6, 800, 12], 'circle-color': '#FBBF24', 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-wind', type: 'circle', source: 'wind', paint: { 'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mw'], 100], 100, 6, 400, 10], 'circle-color': '#34D399', 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-mining', type: 'circle', source: 'mining', paint: { 'circle-radius': 7.5, 'circle-color': '#C084FC', 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-industry', type: 'circle', source: 'industry', paint: { 'circle-radius': 7.5, 'circle-color': '#818CF8', 'circle-stroke-color': '#EEF2FF', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-ports', type: 'circle', source: 'ports', paint: { 'circle-radius': ['case', ['==', ['get', 'type'], 'chokepoint'], 11, 7.5], 'circle-color': ['case', ['>=', ['coalesce', ['get', 'wave'], 0], 2.5], '#F59E0B', '#22D3EE'], 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.8 } });
  map.addLayer({ id: 'layer-airports', type: 'circle', source: 'airports', paint: { 'circle-radius': 5.5, 'circle-color': '#E2E8F0', 'circle-stroke-color': '#0F172A', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-flights', type: 'symbol', source: 'flights', layout: { 'icon-image': 'plane-icon', 'icon-size': 0.95, 'icon-rotate': ['coalesce', ['get', 'heading'], 0], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true } });
  map.addLayer({ id: 'layer-cableNodes', type: 'circle', source: 'cableNodes', paint: { 'circle-radius': 7, 'circle-color': '#A78BFA', 'circle-stroke-color': '#F5F3FF', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-hubs2030', type: 'circle', source: 'hubs2030', paint: { 'circle-radius': 8.5, 'circle-color': '#10B981', 'circle-stroke-color': '#ECFDF5', 'circle-stroke-width': 1.8 } });
  map.addLayer({ id: 'layer-newsGeo', type: 'circle', source: 'newsGeo', paint: { 'circle-radius': 7, 'circle-color': '#F472B6', 'circle-stroke-color': '#FDF2F8', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-ferries', type: 'line', source: 'ferries', paint: { 'line-color': '#0284C7', 'line-width': 2.2, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'layer-motorways', type: 'line', source: 'motorways', paint: { 'line-color': '#F97316', 'line-width': 2.2, 'line-opacity': 0.85 } });
  map.addLayer({ id: 'layer-agri', type: 'circle', source: 'agri', paint: { 'circle-radius': 8, 'circle-color': '#84CC16', 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-snowpack', type: 'circle', source: 'snowpack', paint: { 'circle-radius': 7.5, 'circle-color': '#E0F2FE', 'circle-stroke-color': '#0284C7', 'circle-stroke-width': 1.8 } });
  map.addLayer({ id: 'layer-fires', type: 'circle', source: 'fires', paint: { 'circle-radius': 8.5, 'circle-color': 'rgba(249, 115, 22, 0.5)', 'circle-stroke-color': '#F97316', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'layer-fisheries', type: 'circle', source: 'fisheries', paint: { 'circle-radius': 6.5, 'circle-color': '#0284C7', 'circle-stroke-color': '#E0F2FE', 'circle-stroke-width': 1.5 } });
  map.addLayer({ id: 'layer-datacenters', type: 'circle', source: 'datacenters', paint: { 'circle-radius': 7.5, 'circle-color': '#6366F1', 'circle-stroke-color': '#EEF2FF', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-health', type: 'circle', source: 'health', paint: { 'circle-radius': 7, 'circle-color': '#EC4899', 'circle-stroke-color': '#FDF2F8', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-borders', type: 'circle', source: 'borders', paint: { 'circle-radius': 7, 'circle-color': '#F97316', 'circle-stroke-color': '#09131D', 'circle-stroke-width': 1.6 } });
  map.addLayer({ id: 'layer-gdelt', type: 'circle', source: 'gdelt', paint: { 'circle-radius': 7.5, 'circle-color': 'rgba(239, 68, 68, 0.45)', 'circle-stroke-color': '#EF4444', 'circle-stroke-width': 1.8 } });

  // Zoom-dependent halo labels for major dams & ports (requires basemap glyphs)
  if (map.getStyle()?.glyphs) {
    const labelColor = isDark ? '#E8EFF5' : '#0F1E2B';
    const haloColor = isDark ? 'rgba(6, 13, 21, 0.9)' : 'rgba(246, 243, 236, 0.92)';
    map.addLayer({
      id: 'layer-dams-labels', type: 'symbol', source: 'dams', minzoom: 6.4,
      layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': labelColor, 'text-halo-color': haloColor, 'text-halo-width': 1.4 },
    });
    map.addLayer({
      id: 'layer-ports-labels', type: 'symbol', source: 'ports', minzoom: 6.0,
      layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': labelColor, 'text-halo-color': haloColor, 'text-halo-width': 1.4 },
    });
  }
}
