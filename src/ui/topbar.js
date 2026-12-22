import { state, setLens, setTheme, setSelected, emit } from '../state/store.js';
import { setLang, t, pickName } from '../i18n/index.js';
import { flyToCoords } from '../map/engine.js';
import { escapeHtml } from '../utils/sanitize.js';

export function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function buildSearchIndex() {
  const items = [];
  const s = state.staticData;

  (s.regionsMeta || []).forEach((r) => {
    items.push({ label: pickName(r.name), tag: t('tag.region'), coords: r.coords, entity: { type: 'region', id: r.code, name: pickName(r.name), regionCode: r.code, coords: r.coords, props: r } });
  });

  (s.provincesIndex || []).forEach((p) => {
    const lbl = state.lang === 'ar' ? (p.name_ar || p.name_fr) : p.name_fr;
    items.push({ label: lbl, tag: t('tag.province'), coords: p.coords, entity: { type: 'province', id: p.code, name: lbl, regionCode: p.regionCode, coords: p.coords, props: p } });
  });

  (state.live.dams || []).forEach((d) => {
    items.push({ label: pickName(d.name), tag: t('tag.dam'), coords: d.coords, entity: { type: 'dam', id: d.id, name: pickName(d.name), regionCode: d.region, coords: d.coords, props: { ...d, type: 'dam' } } });
  });

  (s.maritime?.ports || []).forEach((p) => {
    items.push({ label: pickName(p.name), tag: t('tag.port'), coords: p.coords, entity: { type: 'port', id: p.id, name: pickName(p.name), regionCode: p.region, coords: p.coords, props: { ...p, type: 'port' } } });
  });

  (s.water?.desalination || []).forEach((p) => {
    items.push({ label: pickName(p.name), tag: t('tag.desal'), coords: p.coords, entity: { type: 'desalination', id: p.id, name: pickName(p.name), regionCode: p.region, coords: p.coords, props: { ...p, type: 'desalination' } } });
  });

  [...(s.energy?.solar || []), ...(s.energy?.wind || [])].forEach((p) => {
    items.push({ label: pickName(p.name), tag: t('tag.energy'), coords: p.coords, entity: { type: 'solar', id: p.id, name: pickName(p.name), regionCode: p.region, coords: p.coords, props: { ...p, type: 'solar', mw: p.capacity_mw } } });
  });

  (s.industry?.hubs || []).forEach((h) => {
    items.push({ label: pickName(h.name), tag: t('tag.hub'), coords: h.coords, entity: { type: 'industry', id: h.id, name: pickName(h.name), regionCode: h.region, coords: h.coords, props: { ...h, type: 'industry' } } });
  });

  (s.maritime?.airports || []).forEach((a) => {
    items.push({ label: `${a.id} — ${pickName(a.name)}`, tag: t('tag.airport'), coords: a.coords, entity: { type: 'airport', id: a.id, name: pickName(a.name), regionCode: a.region, coords: a.coords, props: { ...a, type: 'airport' } } });
  });

  (s.agri?.ormva || []).forEach((o) => {
    items.push({ label: pickName(o.name), tag: t('tag.agri'), coords: o.coords, entity: { type: 'agri', id: o.id, name: pickName(o.name), regionCode: o.region, coords: o.coords, props: { ...o, type: 'agri' } } });
  });

  (s.agri?.snowPeaks || []).forEach((p) => {
    items.push({ label: pickName(p.name), tag: t('tag.snow'), coords: p.coords, entity: { type: 'snowpack', id: p.id, name: pickName(p.name), regionCode: p.region, coords: p.coords, props: { ...p, type: 'snowpack' } } });
  });

  (s.social?.hospitals || []).forEach((h) => {
    items.push({ label: pickName(h.name), tag: t('tag.health'), coords: h.coords, entity: { type: 'health', id: h.id, name: pickName(h.name), regionCode: h.region, coords: h.coords, props: { ...h, type: 'health' } } });
  });

  (s.blueCyber?.datacenters || []).forEach((d) => {
    items.push({ label: pickName(d.name), tag: t('tag.cyber'), coords: d.coords, entity: { type: 'datacenter', id: d.id, name: pickName(d.name), regionCode: d.region, coords: d.coords, props: { ...d, type: 'datacenter' } } });
  });

  return items;
}

export function initTopbar() {
  // Lens buttons
  document.querySelectorAll('.lens-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLens(btn.dataset.lens));
  });

  // Language buttons
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang;
      setLang(state.lang);
      syncTopbar();
      emit('lang');
    });
  });

  // Theme toggle
  document.getElementById('theme-btn')?.addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Search input
  const input = document.getElementById('search-input');
  const resultsEl = document.getElementById('search-results');

  input?.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      resultsEl.classList.remove('open');
      resultsEl.innerHTML = '';
      return;
    }
    const matches = buildSearchIndex()
      .filter((item) => item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q))
      .slice(0, 9);

    if (!matches.length) {
      resultsEl.classList.remove('open');
      return;
    }

    resultsEl.innerHTML = matches.map((m, i) => `
      <button class="sr-item" type="button" data-idx="${i}">
        <span>${escapeHtml(m.label)}</span>
        <span class="sr-tag">${escapeHtml(m.tag)}</span>
      </button>
    `).join('');
    resultsEl.classList.add('open');

    resultsEl.querySelectorAll('.sr-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = matches[Number(btn.dataset.idx)];
        setSelected(picked.entity);
        flyToCoords(picked.coords, picked.entity.type === 'region' ? 6.8 : 8.5, 22);
        resultsEl.classList.remove('open');
        input.value = '';
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tb-search')) resultsEl?.classList.remove('open');
  });

  syncTopbar();
}

export function syncTopbar() {
  document.querySelectorAll('.lens-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lens === state.lens);
  });
  document.querySelectorAll('.lang-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  });

  const kicker = document.getElementById('lens-kicker');
  const title = document.getElementById('lens-title');
  if (kicker) kicker.textContent = t(`kicker.${state.lens}`);
  if (title) title.textContent = t(`title.${state.lens}`);

  // FX ticker
  const eur = document.getElementById('fx-eur');
  const usd = document.getElementById('fx-usd');
  if (state.live.fx) {
    if (eur) eur.textContent = state.live.fx.eurMad ? state.live.fx.eurMad.toFixed(2) : '—';
    if (usd) usd.textContent = state.live.fx.usdMad ? state.live.fx.usdMad.toFixed(2) : '—';
  }

  // Health pill
  const vals = Object.values(state.health);
  const liveCount = vals.filter((v) => v.status === 'live').length;
  const cachedCount = vals.filter((v) => v.status === 'cached').length;
  const loadingCount = vals.filter((v) => v.status === 'loading').length;
  const dot = document.getElementById('health-dot');
  const lbl = document.getElementById('health-label');
  if (dot && lbl) {
    dot.className = 'status-dot ' + (loadingCount > 0 ? 'loading' : liveCount >= 6 ? 'live' : cachedCount > 0 ? 'cached' : 'degraded');
    lbl.textContent = loadingCount > 0 ? 'SYNC' : `${liveCount}/${vals.length} LIVE`;
  }
}
