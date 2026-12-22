import { state, setSelected, emit } from '../state/store.js';
import { t, pickName, fmtNum } from '../i18n/index.js';
import { flyToCoords } from '../map/engine.js';
import { exportIntelCard } from './card-export.js';
import { exportStrategicBriefMd } from './report-export.js';
import { SOVEREIGNTY_CHAINS, TARGETS_2030 } from '../config/chains.js';
import { computeNearestStrategicAssets, getProvinceContainedAssets } from '../services/spatial.js';
import { escapeHtml, safeHttpsUrl } from '../utils/sanitize.js';

let activeDossierTab = 'all'; // 'all' | 'alerts' | 'strategy' | 'wire' | 'regions'
let regionSortBy = 'default'; // 'default' | 'temp' | 'dust' | 'pop'
let newsTopicFilter = 'all';
let territoryListMode = 'regions'; // 'regions' | 'provinces'
let compareRegionCode = '';

export function initDossier() {
  document.getElementById('btn-dossier-back')?.addEventListener('click', () => {
    compareRegionCode = '';
    setSelected(null);
  });
  document.getElementById('btn-export-card')?.addEventListener('click', () => exportIntelCard());
  document.getElementById('btn-export-md')?.addEventListener('click', () => exportStrategicBriefMd());
  renderDossier();
}

function renderSparklineSvg(containerEl, values, dates, unit = '°C', color = '#2DD4BF') {
  if (!containerEl || !values?.length || typeof d3 === 'undefined') return;
  const w = 290;
  const h = 72;
  const pad = { t: 10, r: 8, b: 18, l: 28 };

  const svg = d3.select(containerEl)
    .append('svg')
    .attr('class', 'spark-svg')
    .attr('viewBox', `0 0 ${w} ${h}`);

  const x = d3.scaleLinear().domain([0, values.length - 1]).range([pad.l, w - pad.r]);
  const minV = d3.min(values);
  const maxV = d3.max(values);
  const y = d3.scaleLinear().domain([minV - 1, maxV + 1]).range([h - pad.b, pad.t]);

  const area = d3.area()
    .x((_, i) => x(i))
    .y0(h - pad.b)
    .y1((d) => y(d))
    .curve(d3.curveMonotoneX);

  const line = d3.line()
    .x((_, i) => x(i))
    .y((d) => y(d))
    .curve(d3.curveMonotoneX);

  svg.append('path').datum(values).attr('fill', color).attr('fill-opacity', 0.14).attr('d', area);
  svg.append('path').datum(values).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2).attr('d', line);

  svg.selectAll('circle')
    .data(values)
    .enter()
    .append('circle')
    .attr('cx', (_, i) => x(i))
    .attr('cy', (d) => y(d))
    .attr('r', 2.6)
    .attr('fill', color);

  // Min/Max labels
  svg.append('text').attr('x', 2).attr('y', pad.t + 4).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(`${Math.round(maxV)}${unit}`);
  svg.append('text').attr('x', 2).attr('y', h - pad.b).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(`${Math.round(minV)}${unit}`);

  if (dates?.length) {
    svg.append('text').attr('x', pad.l).attr('y', h - 3).attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(dates[0].slice(5));
    svg.append('text').attr('x', w - pad.r).attr('y', h - 3).attr('text-anchor', 'end').attr('fill', 'var(--ink-3)').attr('font-size', 9).attr('font-family', 'var(--mono)').text(dates[dates.length - 1].slice(5));
  }
}

