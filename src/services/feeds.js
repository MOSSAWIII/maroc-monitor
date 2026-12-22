import { state, emit } from '../state/store.js';
import { readCache, writeCache } from './cache.js';
import { computeAlerts } from './alerts.js';

const TIMEOUT_MS = 9000;

async function fetchJsonWithTimeout(url, timeoutMs = TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { data, latency: Math.round(performance.now() - t0) };
  } finally {
    clearTimeout(timer);
  }
}

async function runFeed(key, url, transform) {
  state.health[key].status = 'loading';
  emit('health');
  try {
    const { data, latency } = await fetchJsonWithTimeout(url);
    const parsed = transform(data);
    writeCache(key, parsed);
    state.health[key] = {
      ...state.health[key],
      status: 'live',
      latency,
      updatedAt: Date.now(),
      error: null,
    };
    return parsed;
  } catch (err) {
    const cached = readCache(key);
    if (cached?.data) {
      state.health[key] = {
        ...state.health[key],
        status: 'cached',
        latency: null,
        updatedAt: cached.ts,
        error: err.message,
      };
      return cached.data;
    }
    state.health[key] = {
      ...state.health[key],
      status: 'degraded',
      latency: null,
      updatedAt: null,
      error: err.message,
    };
    return null;
  }
}

let provincesPromise = null;

export async function ensureProvincesGeo() {
  if (state.staticData.provincesGeo) return state.staticData.provincesGeo;
  if (!provincesPromise) {
    provincesPromise = fetch('./data/morocco-provinces.geojson')
      .then((r) => r.json())
      .then((provincesGeo) => {
        provincesGeo.features.forEach((f, idx) => { f.id = idx + 1; });
        state.staticData.provincesGeo = provincesGeo;
        emit('static');
        return provincesGeo;
      })
      .catch((err) => {
        provincesPromise = null;
        console.warn('[ensureProvincesGeo failed]', err);
        return null;
      });
  }
  return provincesPromise;
}

export async function loadStaticDatasets() {
  const [regionsGeo, provincesIndex, meta, water, energy, industry, maritime, digital, hubs2030, agri, social, blueCyber, finance] =
    await Promise.all([
      fetch('./data/morocco-regions.geojson').then((r) => r.json()),
      fetch('./data/provinces-index.json').then((r) => r.json()),
      fetch('./data/regions-meta.json').then((r) => r.json()),
      fetch('./data/strategic-water.json').then((r) => r.json()),
      fetch('./data/strategic-energy.json').then((r) => r.json()),
      fetch('./data/strategic-industry.json').then((r) => r.json()),
      fetch('./data/strategic-maritime.json').then((r) => r.json()),
      fetch('./data/strategic-digital.json').then((r) => r.json()),
      fetch('./data/strategic-2030.json').then((r) => r.json()),
      fetch('./data/strategic-agri.json').then((r) => r.json()),
      fetch('./data/strategic-social.json').then((r) => r.json()),
      fetch('./data/strategic-blue-cyber.json').then((r) => r.json()),
      fetch('./data/macro-finance.json').then((r) => r.json()),
    ]);

  // Attach numeric IDs for MapLibre feature-state hover/selection
  regionsGeo.features.forEach((f, idx) => { f.id = idx + 1; });

  state.staticData = {
    regionsGeo,
    provincesGeo: null,
    provincesIndex,
    regionsMeta: meta.regions,
    damCoords: meta.damCoords,
    water,
    energy,
    industry,
    maritime,
    digital,
    hubs2030: hubs2030.hubs2030,
    agri,
    social,
    blueCyber,
    finance,
  };
  emit('static');
}

