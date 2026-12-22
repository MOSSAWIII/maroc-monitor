// Shared deterministic API fixtures & Playwright route helpers for MarocMonitor
import fs from 'node:fs';
import path from 'node:path';

const CDN_CACHE_DIR = 'C:\\Users\\ab\\.gemini\\antigravity\\brain\\53f5c29a-817d-44a1-a1b2-5fbef078caac\\scratch\\cdn-cache';
const CACHED_ML_JS = fs.existsSync(path.join(CDN_CACHE_DIR, 'maplibre-gl.js')) ? fs.readFileSync(path.join(CDN_CACHE_DIR, 'maplibre-gl.js')) : null;
const CACHED_ML_CSS = fs.existsSync(path.join(CDN_CACHE_DIR, 'maplibre-gl.css')) ? fs.readFileSync(path.join(CDN_CACHE_DIR, 'maplibre-gl.css')) : null;
const CACHED_D3_JS = fs.existsSync(path.join(CDN_CACHE_DIR, 'd3.min.js')) ? fs.readFileSync(path.join(CDN_CACHE_DIR, 'd3.min.js')) : null;

export const MOCK_DAMS = {
  data: [
    { id: 'al-wahda', name: { fr: 'Al Wahda', ar: 'الوحدة' }, basin: 'sebou', latest_level: { date: '2026-10-12', volume_mm3: 2771, filling_rate_pct: 80, previous_year_filling_rate_pct: 42 } },
    { id: 'al-massira', name: { fr: 'Al Massira', ar: 'المسيرة' }, basin: 'oum-er-rbia', latest_level: { date: '2026-10-12', volume_mm3: 480, filling_rate_pct: 18, previous_year_filling_rate_pct: 4 } },
    { id: 'sultan-moulay-ali-cherif', name: { fr: 'Sultan Moulay Ali Chérif', ar: 'السلطان مولاي علي الشريف' }, basin: 'draa-oued-noun', latest_level: { date: '2026-10-12', volume_mm3: 58, filling_rate_pct: 20, previous_year_filling_rate_pct: 9 } },
    { id: 'sidi-mohamed-ben-abdellah', name: { fr: 'Sidi Mohamed Ben Abdellah', ar: 'سيدي محمد بن عبد الله' }, basin: 'bouregreg', latest_level: { date: '2026-10-12', volume_mm3: 610, filling_rate_pct: 70, previous_year_filling_rate_pct: 31 } },
    { id: 'kaddoussa', name: { fr: 'Kaddoussa', ar: 'قدوسة' }, basin: 'guir-ziz-gheris', latest_level: { date: '2026-10-12', volume_mm3: 61, filling_rate_pct: 27, previous_year_filling_rate_pct: 11 } },
  ],
};

export const MOCK_WEATHER = Array.from({ length: 12 }, (_, i) => ({
  current: {
    temperature_2m: i === 7 ? 39.2 : 18 + i * 1.1,
    wind_speed_10m: 12 + i,
    precipitation: i === 0 ? 1.4 : 0,
    weather_code: 0,
  },
  daily: {
    time: ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'],
    temperature_2m_max: [22, 23, 25, 24, 21, 20, 22].map((v) => v + (i % 4)),
    precipitation_sum: [0, 0, 2.1, 0, 0, 0.5, 0],
  },
}));

export const MOCK_DUST = Array.from({ length: 12 }, (_, i) => ({
  current: {
    dust: i === 7 ? 165 : i === 10 ? 88 : 15 + i * 2,
    pm2_5: 12 + i * 2,
    pm10: 25 + i * 3,
    european_aqi: 30 + i * 4,
  },
}));

export const MOCK_MARINE = Array.from({ length: 7 }, (_, i) => ({
  current: {
    wave_height: i === 0 ? 2.9 : i === 2 ? 3.7 : 1.4 + i * 0.15,
    wave_period: 8.5 + i * 0.4,
    sea_surface_temperature: 17.5 + i * 0.3,
  },
}));

export const MOCK_FLOOD = Array.from({ length: 9 }, (_, i) => ({
  daily: {
    time: ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'],
    river_discharge: [14, 15, 18, 22, 19, 17, 16].map((v) => v + i * 2),
  },
}));