function renderNationalView(body) {
  const dams = state.live.dams || [];
  const validFills = dams.map((d) => d.fill).filter((v) => v !== null);
  const avgFill = validFills.length ? (validFills.reduce((a, b) => a + b, 0) / validFills.length) : null;

  const dustVals = Object.values(state.live.dust || {}).map((d) => d.dust).filter((v) => v !== undefined);
  const peakDust = dustVals.length ? Math.max(...dustVals) : null;

  const waveVals = Object.values(state.live.marine || {}).map((m) => m.wave_height).filter((v) => v !== undefined);
  const maxWave = waveVals.length ? Math.max(...waveVals) : null;

  const quakeStatus = state.health.quakes.status;
  const quakeText = quakeStatus === 'degraded' ? 'DEGRADED' : String(state.live.quakes?.length ?? '—');

  const damsWithYoy = dams
    .filter((d) => d.fill !== null && d.prevFill !== null && d.prevFill >= 0)
    .map((d) => ({ ...d, delta: Math.round(d.fill - d.prevFill) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 4);

  const news = (state.live.news || []).filter((n) => safeHttpsUrl(n.link));
  const flightsCount = state.live.flights?.length || 0;

  const sortedRegions = [...(state.staticData.regionsMeta || [])];
  if (regionSortBy === 'temp') {
    sortedRegions.sort((a, b) => (state.live.weather?.[b.code]?.temperature_2m ?? -99) - (state.live.weather?.[a.code]?.temperature_2m ?? -99));
  } else if (regionSortBy === 'dust') {
    sortedRegions.sort((a, b) => (state.live.dust?.[b.code]?.dust ?? -1) - (state.live.dust?.[a.code]?.dust ?? -1));
  } else if (regionSortBy === 'pop') {
    sortedRegions.sort((a, b) => (b.population || 0) - (a.population || 0));
  }

  const showKpis = activeDossierTab === 'all';
  const showAlerts = activeDossierTab === 'all' || activeDossierTab === 'alerts';
  const showStrategy = activeDossierTab === 'strategy';
  const showYoy = activeDossierTab === 'all' || activeDossierTab === 'alerts';
  const showWire = activeDossierTab === 'all' || activeDossierTab === 'wire';
  const showRegions = activeDossierTab === 'all' || activeDossierTab === 'regions';

  body.innerHTML = `
    <div class="dossier-tabs" role="tablist" aria-label="Dossier views">
      <button class="d-tab ${activeDossierTab === 'all' ? 'active' : ''}" type="button" data-dtab="all">Pulse</button>
      <button class="d-tab ${activeDossierTab === 'strategy' ? 'active' : ''}" type="button" data-dtab="strategy">Strategy</button>
      <button class="d-tab ${activeDossierTab === 'alerts' ? 'active' : ''}" type="button" data-dtab="alerts">Alerts (${state.alerts.length})</button>
      <button class="d-tab ${activeDossierTab === 'wire' ? 'active' : ''}" type="button" data-dtab="wire">Wire</button>
      <button class="d-tab ${activeDossierTab === 'regions' ? 'active' : ''}" type="button" data-dtab="regions">12R</button>
    </div>

    ${showStrategy ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">5 SOVEREIGNTY CHAINS (SYSTEMIC)</span></div>
        <div class="asset-list" id="chains-list">
          ${SOVEREIGNTY_CHAINS.map((c, i) => `
            <button class="alert-card info" type="button" data-chain-idx="${i}">
              <div class="alert-top">
                <span class="alert-badge">${escapeHtml(c.tag)}</span>
                <span class="alert-src">${c.layers.length} layers</span>
              </div>
              <div class="alert-msg">${escapeHtml(pickName(c.name))}</div>
              <div class="alert-meta">${escapeHtml(c.riskCheck(state))}</div>
            </button>
          `).join('')}
        </div>
      </div>

      <div>
        <div class="sec-hdr"><span class="sec-title">VISION 2030 TRAJECTORIES</span></div>
        <div class="asset-list" id="targets-2030-list">
          ${TARGETS_2030.map((tg) => {
            const pct = Math.min(100, Math.round((tg.current / tg.target) * 100));
            return `
              <div class="kpi-card">
                <div class="dam-gauge-wrap">
                  <div class="dam-gauge-top">
                    <span style="font-size:11.5px;font-weight:600">${escapeHtml(pickName(tg.label))}</span>
                    <span class="tabular" style="font-family:var(--mono);font-size:11px;color:${tg.color}">${tg.current} / ${tg.target} ${tg.unit}</span>
                  </div>
                  <div class="dam-gauge-track"><div class="dam-gauge-fill" style="width:${pct}%;background:${tg.color}"></div></div>
                  <div class="kpi-sub">${escapeHtml(tg.note)} (${pct}%)</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${state.live.macro?.series ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">WORLD BANK 10-YEAR MACRO (MAR)</span></div>
        <div class="asset-list" id="macro-wb-list">
          ${Object.entries(state.live.macro.series).map(([k, s]) => {
            const last = s.points?.[s.points.length - 1];
            return `
              <div class="spark-box">
                <div class="dam-gauge-top" style="margin-bottom:4px">
                  <span style="font-size:11px;font-weight:600">${escapeHtml(s.label)}</span>
                  <span class="tabular" style="font-family:var(--mono);font-size:11.5px;color:var(--accent)">${last ? `${last.value}${s.unit} (${last.year})` : '—'}</span>
                </div>
                <div id="wb-spark-${k}"></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>` : ''}

      ${state.live.history?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">DAILY ARCHIVE (${state.live.history.length}d)</span></div>
        <div class="kpi-card" id="history-summary">
          <div class="kpi-sub">Latest snapshot: <strong>${escapeHtml(state.live.history[state.live.history.length - 1].date)}</strong> · Avg Dam: ${state.live.history[state.live.history.length - 1].avgDamFill ?? '—'}% · Flights: ${state.live.history[state.live.history.length - 1].flights ?? 0}</div>
        </div>
      </div>` : ''}
    ` : ''}

    ${showKpis ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${t('sec.kpis')}</span></div>
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.pop')}</div>
          <div class="kpi-val tabular">36.83M</div>
          <div class="kpi-sub">12 Regions · 75 Prov.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.dams')}</div>
          <div class="kpi-val tabular">${avgFill !== null ? `${avgFill.toFixed(1)}%` : '—'}</div>
          <div class="kpi-sub">${dams.length} dams (${state.health.dams.status.toUpperCase()})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.quake')}</div>
          <div class="kpi-val tabular">${quakeText}</div>
          <div class="kpi-sub">USGS M≥2.5</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.dust')}</div>
          <div class="kpi-val tabular">${peakDust !== null ? `${Math.round(peakDust)} µg` : '—'}</div>
          <div class="kpi-sub">CAMS Saharan Dust</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.swell')}</div>
          <div class="kpi-val tabular">${maxWave !== null ? `${maxWave.toFixed(1)} m` : '—'}</div>
          <div class="kpi-sub">7 Strategic Ports</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${t('kpi.hazards')}</div>
          <div class="kpi-val tabular">${state.health.eonet.status === 'degraded' ? 'DEGRADED' : state.live.eonet.length}</div>
          <div class="kpi-sub">NASA EONET v3</div>
        </div>
      </div>
    </div>` : ''}

    ${showAlerts ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${t('sec.alerts')}</span><span class="layer-cnt tabular">${state.alerts.length}</span></div>
      <div class="alert-list" id="alert-list-box">
        ${state.alerts.length ? state.alerts.map((a, i) => `
          <button class="alert-card ${a.severity}" type="button" data-alert="${i}">
            <div class="alert-top">
              <span class="alert-badge">${escapeHtml(a.badge)}</span>
              <span class="alert-src">${escapeHtml(a.source)}</span>
            </div>
            <div class="alert-msg">${escapeHtml(a.title)}</div>
            <div class="alert-meta">${escapeHtml(a.meta)}</div>
          </button>
        `).join('') : `<div class="kpi-card" style="font-size:11.5px;color:var(--ink-2)">${t('empty.alerts')}</div>`}
      </div>
    </div>` : ''}

    ${showYoy && damsWithYoy.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">DAM RECOVERY · YoY DELTA</span></div>
        <div class="asset-list" id="yoy-dams-list">
          ${damsWithYoy.map((d, i) => {
            const pct = Math.max(0, Math.min(100, Math.round(d.fill)));
            const barColor = pct < 25 ? 'var(--danger)' : pct < 50 ? 'var(--signal)' : 'var(--accent)';
            return `
            <button class="asset-row" type="button" data-yoy-dam="${i}">
              <div class="dam-gauge-wrap">
                <div class="dam-gauge-top">
                  <span>${escapeHtml(pickName(d.name))}</span>
                  <span class="tabular">${pct}% <span class="${d.delta >= 0 ? 'delta-up' : 'delta-dn'}">${d.delta >= 0 ? '+' : ''}${d.delta} pts</span></span>
                </div>
                <div class="dam-gauge-track"><div class="dam-gauge-fill" style="width:${pct}%;background:${barColor}"></div></div>
              </div>
            </button>
          `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    ${showWire && news.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">MOROCCO LIVE WIRE (RSS)</span><span class="layer-cnt tabular">${news.length}${flightsCount ? ` · ✈ ${flightsCount}` : ''}</span></div>
        ${activeDossierTab === 'wire' ? `
          <div class="sort-pills" style="margin-bottom:8px;flex-wrap:wrap">
            ${['all', 'water', 'energy', 'economy', 'maritime', '2030', 'climate'].map((tp) => `
              <button class="sort-pill ${newsTopicFilter === tp ? 'active' : ''}" type="button" data-ntopic="${tp}">${tp.toUpperCase()}</button>
            `).join('')}
          </div>
        ` : ''}
        <div class="asset-list" id="news-wire-list">
          ${news.filter((n) => activeDossierTab !== 'wire' || newsTopicFilter === 'all' || n.topic === newsTopicFilter).slice(0, activeDossierTab === 'wire' ? 16 : 6).map((n) => `
            <a class="asset-row" href="${escapeHtml(safeHttpsUrl(n.link))}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:inherit;flex-direction:column;align-items:flex-start;gap:3px">
              <span style="font-weight:500;line-height:1.3">${escapeHtml(n.title)}</span>
              <span class="layer-cnt">${escapeHtml(n.source)}${n.place ? ` · 📍 ${escapeHtml(n.place)}` : ''}${n.topic && n.topic !== 'general' ? ` · #${escapeHtml(n.topic)}` : ''}</span>
            </a>
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${showRegions ? `
    <div>
      <div class="sec-hdr">
        <span class="sec-title">${territoryListMode === 'provinces' ? '75 PROVINCES (RGPH 2024)' : t('sec.regions')}</span>
        <div class="sort-pills">
          ${activeDossierTab === 'regions' ? `<button class="sort-pill ${territoryListMode === 'provinces' ? 'active' : ''}" type="button" data-tmode="toggle">${territoryListMode === 'provinces' ? '12R' : '75P'}</button>` : ''}
          <button class="sort-pill ${regionSortBy === 'pop' ? 'active' : ''}" type="button" data-rsort="pop">Pop</button>
          <button class="sort-pill ${regionSortBy === 'temp' ? 'active' : ''}" type="button" data-rsort="temp">°C</button>
          <button class="sort-pill ${regionSortBy === 'dust' ? 'active' : ''}" type="button" data-rsort="dust">Dust</button>
        </div>
      </div>
      <div class="asset-list" id="regions-quick-list">
        ${territoryListMode === 'provinces' && activeDossierTab === 'regions'
          ? (state.staticData.provincesGeo?.features || []).map((f) => {
              const p = f.properties;
              const lbl = state.lang === 'ar' ? (p.name_ar || p.name_fr) : p.name_fr;
              return `
                <button class="asset-row" type="button" data-prov="${escapeHtml(p.code)}">
                  <span>${escapeHtml(lbl)}</span>
                  <span class="asset-row-meta tabular">${escapeHtml(p.code)}</span>
                </button>
              `;
            }).join('')
          : sortedRegions.map((r) => {
              const w = state.live.weather?.[r.code];
              const d = state.live.dust?.[r.code];
              const reading = w ? `${Math.round(w.temperature_2m)}°C · ${d ? Math.round(d.dust) : '—'}µg` : fmtNum(r.population);
              return `
                <button class="asset-row" type="button" data-reg="${r.code}">
                  <span>${escapeHtml(pickName(r.name))}</span>
                  <span class="asset-row-meta tabular">${reading}</span>
                </button>
              `;
            }).join('')}
      </div>
    </div>` : ''}
  `;

  body.querySelectorAll('[data-dtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeDossierTab = btn.dataset.dtab;
      renderDossier();
    });
  });

  body.querySelectorAll('[data-rsort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      regionSortBy = regionSortBy === btn.dataset.rsort ? 'default' : btn.dataset.rsort;
      renderDossier();
    });
  });

  body.querySelectorAll('[data-ntopic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      newsTopicFilter = btn.dataset.ntopic;
      renderDossier();
    });
  });

  body.querySelectorAll('[data-tmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      territoryListMode = territoryListMode === 'provinces' ? 'regions' : 'provinces';
      renderDossier();
    });
  });

  body.querySelectorAll('[data-prov]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = (state.staticData.provincesGeo?.features || []).find((x) => x.properties.code === btn.dataset.prov);
      if (!f) return;
      const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0]?.[0];
      const pt = ring?.[0] || [-6.85, 33.9];
      const lbl = state.lang === 'ar' ? (f.properties.name_ar || f.properties.name_fr) : f.properties.name_fr;
      setSelected({ type: 'province', id: f.properties.code, name: lbl, regionCode: f.properties.code.slice(0, 5), coords: pt, props: f.properties });
      flyToCoords(pt, 8.2, 24);
    });
  });

  // Render World Bank 10-year D3 sparklines when Strategy tab is open
  if (showStrategy && state.live.macro?.series) {
    Object.entries(state.live.macro.series).forEach(([k, s]) => {
      const vals = (s.points || []).map((p) => p.value);
      const yrs = (s.points || []).map((p) => `0000-${p.year}`);
      if (vals.length) renderSparklineSvg(document.getElementById(`wb-spark-${k}`), vals, yrs, s.unit, '#38BDF8');
    });
  }

  body.querySelectorAll('[data-chain-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chain = SOVEREIGNTY_CHAINS[Number(btn.dataset.chainIdx)];
      if (!chain) return;
      state.activeLayers = new Set(chain.layers);
      state.choropleth = chain.choropleth;
      emit('layers');
      emit('choropleth');
      flyToCoords(chain.center, chain.zoom, chain.pitch);
      setSelected({ type: 'chain', id: chain.id, name: pickName(chain.name), coords: chain.center, props: chain });
    });
  });

  body.querySelectorAll('[data-yoy-dam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = damsWithYoy[Number(btn.dataset.yoyDam)];
      if (!d) return;
      flyToCoords(d.coords, 8.4, 24);
      setSelected({ type: 'dam', id: d.id, name: pickName(d.name), regionCode: d.region, coords: d.coords, props: { ...d, type: 'dam' } });
    });
  });

  body.querySelectorAll('[data-alert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = state.alerts[Number(btn.dataset.alert)];
      if (a?.coords) flyToCoords(a.coords, 8.2, 24);
      if (a?.entity) setSelected({ ...a.entity, name: a.title, props: a.entity.data });
    });
  });

  body.querySelectorAll('[data-reg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const reg = state.staticData.regionsMeta.find((r) => r.code === btn.dataset.reg);
      if (!reg) return;
      setSelected({ type: 'region', id: reg.code, name: pickName(reg.name), regionCode: reg.code, coords: reg.coords, props: reg });
      flyToCoords(reg.coords, 7.2, 20);
    });
  });
}

function renderEntityView(body, sel) {
  const regCode = sel.regionCode || (sel.id?.startsWith('MA-') ? sel.id.slice(0, 5) : null);
  const regMeta = (state.staticData.regionsMeta || []).find((r) => r.code === regCode);
  const w = regCode ? state.live.weather?.[regCode] : null;
  const d = regCode ? state.live.dust?.[regCode] : null;
  const daily = regCode ? state.live.weatherDaily?.[regCode] : null;

  // Gather strategic assets in this region
  const regionDams = regCode ? (state.live.dams || []).filter((x) => x.region === regCode) : [];
  const regionPorts = regCode ? (state.staticData.maritime?.ports || []).filter((x) => x.region === regCode) : [];
  const regionDesal = regCode ? (state.staticData.water?.desalination || []).filter((x) => x.region === regCode) : [];
  const regionEnergy = regCode ? [...(state.staticData.energy?.solar || []), ...(state.staticData.energy?.wind || [])].filter((x) => x.region === regCode) : [];
  const regionIndustry = regCode ? (state.staticData.industry?.hubs || []).filter((x) => x.region === regCode) : [];

  let heroCards = '';
  if (sel.type === 'dam' && sel.props) {
    const hasYoy = sel.props.prevFill !== undefined && sel.props.prevFill !== null && sel.props.prevFill >= 0;
    const delta = hasYoy ? Math.round(sel.props.fill - sel.props.prevFill) : null;
    heroCards = `
      <div class="kpi-card"><div class="kpi-lbl">Fill Rate</div><div class="kpi-val tabular">${sel.props.fill >= 0 ? `${Math.round(sel.props.fill)}%` : '—'}</div><div class="kpi-sub">${hasYoy ? `<span class="${delta >= 0 ? 'delta-up' : 'delta-dn'}">${delta >= 0 ? '+' : ''}${delta} pts YoY</span> (was ${Math.round(sel.props.prevFill)}%)` : `Basin: ${sel.props.basin || '—'}`}</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Water Reserve</div><div class="kpi-val tabular">${sel.props.volume ?? '—'} Mm³</div><div class="kpi-sub">Basin: ${sel.props.basin || '—'} · ${sel.props.date || ''}</div></div>
    `;
  } else if (sel.type === 'port' && sel.props) {
    const m = state.live.marine?.[sel.id];
    heroCards = `
      <div class="kpi-card"><div class="kpi-lbl">Live Wave Height</div><div class="kpi-val tabular">${typeof m?.wave_height === 'number' ? `${m.wave_height.toFixed(1)} m` : '—'}</div><div class="kpi-sub">Open-Meteo Marine</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Sea Surface Temp</div><div class="kpi-val tabular">${typeof m?.sea_surface_temperature === 'number' ? `${m.sea_surface_temperature.toFixed(1)}°C` : '—'}</div><div class="kpi-sub">${escapeHtml(sel.props.role || '')}</div></div>
    `;
  } else if (sel.type === 'flight' && sel.props) {
    heroCards = `
      <div class="kpi-card"><div class="kpi-lbl">Origin Country</div><div class="kpi-val" style="font-size:15px">${escapeHtml(sel.props.origin || '—')}</div><div class="kpi-sub">OpenSky Live Airspace</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Altitude / Speed</div><div class="kpi-val tabular">${Math.round(sel.props.altitude || 0)} m</div><div class="kpi-sub">${Math.round((sel.props.velocity || 0) * 3.6)} km/h · HDG ${sel.props.heading ?? 0}°</div></div>
    `;
  } else if (sel.type === 'chain' && sel.props) {
    heroCards = `
      <div class="kpi-card" style="grid-column:1 / -1">
        <div class="kpi-lbl">${escapeHtml(sel.props.tag)}</div>
        <div style="font-size:12px;color:var(--ink-2);line-height:1.45;margin-top:4px">${escapeHtml(pickName(sel.props.summary))}</div>
        <div class="kpi-sub" style="margin-top:8px;color:var(--accent)">Live Check: ${escapeHtml(sel.props.riskCheck(state))}</div>
      </div>
    `;
  } else if (sel.type === 'news' && sel.props) {
    const safeLink = safeHttpsUrl(sel.props.link);
    heroCards = `
      <div class="kpi-card" style="grid-column:1 / -1">
        <div class="kpi-lbl">${escapeHtml(sel.props.source || 'RSS')} · ${escapeHtml(sel.props.place || '')}</div>
        <div style="font-size:12.5px;font-weight:600;margin-top:4px;line-height:1.4">${escapeHtml(sel.props.name)}</div>
        ${safeLink ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="chip-btn compact" style="margin-top:9px;text-decoration:none">Read Original Article ↗</a>` : ''}
      </div>
    `;
  } else if (sel.type === 'quake' && sel.props) {
    heroCards = `
      <div class="kpi-card"><div class="kpi-lbl">Magnitude</div><div class="kpi-val tabular">M${Number(sel.props.mag).toFixed(1)}</div><div class="kpi-sub">USGS Seismic CDN</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Depth</div><div class="kpi-val tabular">${Math.round(sel.props.depth || 10)} km</div><div class="kpi-sub">${sel.props.time ? new Date(sel.props.time).toISOString().slice(0, 16) : ''}</div></div>
    `;
  } else {
    heroCards = `
      <div class="kpi-card"><div class="kpi-lbl">${t('kpi.pop')}</div><div class="kpi-val tabular">${regMeta ? fmtNum(regMeta.population) : '—'}</div><div class="kpi-sub">${regMeta ? `${regMeta.gdp_share_pct}% National GDP` : ''}</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Live Weather</div><div class="kpi-val tabular">${w ? `${w.temperature_2m.toFixed(1)}°C` : '—'}</div><div class="kpi-sub">${w ? `Wind ${Math.round(w.wind_speed_10m)} km/h` : 'Open-Meteo'}</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Saharan Dust</div><div class="kpi-val tabular">${d ? `${Math.round(d.dust)} µg` : '—'}</div><div class="kpi-sub">${d ? `PM2.5: ${Math.round(d.pm2_5 ?? 0)} · AQI ${d.european_aqi ?? '—'}` : 'CAMS'}</div></div>
      <div class="kpi-card"><div class="kpi-lbl">Density</div><div class="kpi-val tabular">${regMeta ? `${regMeta.density}/km²` : '—'}</div><div class="kpi-sub">${regMeta ? `${fmtNum(regMeta.area_km2)} km²` : ''}</div></div>
    `;
  }

  const assets = [
    ...regionDams.map((x) => ({ label: pickName(x.name), meta: `${Math.round(x.fill ?? 0)}% · Dam`, coords: x.coords })),
    ...regionDesal.map((x) => ({ label: pickName(x.name), meta: `${x.capacity_m3_yr}M m³ · Desal`, coords: x.coords })),
    ...regionPorts.map((x) => ({ label: pickName(x.name), meta: 'Port', coords: x.coords })),
    ...regionEnergy.map((x) => ({ label: pickName(x.name), meta: `${x.capacity_mw} MW`, coords: x.coords })),
    ...regionIndustry.map((x) => ({ label: pickName(x.name), meta: x.sector, coords: x.coords })),
  ];

  const regionBasin = regCode ? (state.staticData.water?.basins || []).find((b) => b.region === regCode) : null;
  const basinId = sel.props?.basin || regionBasin?.id || null;
  const floodDaily = basinId ? state.live.flood?.[basinId] : null;

  const otherRegions = (state.staticData.regionsMeta || []).filter((r) => r.code !== regCode);
  const cmpMeta = compareRegionCode ? (state.staticData.regionsMeta || []).find((r) => r.code === compareRegionCode) : null;
  const cmpW = cmpMeta ? state.live.weather?.[cmpMeta.code] : null;
  const cmpD = cmpMeta ? state.live.dust?.[cmpMeta.code] : null;
  const cmpDams = cmpMeta ? (state.live.dams || []).filter((x) => x.region === cmpMeta.code).length : 0;

  const cmpHtml = regMeta ? `
    <div>
      <div class="sec-hdr">
        <span class="sec-title">1v1 TERRITORIAL COMPARATOR</span>
      </div>
      <select id="compare-select" class="fp-select" aria-label="Compare region with another region">
        <option value="">Compare ${escapeHtml(pickName(regMeta.name))} with...</option>
        ${otherRegions.map((r) => `<option value="${r.code}" ${r.code === compareRegionCode ? 'selected' : ''}>${escapeHtml(pickName(r.name))}</option>`).join('')}
      </select>
      ${cmpMeta ? `
        <table class="cmp-tbl tabular" id="compare-table">
          <thead><tr><th>Metric</th><th>${escapeHtml(pickName(regMeta.capital))}</th><th>${escapeHtml(pickName(cmpMeta.capital))}</th></tr></thead>
          <tbody>
            <tr><td>Pop. 2024</td><td>${(regMeta.population / 1e6).toFixed(2)}M</td><td>${(cmpMeta.population / 1e6).toFixed(2)}M</td></tr>
            <tr><td>GDP Share</td><td>${regMeta.gdp_share_pct}%</td><td>${cmpMeta.gdp_share_pct}%</td></tr>
            <tr><td>Density</td><td>${regMeta.density}/km²</td><td>${cmpMeta.density}/km²</td></tr>
            <tr><td>Live Temp</td><td>${w ? `${w.temperature_2m.toFixed(1)}°C` : '—'}</td><td>${cmpW ? `${cmpW.temperature_2m.toFixed(1)}°C` : '—'}</td></tr>
            <tr><td>Saharan Dust</td><td>${d ? `${Math.round(d.dust)} µg` : '—'}</td><td>${cmpD ? `${Math.round(cmpD.dust)} µg` : '—'}</td></tr>
            <tr><td>Live Dams</td><td>${regionDams.length}</td><td>${cmpDams}</td></tr>
          </tbody>
        </table>
      ` : ''}
    </div>
  ` : '';

  const spatial = sel.coords ? computeNearestStrategicAssets(sel.coords, state) : null;
  const provAssets = sel.type === 'province' ? getProvinceContainedAssets(sel.id, state) : [];

  const spatialHtml = spatial ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">GEODESIC PROXIMITY (50/150 km)</span></div>
      <div class="kpi-grid" id="spatial-proximity-box">
        <div class="kpi-card"><div class="kpi-lbl">Nearest Port</div><div class="kpi-val tabular">${spatial.port ? `${spatial.port.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(pickName(spatial.port?.item?.name) || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">Nearest Dam</div><div class="kpi-val tabular">${spatial.dam ? `${spatial.dam.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(pickName(spatial.dam?.item?.name) || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">Nearest Airport</div><div class="kpi-val tabular">${spatial.airport ? `${spatial.airport.km} km` : '—'}</div><div class="kpi-sub">${escapeHtml(spatial.airport?.item?.id || '')}</div></div>
        <div class="kpi-card"><div class="kpi-lbl">Strait of Gibraltar</div><div class="kpi-val tabular">${spatial.gibraltarKm} km</div><div class="kpi-sub">${spatial.within150.length} assets within 150 km</div></div>
      </div>
    </div>
  ` : '';

  const provContainedHtml = sel.type === 'province' ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">CONTAINED IN PROVINCE (POINT-IN-POLYGON)</span><span class="layer-cnt tabular">${provAssets.length}</span></div>
      <div class="asset-list" id="province-contained-list">
        ${provAssets.length ? provAssets.map((a) => `
          <div class="asset-row"><span>${escapeHtml(pickName(a.name))}</span><span class="asset-row-meta">${escapeHtml(a.meta)}</span></div>
        `).join('') : `<div class="kpi-card" style="font-size:11px;color:var(--ink-3)">No major national nodes inside this province polygon — see nearest assets above.</div>`}
      </div>
    </div>
  ` : '';

  body.innerHTML = `
    <div class="kpi-grid">${heroCards}</div>

    ${spatialHtml}
    ${provContainedHtml}

    ${sel.type === 'chain' && sel.props?.nodes?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">CRITICAL CHAIN NODES</span></div>
        <div class="briefing-metrics">${sel.props.nodes.map((n) => `<span class="bm-pill">${escapeHtml(n)}</span>`).join('')}</div>
      </div>
    ` : ''}

    ${regMeta?.pillars?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${t('sec.pillars')}</span></div>
        <div class="briefing-metrics">${regMeta.pillars.map((p) => `<span class="bm-pill">${escapeHtml(p)}</span>`).join('')}</div>
      </div>
    ` : ''}

    ${cmpHtml}

    ${daily?.temperature_2m_max?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${t('sec.spark')}</span></div>
        <div class="spark-box" id="dossier-spark"></div>
      </div>
    ` : ''}

    ${floodDaily?.river_discharge?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">7-DAY BASIN DISCHARGE · ${basinId.toUpperCase()} (m³/s)</span></div>
        <div class="spark-box" id="dossier-flood-spark"></div>
      </div>
    ` : ''}

    ${assets.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${t('sec.assets')}</span><span class="layer-cnt tabular">${assets.length}</span></div>
        <div class="asset-list">
          ${assets.slice(0, 10).map((a, i) => `
            <button class="asset-row" type="button" data-asset-i="${i}">
              <span>${a.label}</span>
              <span class="asset-row-meta tabular">${a.meta}</span>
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
    compareRegionCode = e.target.value;
    renderDossier();
  });

  body.querySelectorAll('[data-asset-i]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = assets[Number(btn.dataset.assetI)];
      if (a?.coords) flyToCoords(a.coords, 8.8, 25);
    });
  });
}

export function renderDossier() {
  const kicker = document.getElementById('dossier-kicker');
  const title = document.getElementById('dossier-title');
  const backBtn = document.getElementById('btn-dossier-back');
  const body = document.getElementById('dossier-body');
  if (!body) return;

  if (!state.selected) {
    if (kicker) kicker.textContent = t('dossier.national');
    if (title) title.textContent = t('dossier.kingdom');
    backBtn?.classList.add('hidden');
    renderNationalView(body);
  } else {
    if (document.body.classList.contains('dossier-closed')) {
      document.body.classList.remove('dossier-closed');
      document.getElementById('btn-dossier-toggle')?.setAttribute('aria-pressed', 'true');
    }
    if (kicker) kicker.textContent = `${state.selected.type.toUpperCase()} DOSSIER`;
    if (title) title.textContent = state.selected.name || state.selected.id;
    backBtn?.classList.remove('hidden');
    renderEntityView(body, state.selected);
  }
}