export async function refreshAllLiveFeeds() {
  const regions = state.staticData.regionsMeta;
  const lats = regions.map((r) => r.coords[1]).join(',');
  const lngs = regions.map((r) => r.coords[0]).join(',');

  const marinePorts = state.staticData.maritime.ports.filter((p) => p.marine);
  const mLats = marinePorts.map((p) => p.coords[1]).join(',');
  const mLngs = marinePorts.map((p) => p.coords[0]).join(',');

  const basins = state.staticData.water.basins;
  const bLats = basins.map((b) => b.coords[1]).join(',');
  const bLngs = basins.map((b) => b.coords[0]).join(',');

  const tasks = [
    // 1. MoroccoAPI Dams
    runFeed('dams', 'https://moroccoapi.dev/api/v1/dams', (raw) => {
      const coordsMap = state.staticData.damCoords;
      return (raw.data || []).map((d) => {
        const meta = coordsMap[d.id] || {};
        return {
          id: d.id,
          basin: d.basin,
          name: {
            fr: d.name?.fr || meta.fr || d.id,
            en: meta.en || d.name?.fr || d.id,
            ar: d.name?.ar || meta.ar || d.id,
          },
          coords: meta.coords || [-6.85, 33.9],
          region: meta.region || 'MA-04',
          fill: d.latest_level?.filling_rate_pct ?? null,
          prevFill: d.latest_level?.previous_year_filling_rate_pct ?? null,
          volume: d.latest_level?.volume_mm3 ?? null,
          date: d.latest_level?.date || '',
        };
      });
    }).then((res) => { if (res) state.live.dams = res; }),

    // 2. Open-Meteo Weather (Batch 12 regional capitals + 7-day forecast)
    runFeed(
      'weather',
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m,wind_speed_10m,precipitation,weather_code&daily=temperature_2m_max,precipitation_sum&forecast_days=7&timezone=Africa/Casablanca`,
      (raw) => {
        const arr = Array.isArray(raw) ? raw : [raw];
        const current = {};
        const daily = {};
        regions.forEach((r, i) => {
          const item = arr[i];
          if (item?.current) current[r.code] = item.current;
          if (item?.daily) daily[r.code] = item.daily;
        });
        return { current, daily };
      }
    ).then((res) => {
      if (res) {
        state.live.weather = res.current;
        state.live.weatherDaily = res.daily;
      }
    }),

    // 3. Open-Meteo Air Quality & Saharan Dust (Batch 12 capitals)
    runFeed(
      'dust',
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lngs}&current=dust,pm2_5,pm10,european_aqi`,
      (raw) => {
        const arr = Array.isArray(raw) ? raw : [raw];
        const out = {};
        regions.forEach((r, i) => {
          if (arr[i]?.current) out[r.code] = arr[i].current;
        });
        return out;
      }
    ).then((res) => { if (res) state.live.dust = res; }),

    // 4. Open-Meteo Marine (Batch 7 strategic ports)
    runFeed(
      'marine',
      `https://marine-api.open-meteo.com/v1/marine?latitude=${mLats}&longitude=${mLngs}&current=wave_height,wave_period,sea_surface_temperature`,
      (raw) => {
        const arr = Array.isArray(raw) ? raw : [raw];
        const out = {};
        marinePorts.forEach((p, i) => {
          if (arr[i]?.current) out[p.id] = arr[i].current;
        });
        return out;
      }
    ).then((res) => { if (res) state.live.marine = res; }),

    // 5. Open-Meteo Flood (GloFAS 9 basins)
    runFeed(
      'flood',
      `https://flood-api.open-meteo.com/v1/flood?latitude=${bLats}&longitude=${bLngs}&daily=river_discharge&forecast_days=7`,
      (raw) => {
        const arr = Array.isArray(raw) ? raw : [raw];
        const out = {};
        basins.forEach((b, i) => {
          if (arr[i]?.daily) out[b.id] = arr[i].daily;
        });
        return out;
      }
    ).then((res) => { if (res) state.live.flood = res; }),

    // 6. USGS Seismic CDN (30-day M2.5+ filtered to Morocco + Alboran + Atlantic)
    runFeed(
      'quakes',
      'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson',
      (raw) => (raw.features || [])
        .filter((f) => {
          const [lng, lat] = f.geometry?.coordinates || [];
          return lat >= 20.5 && lat <= 36.6 && lng >= -17.5 && lng <= -0.5;
        })
        .map((f) => ({
          id: f.id,
          mag: f.properties.mag,
          place: f.properties.place,
          time: f.properties.time,
          depth: f.geometry.coordinates[2],
          coords: [f.geometry.coordinates[0], f.geometry.coordinates[1]],
          url: f.properties.url,
        }))
    ).then((res) => { if (res) state.live.quakes = res; }),

    // 7. NASA EONET v3 Natural Hazards
    runFeed(
      'eonet',
      'https://eonet.gsfc.nasa.gov/api/v3/events?bbox=-17.5,36.6,-0.5,20.5&status=open&limit=20',
      (raw) => (raw.events || []).map((ev) => {
        const geom = ev.geometry?.[ev.geometry.length - 1];
        return {
          id: ev.id,
          title: ev.title,
          category: ev.categories?.[0]?.title || 'Hazard',
          date: geom?.date || '',
          coords: Array.isArray(geom?.coordinates?.[0]) ? geom.coordinates[0][0] : geom?.coordinates,
        };
      }).filter((e) => Array.isArray(e.coords) && e.coords.length >= 2)
    ).then((res) => { if (res) state.live.eonet = res; }),

    // 8. MAD FX Rates
    runFeed(
      'fx',
      'https://open.er-api.com/v6/latest/USD',
      (raw) => {
        const madPerUsd = raw.rates?.MAD;
        const eurPerUsd = raw.rates?.EUR;
        const gbpPerUsd = raw.rates?.GBP;
        if (!madPerUsd) return null;
        return {
          usdMad: madPerUsd,
          eurMad: eurPerUsd ? madPerUsd / eurPerUsd : null,
          gbpMad: gbpPerUsd ? madPerUsd / gbpPerUsd : null,
          updated: raw.time_last_update_utc,
        };
      }
    ).then((res) => { if (res) state.live.fx = res; }),

    // 9. Static GitHub Actions Feeds (Geo-Tagged RSS, OpenSky Airspace, GDELT, Fires, IODA, Daily History, World Bank Macro)
    fetch('./data/live-feeds.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((snap) => {
        if (snap?.news) state.live.news = snap.news;
        if (snap?.flights) state.live.flights = snap.flights;
        if (snap?.gdelt) state.live.gdelt = snap.gdelt;
        if (snap?.fires) state.live.fires = snap.fires;
        if (snap?.internetHealth) state.live.internetHealth = snap.internetHealth;
      })
      .catch(() => {}),

    // 10. Open-Meteo Live Agri Soil Moisture & ET0 (9 ORMVA Perimeters)
    (() => {
      const ormva = state.staticData.agri?.ormva || [];
      if (!ormva.length) return Promise.resolve();
      const oLats = ormva.map((o) => o.coords[1]).join(',');
      const oLngs = ormva.map((o) => o.coords[0]).join(',');
      return fetchJsonWithTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${oLats}&longitude=${oLngs}&current=soil_moisture_0_to_1cm,temperature_2m&daily=et0_fao_evapotranspiration,precipitation_sum&forecast_days=3&timezone=Africa/Casablanca`
      ).then(({ data }) => {
        const arr = Array.isArray(data) ? data : [data];
        const out = {};
        ormva.forEach((o, i) => {
          const item = arr[i];
          if (item) {
            out[o.id] = {
              soilMoisture: item.current?.soil_moisture_0_to_1cm ?? null,
              et0: item.daily?.et0_fao_evapotranspiration?.[0] ?? null,
              rain3d: (item.daily?.precipitation_sum || []).reduce((a, b) => a + (b || 0), 0),
            };
          }
        });
        state.live.agriSoil = out;
      }).catch(() => {});
    })(),

    // 11. Open-Meteo Live Atlas Snowpack Depth (6 High/Middle Atlas & Rif Peaks)
    (() => {
      const peaks = state.staticData.agri?.snowPeaks || [];
      if (!peaks.length) return Promise.resolve();
      const pLats = peaks.map((p) => p.coords[1]).join(',');
      const pLngs = peaks.map((p) => p.coords[0]).join(',');
      return fetchJsonWithTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${pLats}&longitude=${pLngs}&current=temperature_2m,snow_depth&daily=snowfall_sum&forecast_days=3&timezone=Africa/Casablanca`
      ).then(({ data }) => {
        const arr = Array.isArray(data) ? data : [data];
        const out = {};
        peaks.forEach((p, i) => {
          const item = arr[i];
          if (item) {
            out[p.id] = {
              temp: item.current?.temperature_2m ?? null,
              snowDepthCm: typeof item.current?.snow_depth === 'number' ? Math.round(item.current.snow_depth * 100) : 0,
              snowfall3dCm: Number(((item.daily?.snowfall_sum || []).reduce((a, b) => a + (b || 0), 0)).toFixed(1)),
            };
          }
        });
        state.live.snowpack = out;
      }).catch(() => {});
    })(),

    fetch('./data/history.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((h) => { if (h?.days) state.live.history = h.days; })
      .catch(() => {}),

    fetch('./data/macro-wb.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => { if (m?.series) state.live.macro = m; })
      .catch(() => {}),
  ];

  await Promise.allSettled(tasks);
  state.alerts = computeAlerts(state);
  emit('live');
}