export const MOCK_QUAKES = {
  type: 'FeatureCollection',
  features: [
    {
      id: 'us_ma_1',
      type: 'Feature',
      properties: { mag: 4.3, place: '28 km WSW of Al Hoceima, Morocco', time: Date.now() - 86400000, url: 'https://earthquake.usgs.gov' },
      geometry: { type: 'Point', coordinates: [-4.12, 35.15, 11.2] },
    },
    {
      id: 'us_ma_2',
      type: 'Feature',
      properties: { mag: 3.4, place: '19 km S of Marrakech, High Atlas', time: Date.now() - 172800000, url: 'https://earthquake.usgs.gov' },
      geometry: { type: 'Point', coordinates: [-8.02, 31.35, 9.5] },
    },
  ],
};

export const MOCK_EONET = {
  events: [
    {
      id: 'EONET_MA_1',
      title: 'Rif Forest Thermal Anomaly',
      categories: [{ title: 'Wildfires' }],
      geometry: [{ date: '2026-12-21T10:00:00Z', coordinates: [-5.25, 35.12] }],
    },
  ],
};

export const MOCK_FX = {
  result: 'success',
  time_last_update_utc: 'Tue, 22 Dec 2026 00:00:01 +0000',
  rates: { USD: 1, MAD: 9.95, EUR: 0.92, GBP: 0.79 },
};

// Minimal valid MapLibre style so headless tests run fast and never depend on external CARTO tile CDNs
export const MOCK_BASEMAP_STYLE = {
  version: 8,
  name: 'MockBasemap',
  sources: {},
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#071019' } },
  ],
};

/**
 * Intercepts all 8 external live APIs + external CARTO basemap style.
 * Pass `overrides` to simulate failures (e.g., `{ dams: 500, quakes: 'abort' }`).
 */
export async function installApiMocks(page, overrides = {}) {
  const handle = async (route, key, payload) => {
    const ov = overrides[key];
    if (ov === 'abort') return route.abort('failed');
    if (typeof ov === 'number') return route.fulfill({ status: ov, contentType: 'application/json', body: JSON.stringify({ error: `HTTP ${ov}` }) });
    if (typeof ov === 'function') return ov(route);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ov ?? payload) });
  };

  if (CACHED_ML_JS) {
    await page.route('https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', (r) =>
      r.fulfill({ status: 200, contentType: 'application/javascript', body: CACHED_ML_JS })
    );
  }
  if (CACHED_ML_CSS) {
    await page.route('https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css', (r) =>
      r.fulfill({ status: 200, contentType: 'text/css', body: CACHED_ML_CSS })
    );
  }
  if (CACHED_D3_JS) {
    await page.route('https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js', (r) =>
      r.fulfill({ status: 200, contentType: 'application/javascript', body: CACHED_D3_JS })
    );
  }
  await page.route('https://fonts.googleapis.com/**', (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());

  await page.route('https://basemaps.cartocdn.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BASEMAP_STYLE) })
  );
  await page.route('https://moroccoapi.dev/api/v1/dams**', (r) => handle(r, 'dams', MOCK_DAMS));
  await page.route('https://api.open-meteo.com/v1/forecast**', (r) => handle(r, 'weather', MOCK_WEATHER));
  await page.route('https://air-quality-api.open-meteo.com/v1/air-quality**', (r) => handle(r, 'dust', MOCK_DUST));
  await page.route('https://marine-api.open-meteo.com/v1/marine**', (r) => handle(r, 'marine', MOCK_MARINE));
  await page.route('https://flood-api.open-meteo.com/v1/flood**', (r) => handle(r, 'flood', MOCK_FLOOD));
  await page.route('https://earthquake.usgs.gov/**', (r) => handle(r, 'quakes', MOCK_QUAKES));
  await page.route('https://eonet.gsfc.nasa.gov/**', (r) => handle(r, 'eonet', MOCK_EONET));
  await page.route('https://open.er-api.com/**', (r) => handle(r, 'fx', MOCK_FX));
}

export async function gotoReady(page, path = '/', overrides = {}) {
  await installApiMocks(page, overrides);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
  // Wait for live sync to settle unless testing an intentional loading/failure state
  if (!overrides._skipHealthWait) {
    await page.waitForFunction(() => {
      const lbl = document.getElementById('health-label')?.textContent || '';
      return lbl !== 'SYNC' && lbl.includes('LIVE');
    }, { timeout: 10_000 }).catch(() => {});
  }
}
