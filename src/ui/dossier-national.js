import { state, setSelected, emit } from '../state/store.js';
import { t, pickName, fmtNum } from '../i18n/index.js';
import { flyToCoords } from '../map/engine.js';
import { SOVEREIGNTY_CHAINS, TARGETS_2030 } from '../config/chains.js';
import { escapeHtml, safeHttpsUrl } from '../utils/sanitize.js';
import { renderSparklineSvg } from './sparkline.js';

function deduplicateNews(rawNews) {
  const seen = new Set();
  const out = [];
  for (const n of rawNews || []) {
    if (!safeHttpsUrl(n.link)) continue;
    const key = String(n.title || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim().slice(0, 48);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(n);
  }
  return out;
}

function buildDailyBriefLines(avgFill, critDams, peakDust, maxWave) {
  const lang = state.lang;
  const fillTxt = avgFill !== null ? `${avgFill.toFixed(1)}%` : '—';
  const dustTxt = peakDust !== null ? `${Math.round(peakDust)} µg/m³` : '—';
  const waveTxt = maxWave !== null ? `${maxWave.toFixed(1)} m` : '—';
  const alertCount = state.alerts.length;

  if (lang === 'fr') {
    return [
      `Hydrique : remplissage moyen à ${fillTxt} (${critDams} barrage(s) sous 25%).`,
      `Atmosphère & Mer : pic poussières à ${dustTxt} · houle max ports à ${waveTxt}.`,
      `Vigie : ${alertCount} alerte(s) physique(s) active(s) sur les flux vérifiés.`,
    ];
  }
  if (lang === 'ar') {
    return [
      `الماء: متوسط الملء ${fillTxt} (${critDams} سدود تحت عتبة 25%).`,
      `الجو والبحر: ذروة الغبار ${dustTxt} · أقصى علو موج ${waveTxt}.`,
      `اليقظة: ${alertCount} تنبيهات ميدانية نشطة على المصادر المباشرة.`,
    ];
  }
  return [
    `Water: national dam average at ${fillTxt} (${critDams} dam(s) below 25%).`,
    `Atmosphere & Sea: peak Saharan dust ${dustTxt} · max port swell ${waveTxt}.`,
    `Watch: ${alertCount} active physical threshold alert(s) across verified feeds.`,
  ];
}

export function renderNationalView(body, ui, rerender) {
  const dams = state.live.dams || [];
  const validFills = dams.map((d) => d.fill).filter((v) => v !== null);
  const avgFill = validFills.length ? (validFills.reduce((a, b) => a + b, 0) / validFills.length) : null;
  const critDams = validFills.filter((v) => v < 25).length;

  const dustVals = Object.values(state.live.dust || {}).map((d) => d.dust).filter((v) => v !== undefined);
  const peakDust = dustVals.length ? Math.max(...dustVals) : null;

  const waveVals = Object.values(state.live.marine || {}).map((m) => m.wave_height).filter((v) => v !== undefined);
  const maxWave = waveVals.length ? Math.max(...waveVals) : null;

  const quakeText = state.health.quakes.status === 'degraded' ? 'DEGRADED' : String(state.live.quakes?.length ?? '—');
  const damsWithYoy = dams
    .filter((d) => d.fill !== null && d.prevFill !== null && d.prevFill >= 0)
    .map((d) => ({ ...d, delta: Math.round(d.fill - d.prevFill) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 4);

  const news = deduplicateNews(state.live.news);
  const flightsCount = state.live.flights?.length || 0;
  const briefLines = buildDailyBriefLines(avgFill, critDams, peakDust, maxWave);

  const sortedRegions = [...(state.staticData.regionsMeta || [])];
  if (ui.regionSortBy === 'temp') {
    sortedRegions.sort((a, b) => (state.live.weather?.[b.code]?.temperature_2m ?? -99) - (state.live.weather?.[a.code]?.temperature_2m ?? -99));
  } else if (ui.regionSortBy === 'dust') {
    sortedRegions.sort((a, b) => (state.live.dust?.[b.code]?.dust ?? -1) - (state.live.dust?.[a.code]?.dust ?? -1));
  } else if (ui.regionSortBy === 'pop') {
    sortedRegions.sort((a, b) => (b.population || 0) - (a.population || 0));
  }

  const tab = ui.activeDossierTab;
  const showKpis = tab === 'all';
  const showAlerts = tab === 'all' || tab === 'alerts';
  const showStrategy = tab === 'strategy';
  const showYoy = tab === 'all' || tab === 'alerts';
  const showWire = tab === 'all' || tab === 'wire';
  const showRegions = tab === 'all' || tab === 'regions';

  body.innerHTML = `
    <div class="dossier-tabs" role="tablist" aria-label="Dossier views">
      <button class="d-tab ${tab === 'all' ? 'active' : ''}" type="button" data-dtab="all">${escapeHtml(t('tab.pulse'))}</button>
      <button class="d-tab ${tab === 'strategy' ? 'active' : ''}" type="button" data-dtab="strategy">${escapeHtml(t('tab.strategy'))}</button>
      <button class="d-tab ${tab === 'alerts' ? 'active' : ''}" type="button" data-dtab="alerts">${escapeHtml(t('tab.alerts'))} (${state.alerts.length})</button>
      <button class="d-tab ${tab === 'wire' ? 'active' : ''}" type="button" data-dtab="wire">${escapeHtml(t('tab.wire'))}</button>
      <button class="d-tab ${tab === 'regions' ? 'active' : ''}" type="button" data-dtab="regions">${escapeHtml(t('tab.regions'))}</button>
    </div>

    ${showStrategy ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.chains'))}</span></div>
        <div class="asset-list" id="chains-list">
          ${SOVEREIGNTY_CHAINS.map((c, i) => `
            <button class="alert-card info" type="button" data-chain-idx="${i}">
              <div class="alert-top">
                <span class="alert-badge">${escapeHtml(pickName(c.tag))}</span>
                <span class="alert-src">${c.layers.length} ${escapeHtml(t('kpi.layers'))}</span>
              </div>
              <div class="alert-msg">${escapeHtml(pickName(c.name))}</div>
              <div class="alert-meta">${escapeHtml(c.riskCheck(state))}</div>
            </button>
          `).join('')}
        </div>
      </div>

      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.targets2030'))}</span></div>
        <div class="asset-list" id="targets-2030-list">
          ${TARGETS_2030.map((tg) => {
            const pct = Math.min(100, Math.round((tg.current / tg.target) * 100));
            return `
              <div class="kpi-card">
                <div class="dam-gauge-wrap">
                  <div class="dam-gauge-top">
                    <span style="font-size:11.5px;font-weight:600">${escapeHtml(pickName(tg.label))}</span>
                    <span class="tabular" style="font-family:var(--mono);font-size:11px;color:${tg.color}">${tg.current} / ${tg.target} ${escapeHtml(tg.unit)}</span>
                  </div>
                  <div class="dam-gauge-track"><div class="dam-gauge-fill" style="width:${pct}%;background:${tg.color}"></div></div>
                  <div class="kpi-sub">${escapeHtml(pickName(tg.note))} (${pct}%)</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${state.live.macro?.series ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.macro'))}</span></div>
        <div class="asset-list" id="macro-wb-list">
          ${Object.entries(state.live.macro.series).map(([k, s]) => {
            const last = s.points?.[s.points.length - 1];
            return `
              <div class="spark-box">
                <div class="dam-gauge-top" style="margin-bottom:4px">
                  <span style="font-size:11px;font-weight:600">${escapeHtml(s.label)}</span>
                  <span class="tabular" style="font-family:var(--mono);font-size:11.5px;color:var(--accent)">${last ? `${last.value}${escapeHtml(s.unit)} (${last.year})` : '—'}</span>
                </div>
                <div id="wb-spark-${escapeHtml(k)}"></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>` : ''}

      ${state.live.history?.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.history'))} (${state.live.history.length}d)</span></div>
        <div class="kpi-card" id="history-summary">
          <div class="kpi-sub">${escapeHtml(state.live.history[state.live.history.length - 1].date)} · ${escapeHtml(t('kpi.dams'))}: ${state.live.history[state.live.history.length - 1].avgDamFill ?? '—'}% · ✈ ${state.live.history[state.live.history.length - 1].flights ?? 0}</div>
        </div>
      </div>` : ''}
    ` : ''}

    ${showKpis ? `
    <div id="daily-brief-card" class="brief-card">
      <div class="kpi-lbl">${escapeHtml(t('sec.brief'))}</div>
      ${briefLines.map((ln) => `<div style="font-size:11.5px;color:var(--ink-2);line-height:1.45;margin-top:3px">• ${escapeHtml(ln)}</div>`).join('')}
    </div>

    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.kpis'))}</span></div>
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.pop'))}</div>
          <div class="kpi-val tabular">36.83M</div>
          <div class="kpi-sub">12R · 75P</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.dams'))}</div>
          <div class="kpi-val tabular">${avgFill !== null ? `${avgFill.toFixed(1)}%` : '—'}</div>
          <div class="kpi-sub">${dams.length} (${escapeHtml(state.health.dams.status.toUpperCase())})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.quake'))}</div>
          <div class="kpi-val tabular">${escapeHtml(quakeText)}</div>
          <div class="kpi-sub">USGS M≥2.5</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.dust'))}</div>
          <div class="kpi-val tabular">${peakDust !== null ? `${Math.round(peakDust)} µg` : '—'}</div>
          <div class="kpi-sub">CAMS</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.swell'))}</div>
          <div class="kpi-val tabular">${maxWave !== null ? `${maxWave.toFixed(1)} m` : '—'}</div>
          <div class="kpi-sub">7 Ports</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.hazards'))}</div>
          <div class="kpi-val tabular">${state.health.eonet.status === 'degraded' ? 'DEGRADED' : state.live.eonet.length}</div>
          <div class="kpi-sub">NASA EONET v3</div>
        </div>
      </div>
    </div>` : ''}

    ${showAlerts ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.alerts'))}</span><span class="layer-cnt tabular">${state.alerts.length}</span></div>
      <div class="alert-list" id="alert-list-box">
        ${state.alerts.length ? state.alerts.map((a, i) => `
          <button class="alert-card ${escapeHtml(a.severity)}" type="button" data-alert="${i}">
            <div class="alert-top">
              <span class="alert-badge">${escapeHtml(a.badge)}</span>
              <span class="alert-src">${escapeHtml(a.source)}</span>
            </div>
            <div class="alert-msg">${escapeHtml(a.title)}</div>
            <div class="alert-meta">${escapeHtml(a.meta)}</div>
          </button>
        `).join('') : `<div class="kpi-card" style="font-size:11.5px;color:var(--ink-2)">${escapeHtml(t('empty.alerts'))}</div>`}
      </div>
    </div>` : ''}

    ${showYoy && damsWithYoy.length ? `
      <div>
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.yoy'))}</span></div>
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
        <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.wire'))}</span><span class="layer-cnt tabular">${news.length}${flightsCount ? ` · ✈ ${flightsCount}` : ''}</span></div>
        ${tab === 'wire' ? `
          <div class="sort-pills" style="margin-bottom:8px;flex-wrap:wrap">
            ${['all', 'water', 'energy', 'economy', 'maritime', '2030', 'climate'].map((tp) => `
              <button class="sort-pill ${ui.newsTopicFilter === tp ? 'active' : ''}" type="button" data-ntopic="${tp}">${tp.toUpperCase()}</button>
            `).join('')}
          </div>
        ` : ''}
        <div class="asset-list" id="news-wire-list">
          ${news.filter((n) => tab !== 'wire' || ui.newsTopicFilter === 'all' || n.topic === ui.newsTopicFilter).slice(0, tab === 'wire' ? 16 : 6).map((n) => `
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
        <span class="sec-title">${escapeHtml(ui.territoryListMode === 'provinces' ? t('sec.provinces') : t('sec.regions'))}</span>
        <div class="sort-pills">
          ${tab === 'regions' ? `<button class="sort-pill ${ui.territoryListMode === 'provinces' ? 'active' : ''}" type="button" data-tmode="toggle">${ui.territoryListMode === 'provinces' ? '12R' : '75P'}</button>` : ''}
          <button class="sort-pill ${ui.regionSortBy === 'pop' ? 'active' : ''}" type="button" data-rsort="pop">${escapeHtml(t('sort.pop'))}</button>
          <button class="sort-pill ${ui.regionSortBy === 'temp' ? 'active' : ''}" type="button" data-rsort="temp">${escapeHtml(t('sort.temp'))}</button>
          <button class="sort-pill ${ui.regionSortBy === 'dust' ? 'active' : ''}" type="button" data-rsort="dust">${escapeHtml(t('sort.dust'))}</button>
        </div>
      </div>
      <div class="asset-list" id="regions-quick-list">
        ${ui.territoryListMode === 'provinces' && tab === 'regions'
          ? (state.staticData.provincesIndex || []).map((p) => {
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
                <button class="asset-row" type="button" data-reg="${escapeHtml(r.code)}">
                  <span>${escapeHtml(pickName(r.name))}</span>
                  <span class="asset-row-meta tabular">${escapeHtml(reading)}</span>
                </button>
              `;
            }).join('')}
      </div>
    </div>` : ''}
  `;

  body.querySelectorAll('[data-dtab]').forEach((btn) => btn.addEventListener('click', () => { ui.activeDossierTab = btn.dataset.dtab; rerender(); }));
  body.querySelectorAll('[data-rsort]').forEach((btn) => btn.addEventListener('click', () => { ui.regionSortBy = ui.regionSortBy === btn.dataset.rsort ? 'default' : btn.dataset.rsort; rerender(); }));
  body.querySelectorAll('[data-ntopic]').forEach((btn) => btn.addEventListener('click', () => { ui.newsTopicFilter = btn.dataset.ntopic; rerender(); }));
  body.querySelectorAll('[data-tmode]').forEach((btn) => btn.addEventListener('click', () => { ui.territoryListMode = ui.territoryListMode === 'provinces' ? 'regions' : 'provinces'; rerender(); }));

  body.querySelectorAll('[data-prov]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = (state.staticData.provincesIndex || []).find((x) => x.code === btn.dataset.prov);
      if (!p) return;
      const lbl = state.lang === 'ar' ? (p.name_ar || p.name_fr) : p.name_fr;
      setSelected({ type: 'province', id: p.code, name: lbl, regionCode: p.regionCode, coords: p.coords, props: p });
      flyToCoords(p.coords, 8.2, 24);
    });
  });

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
