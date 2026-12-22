import { BRIEFING_STOPS } from '../config/briefing-stops.js';
import { state, setLens } from '../state/store.js';
import { pickName } from '../i18n/index.js';
import { flyToCoords, resetCamera } from '../map/engine.js';
import { escapeHtml } from '../utils/sanitize.js';

let idx = 0;
let playing = false;
let timer = null;

function renderStop() {
  const stop = BRIEFING_STOPS[idx];
  if (!stop) return;

  setLens(stop.lens);
  flyToCoords(stop.center, stop.zoom, stop.pitch);

  document.getElementById('briefing-step').textContent = `0${idx + 1} / 0${BRIEFING_STOPS.length}`;
  document.getElementById('briefing-tag').textContent = pickName(stop.tag);
  document.getElementById('briefing-title').textContent = pickName(stop.title);
  document.getElementById('briefing-desc').textContent = pickName(stop.desc);

  const pills = stop.metrics(state).map((m) => `<span class="bm-pill">${escapeHtml(m)}</span>`).join('');
  document.getElementById('briefing-metrics').innerHTML = pills;
  document.getElementById('briefing-progress-fill').style.width = `${((idx + 1) / BRIEFING_STOPS.length) * 100}%`;
  document.getElementById('briefing-play').textContent = playing ? '❚❚' : '▶';
}

function scheduleNext() {
  clearTimeout(timer);
  if (!playing) return;
  timer = setTimeout(() => {
    idx = (idx + 1) % BRIEFING_STOPS.length;
    renderStop();
    scheduleNext();
  }, 10000);
}

export function startBriefing() {
  state.briefingActive = true;
  idx = 0;
  playing = true;
  document.getElementById('briefing-bar')?.classList.remove('hidden');
  renderStop();
  scheduleNext();
}

export function stopBriefing() {
  state.briefingActive = false;
  playing = false;
  clearTimeout(timer);
  document.getElementById('briefing-bar')?.classList.add('hidden');
  resetCamera();
}

export function toggleBriefing() {
  if (state.briefingActive) stopBriefing();
  else startBriefing();
}

export function initBriefingControls() {
  document.getElementById('briefing-exit')?.addEventListener('click', stopBriefing);
  document.getElementById('briefing-prev')?.addEventListener('click', () => {
    idx = (idx - 1 + BRIEFING_STOPS.length) % BRIEFING_STOPS.length;
    renderStop();
    scheduleNext();
  });
  document.getElementById('briefing-next')?.addEventListener('click', () => {
    idx = (idx + 1) % BRIEFING_STOPS.length;
    renderStop();
    scheduleNext();
  });
  document.getElementById('briefing-play')?.addEventListener('click', () => {
    playing = !playing;
    document.getElementById('briefing-play').textContent = playing ? '❚❚' : '▶';
    if (playing) scheduleNext();
    else clearTimeout(timer);
  });
}
