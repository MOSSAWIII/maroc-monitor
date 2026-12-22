import { pickName } from '../i18n/index.js';

// Transparent physical-threshold anomaly extractor — zero fake composite indices
export function computeAlerts(state) {
  const alerts = [];

  // 1. Critical & Low Dams (<30% fill)
  for (const d of state.live.dams || []) {
    if (d.fill !== null && d.fill < 30) {
      alerts.push({
        severity: d.fill < 22 ? 'crit' : 'warn',
        badge: d.fill < 22 ? 'CRITICAL DAM' : 'LOW RESERVOIR',
        title: `${pickName(d.name)} · ${Math.round(d.fill)}%`,
        meta: `${d.volume ?? '—'} Mm³ · Basin: ${d.basin} (${d.date})`,
        source: `MoroccoAPI [${state.health.dams.status.toUpperCase()}]`,
        coords: d.coords,
        entity: { type: 'dam', id: d.id, coords: d.coords, data: d },
        rank: d.fill < 22 ? 95 : 70,
      });
    }
  }

  // 2. Recent Earthquakes (M >= 3.0)
  for (const q of (state.live.quakes || []).slice(0, 6)) {
    if (q.mag >= 3.0) {
      const daysAgo = Math.max(0, Math.round((Date.now() - q.time) / 86400000));
      alerts.push({
        severity: q.mag >= 4.2 ? 'crit' : 'warn',
        badge: `SEISMIC M${q.mag.toFixed(1)}`,
        title: q.place || 'Morocco Seismic Region',
        meta: `Depth ${Math.round(q.depth || 10)} km · ${daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}`,
        source: `USGS CDN [${state.health.quakes.status.toUpperCase()}]`,
        coords: q.coords,
        entity: { type: 'quake', id: q.id, coords: q.coords, data: q },
        rank: q.mag >= 4.2 ? 98 : 75,
      });
    }
  }

  // 3. Saharan Dust Advisory (>= 60 µg/m³) & Heat Advisory (>= 36°C)
  for (const r of state.staticData.regionsMeta || []) {
    const dust = state.live.dust?.[r.code];
    if (dust && dust.dust >= 60) {
      alerts.push({
        severity: dust.dust >= 150 ? 'crit' : 'warn',
        badge: 'SAHARAN DUST',
        title: `${pickName(r.capital)} · ${Math.round(dust.dust)} µg/m³`,
        meta: `PM2.5: ${Math.round(dust.pm2_5 ?? 0)} · EU AQI: ${dust.european_aqi ?? '—'}`,
        source: `Open-Meteo CAMS [${state.health.dust.status.toUpperCase()}]`,
        coords: r.coords,
        entity: { type: 'region', id: r.code, coords: r.coords, data: r },
        rank: dust.dust >= 150 ? 90 : 65,
      });
    }
    const w = state.live.weather?.[r.code];
    if (w && w.temperature_2m >= 36) {
      alerts.push({
        severity: w.temperature_2m >= 41 ? 'crit' : 'warn',
        badge: 'HEAT ADVISORY',
        title: `${pickName(r.capital)} · ${w.temperature_2m.toFixed(1)}°C`,
        meta: `Wind ${Math.round(w.wind_speed_10m)} km/h`,
        source: `Open-Meteo [${state.health.weather.status.toUpperCase()}]`,
        coords: r.coords,
        entity: { type: 'region', id: r.code, coords: r.coords, data: r },
        rank: w.temperature_2m >= 41 ? 88 : 62,
      });
    }
  }

  // 4. Marine Swell Advisory (>= 2.2 m at strategic ports)
  for (const p of state.staticData.maritime?.ports || []) {
    const m = state.live.marine?.[p.id];
    if (m && m.wave_height >= 2.2) {
      alerts.push({
        severity: m.wave_height >= 3.5 ? 'crit' : 'info',
        badge: 'MARINE SWELL',
        title: `${pickName(p.name)} · ${m.wave_height.toFixed(1)} m`,
        meta: `Period ${m.wave_period?.toFixed(1) ?? '—'}s · SST ${m.sea_surface_temperature?.toFixed(1) ?? '—'}°C`,
        source: `Open-Meteo Marine [${state.health.marine.status.toUpperCase()}]`,
        coords: p.coords,
        entity: { type: 'port', id: p.id, coords: p.coords, data: p },
        rank: m.wave_height >= 3.5 ? 85 : 55,
      });
    }
  }

  // 5. GloFAS 7-Day Basin Inflow Deficit Alert (low discharge + low basin dams)
  for (const b of state.staticData.water?.basins || []) {
    const fd = state.live.flood?.[b.id];
    const series = (fd?.river_discharge || []).filter((v) => typeof v === 'number');
    if (series.length >= 2) {
      const avg7d = series.reduce((a, x) => a + x, 0) / series.length;
      const basinDams = (state.live.dams || []).filter((d) => d.basin === b.id && typeof d.fill === 'number');
      const avgBasinFill = basinDams.length ? basinDams.reduce((a, d) => a + d.fill, 0) / basinDams.length : null;
      if (avg7d < 5 && avgBasinFill !== null && avgBasinFill < 35) {
        alerts.push({
          severity: 'warn',
          badge: '7D INFLOW DEFICIT',
          title: `${pickName(b.name)} · ${avg7d.toFixed(1)} m³/s`,
          meta: `7d GloFAS avg · Basin dams ${Math.round(avgBasinFill)}%`,
          source: `Open-Meteo GloFAS [${state.health.flood.status.toUpperCase()}]`,
          coords: b.coords,
          entity: { type: 'region', id: b.region, coords: b.coords, data: (state.staticData.regionsMeta || []).find((r) => r.code === b.region) },
          rank: 72,
        });
      }
    }
  }

  // 6. Agricultural Soil Drought Stress (ORMVA soil moisture < 0.12 m³/m³ & ET0 > 4.5 mm)
  for (const o of state.staticData.agri?.ormva || []) {
    const sm = state.live.agriSoil?.[o.id];
    if (sm && typeof sm.soilMoisture === 'number' && sm.soilMoisture < 0.12 && (sm.et0 ?? 0) >= 4.5) {
      alerts.push({
        severity: 'warn',
        badge: 'AGRI STRESS',
        title: `${pickName(o.name)} · ET0 ${sm.et0.toFixed(1)} mm`,
        meta: `Soil moisture ${(sm.soilMoisture * 100).toFixed(0)}% · ${o.crops}`,
        source: 'Open-Meteo Agri [LIVE]',
        coords: o.coords,
        entity: { type: 'agri', id: o.id, coords: o.coords, data: o },
        rank: 68,
      });
    }
  }

  // 7. Internet / BGP Outage Anomaly (IODA Morocco)
  if (state.live.internetHealth?.alerts24h > 0) {
    alerts.push({
      severity: 'warn',
      badge: 'INTERNET / BGP',
      title: `Morocco BGP/IODA: ${state.live.internetHealth.alerts24h} alert(s) (24h)`,
      meta: state.live.internetHealth.source || 'IODA',
      source: 'IODA [LIVE]',
      coords: [-7.63, 33.54],
      entity: { type: 'datacenter', id: 'dc-casix', coords: [-7.63, 33.54], data: state.staticData.blueCyber?.datacenters?.[0] },
      rank: 78,
    });
  }

  // 8. NASA EONET Active Natural Hazards
  for (const ev of state.live.eonet || []) {
    alerts.push({
      severity: 'warn',
      badge: `NASA ${ev.category.toUpperCase()}`,
      title: ev.title,
      meta: ev.date ? ev.date.slice(0, 10) : 'Active',
      source: `NASA EONET [${state.health.eonet.status.toUpperCase()}]`,
      coords: ev.coords,
      entity: { type: 'eonet', id: ev.id, coords: ev.coords, data: ev },
      rank: 82,
    });
  }

  return alerts.sort((a, b) => b.rank - a.rank).slice(0, 10);
}
