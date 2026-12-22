export function applyTerrain3D(map, enabled, theme) {
  if (!map) return;
  try {
    if (enabled) {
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
            'hillshade-shadow-color': theme === 'dark' ? '#02060B' : '#475569',
            'hillshade-highlight-color': theme === 'dark' ? '#334E68' : '#FFFFFF',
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
