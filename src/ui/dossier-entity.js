import { state } from '../state/store.js';
import { t, pickName, fmtNum } from '../i18n/index.js';
import { flyToCoords } from '../map/engine.js';
import { computeNearestStrategicAssets, getProvinceContainedAssets } from '../services/spatial.js';
import { escapeHtml, safeHttpsUrl } from '../utils/sanitize.js';
import { renderSparklineSvg } from './sparkline.js';

function buildHeroCards(sel, regMeta, w, d) {
  if (sel.type === 'dam' && sel.props) {
    const hasYoy = sel.props.prevFill !== undefined && sel.props.prevFill !== null && sel.props.prevFill >= 0;
    const delta = hasYoy ? Math.round(sel.props.fill - sel.props.prevFill) : null;
    return `
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.fillRate'))}</div><div class="kpi-val tabular">${sel.props.fill >= 0 ? `${Math.round(sel.props.fill)}%` : '—'}</div><div class="kpi-sub">${hasYoy ? `<span class="${delta >= 0 ? 'delta-up' : 'delta-dn'}">${delta >= 0 ? '+' : ''}${delta} pts YoY</span> (${Math.round(sel.props.prevFill)}%)` : `${escapeHtml(sel.props.basin || '—')}`}</div></div>
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.waterReserve'))}</div><div class="kpi-val tabular">${sel.props.volume ?? '—'} Mm³</div><div class="kpi-sub">${escapeHtml(sel.props.basin || '—')} · ${escapeHtml(sel.props.date || '')}</div></div>
    `;
  }
  if (sel.type === 'port' && sel.props) {
    const m = state.live.marine?.[sel.id];
    return `
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.waveHeight'))}</div><div class="kpi-val tabular">${typeof m?.wave_height === 'number' ? `${m.wave_height.toFixed(1)} m` : '—'}</div><div class="kpi-sub">Open-Meteo Marine</div></div>
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.sst'))}</div><div class="kpi-val tabular">${typeof m?.sea_surface_temperature === 'number' ? `${m.sea_surface_temperature.toFixed(1)}°C` : '—'}</div><div class="kpi-sub">${escapeHtml(sel.props.role || '')}</div></div>
    `;
  }
  if (sel.type === 'flight' && sel.props) {
    return `
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.origin'))}</div><div class="kpi-val" style="font-size:15px">${escapeHtml(sel.props.origin || '—')}</div><div class="kpi-sub">OpenSky</div></div>
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.altSpeed'))}</div><div class="kpi-val tabular">${Math.round(sel.props.altitude || 0)} m</div><div class="kpi-sub">${Math.round((sel.props.velocity || 0) * 3.6)} km/h · HDG ${sel.props.heading ?? 0}°</div></div>
    `;
  }
  if (sel.type === 'chain' && sel.props) {
    return `
      <div class="kpi-card" style="grid-column:1 / -1">
        <div class="kpi-lbl">${escapeHtml(pickName(sel.props.tag))}</div>
        <div style="font-size:12px;color:var(--ink-2);line-height:1.45;margin-top:4px">${escapeHtml(pickName(sel.props.summary))}</div>
        <div class="kpi-sub" style="margin-top:8px;color:var(--accent)">${escapeHtml(sel.props.riskCheck(state))}</div>
      </div>
    `;
  }
  if (sel.type === 'news' && sel.props) {
    const safeLink = safeHttpsUrl(sel.props.link);
    return `
      <div class="kpi-card" style="grid-column:1 / -1">
        <div class="kpi-lbl">${escapeHtml(sel.props.source || 'RSS')} · ${escapeHtml(sel.props.place || '')}</div>
        <div style="font-size:12.5px;font-weight:600;margin-top:4px;line-height:1.4">${escapeHtml(sel.props.name)}</div>
        ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="chip-btn compact" style="margin-top:9px;text-decoration:none">${escapeHtml(t('kpi.readArticle'))} ↗</a>` : ''}
      </div>
    `;
  }
  if (sel.type === 'quake' && sel.props) {
    return `
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.magnitude'))}</div><div class="kpi-val tabular">M${Number(sel.props.mag).toFixed(1)}</div><div class="kpi-sub">USGS Seismic CDN</div></div>
      <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.depth'))}</div><div class="kpi-val tabular">${Math.round(sel.props.depth || 10)} km</div><div class="kpi-sub">${sel.props.time ? new Date(sel.props.time).toISOString().slice(0, 16) : ''}</div></div>
    `;
  }
  return `
    <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.pop'))}</div><div class="kpi-val tabular">${regMeta ? fmtNum(regMeta.population) : '—'}</div><div class="kpi-sub">${regMeta ? `${regMeta.gdp_share_pct}% ${escapeHtml(t('kpi.gdpShare'))}` : ''}</div></div>
    <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.liveWeather'))}</div><div class="kpi-val tabular">${w ? `${w.temperature_2m.toFixed(1)}°C` : '—'}</div><div class="kpi-sub">${w ? `${Math.round(w.wind_speed_10m)} km/h` : 'Open-Meteo'}</div></div>
    <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.dust'))}</div><div class="kpi-val tabular">${d ? `${Math.round(d.dust)} µg` : '—'}</div><div class="kpi-sub">${d ? `PM2.5: ${Math.round(d.pm2_5 ?? 0)} · AQI ${d.european_aqi ?? '—'}` : 'CAMS'}</div></div>
    <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.density'))}</div><div class="kpi-val tabular">${regMeta ? `${regMeta.density}/km²` : '—'}</div><div class="kpi-sub">${regMeta ? `${fmtNum(regMeta.area_km2)} km²` : ''}</div></div>
  `;
}

export function renderEntityView(body, sel, ui, rerender) {
  const regCode = sel.regionCode || (sel.id?.startsWith('MA-') ? sel.id.slice(0, 5) : null);
  const regMeta = (state.staticData.regionsMeta || []).find((r) => r.code === regCode);
  const w = regCode ? state.live.weather?.[regCode] : null;
  const d = regCode ? state.live.dust?.[regCode] : null;
  const daily = regCode ? state.live.weatherDaily?.[regCode] : null;

  const regionDams = regCode ? (state.live.dams || []).filter((x) => x.region === regCode) : [];
  const regionPorts = regCode ? (state.staticData.maritime?.ports || []).filter((x) => x.region === regCode) : [];
  const regionDesal = regCode ? (state.staticData.water?.desalination || []).filter((x) => x.region === regCode) : [];
  const regionEnergy = regCode ? [...(state.staticData.energy?.solar || []), ...(state.staticData.energy?.wind || [])].filter((x) => x.region === regCode) : [];
  const regionIndustry = regCode ? (state.staticData.industry?.hubs || []).filter((x) => x.region === regCode) : [];

  const heroCards = buildHeroCards(sel, regMeta, w, d);
  const assets = [
    ...regionDams.map((x) => ({ label: pickName(x.name), meta: `${Math.round(x.fill ?? 0)}% · ${t('tag.dam')}`, coords: x.coords })),
    ...regionDesal.map((x) => ({ label: pickName(x.name), meta: `${x.capacity_m3_yr}M m³ · ${t('tag.desal')}`, coords: x.coords })),
    ...regionPorts.map((x) => ({ label: pickName(x.name), meta: t('tag.port'), coords: x.coords })),
    ...regionEnergy.map((x) => ({ label: pickName(x.name), meta: `${x.capacity_mw} MW`, coords: x.coords })),
    ...regionIndustry.map((x) => ({ label: pickName(x.name), meta: x.sector, coords: x.coords })),
  ];

  const regionBasin = regCode ? (state.staticData.water?.basins || []).find((b) => b.region === regCode) : null;
  const basinId = sel.props?.basin || regionBasin?.id || null;
  const floodDaily = basinId ? state.live.flood?.[basinId] : null;

  const otherRegions = (state.staticData.regionsMeta || []).filter((r) => r.code !== regCode);
  const cmpMeta = ui.compareRegionCode ? (state.staticData.regionsMeta || []).find((r) => r.code === ui.compareRegionCode) : null;
  const cmpW = cmpMeta ? state.live.weather?.[cmpMeta.code] : null;
  const cmpD = cmpMeta ? state.live.dust?.[cmpMeta.code] : null;
  const cmpDams = cmpMeta ? (state.live.dams || []).filter((x) => x.region === cmpMeta.code).length : 0;

  const cmpHtml = regMeta ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.compare'))}</span></div>
      <select id="compare-select" class="fp-select" aria-label="Compare region with another region">
        <option value="">${escapeHtml(t('kpi.compareWith'))}</option>
        ${otherRegions.map((r) => `<option value="${escapeHtml(r.code)}" ${r.code === ui.compareRegionCode ? 'selected' : ''}>${escapeHtml(pickName(r.name))}</option>`).join('')}
      </select>
      ${cmpMeta ? `
        <table class="cmp-tbl tabular" id="compare-table">
          <thead><tr><th>${escapeHtml(t('kpi.metric'))}</th><th>${escapeHtml(pickName(regMeta.capital))}</th><th>${escapeHtml(pickName(cmpMeta.capital))}</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(t('kpi.pop'))}</td><td>${(regMeta.population / 1e6).toFixed(2)}M</td><td>${(cmpMeta.population / 1e6).toFixed(2)}M</td></tr>
            <tr><td>${escapeHtml(t('kpi.gdpShare'))}</td><td>${regMeta.gdp_share_pct}%</td><td>${cmpMeta.gdp_share_pct}%</td></tr>
            <tr><td>${escapeHtml(t('kpi.density'))}</td><td>${regMeta.density}/km²</td><td>${cmpMeta.density}/km²</td></tr>
            <tr><td>${escapeHtml(t('kpi.liveTemp'))}</td><td>${w ? `${w.temperature_2m.toFixed(1)}°C` : '—'}</td><td>${cmpW ? `${cmpW.temperature_2m.toFixed(1)}°C` : '—'}</td></tr>
            <tr><td>${escapeHtml(t('kpi.dust'))}</td><td>${d ? `${Math.round(d.dust)} µg` : '—'}</td><td>${cmpD ? `${Math.round(cmpD.dust)} µg` : '—'}</td></tr>
            <tr><td>${escapeHtml(t('kpi.liveDams'))}</td><td>${regionDams.length}</td><td>${cmpDams}</td></tr>
          </tbody>
        </table>
      ` : ''}
    </div>
  ` : '';

  const spatial = sel.coords ? computeNearestStrategicAssets(sel.coords, state) : null;
  const provAssets = sel.type === 'province' ? getProvinceContainedAssets(sel.id, state) : [];

  const spatialHtml = spatial ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.proximity'))}</span></div>
      <div class="kpi-grid" id="spatial-proximity-box">
        <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.nearestPort'))}</div><div class="kpi-val tabular">${spatial.port ? `${spatial.port.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(pickName(spatial.port?.item?.name) || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.nearestDam'))}</div><div class="kpi-val tabular">${spatial.dam ? `${spatial.dam.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(pickName(spatial.dam?.item?.name) || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.nearestAirport'))}</div><div class="kpi-val tabular">${spatial.airport ? `${spatial.airport.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(spatial.airport?.item?.id || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">${escapeHtml(t('kpi.gibraltar'))}</div><div class="kpi-val tabular">${spatial.gibraltarKm} km</div><div class="kpi-sub">${spatial.within150.length} ${escapeHtml(t('kpi.assets150'))}</div></div>
      </div>
    </div>
  ` : '';

  const provContainedHtml = sel.type === 'province' ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.contained'))}</span><span class="layer-cnt tabular">${provAssets.length}</span></div>
      <div class="asset-list" id="province-contained-list">
        ${provAssets.length ? provAssets.map((a) => `
          <div class="asset-row"><span>${escapeHtml(pickName(a.name))}</span><span class="asset-row-meta">${escapeHtml(a.meta)}</span></div>
        `).join('') : `<div class="kpi-card" style="font-size:11px;color:var(--ink-3)">${escapeHtml(t('kpi.noNodesInProv'))}</div>`}
      </div>
    </div>
  ` : '';

  body.innerHTML = `
    <div class="kpi-grid">${heroCards}</div>
    ${spatialHtml}
    ${provContainedHtml}
    ${sel.type === 'chain' && sel.props?.nodes?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.chainNodes'))}</span></div>
        <div class="briefing-metrics">${sel.props.nodes.map((n) => `<span class="bm-pill">${escapeHtml(n)}</span>`).join('')}</div>
      </div>
    ` : ''}
    ${regMeta?.pillars?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.pillars'))}</span></div>
        <div class="briefing-metrics">${regMeta.pillars.map((p) => `<span class="bm-pill">${escapeHtml(p)}</span>`).join('')}</div>
      </div>
    ` : ''}
    ${cmpHtml}
    ${daily?.temperature_2m_max?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.spark'))}</span></div>
        <div class="spark-box" id="dossier-spark"></div>
      </div>
    ` : ''}
    ${floodDaily?.river_discharge?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.flood'))} · ${escapeHtml(basinId.toUpperCase())} (m³/s)</span></div>
        <div class="spark-box" id="dossier-flood-spark"></div>
      </div>
    ` : ''}
    ${assets.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.assets'))}</span><span class="layer-cnt tabular">${assets.length}</span></div>
        <div class="asset-list">
          ${assets.slice(0, 10).map((a, i) => `
            <button class="asset-row" type="button" data-asset-i="${i}">
              <span>${escapeHtml(a.label)}</span>
              <span class="asset-row-meta tabular">${escapeHtml(a.meta)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;

  if (daily?.temperature_2m_max?.length) {
    renderSparklineSvg(document.getElementById('dossier-spark'), daily.temperature_2m_max, daily.time, '°C', '#2DD4BF');
  }
  if (floodDaily?.river_discharge?.length) {
    renderSparklineSvg(document.getElementById('dossier-flood-spark'), floodDaily.river_discharge, floodDaily.time, '', '#38BDF8');
  }

  document.getElementById('compare-select')?.addEventListener('change', (e) => {
    ui.compareRegionCode = e.target.value;
    rerender();
  });

  body.querySelectorAll('[data-asset-i]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = assets[Number(btn.dataset.assetI)];
      if (a?.coords) flyToCoords(a.coords, 8.8, 25);
    });
  });
}
