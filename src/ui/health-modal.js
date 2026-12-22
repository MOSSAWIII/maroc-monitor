import { state } from '../state/store.js';
import { cacheAgeMinutes } from '../services/cache.js';
import { refreshAllLiveFeeds } from '../services/feeds.js';
import { escapeHtml } from '../utils/sanitize.js';

export function initHealthModal() {
  const modal = document.getElementById('health-modal');
  const openBtn = document.getElementById('health-btn');
  const closeBtn = document.getElementById('health-close');
  const refreshBtn = document.getElementById('health-refresh');

  openBtn?.addEventListener('click', () => {
    renderHealthModal();
    modal?.classList.remove('hidden');
  });

  closeBtn?.addEventListener('click', () => modal?.classList.add('hidden'));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  refreshBtn?.addEventListener('click', async () => {
    await refreshAllLiveFeeds();
    renderHealthModal();
  });
}

export function renderHealthModal() {
  const list = document.getElementById('health-list');
  if (!list) return;

  list.innerHTML = Object.values(state.health).map((h) => {
    const age = h.updatedAt ? `${cacheAgeMinutes(h.updatedAt)}m ago` : 'No data';
    const meta = h.status === 'live'
      ? `${h.latency} ms · ${h.source}`
      : h.status === 'cached'
        ? `Cached (${age}) · ${h.source}`
        : h.status === 'loading'
          ? `Fetching · ${h.source}`
          : `Failed (${h.error || 'timeout'}) · ${h.source}`;

    return `
      <div class="health-row">
        <div class="health-row-left">
          <span class="status-dot ${h.status}"></span>
          <div>
            <div style="font-weight:600">${escapeHtml(h.name)}</div>
            <div style="font-size:10px;color:var(--ink-3);font-family:var(--mono)">${escapeHtml(meta)}</div>
          </div>
        </div>
        <span class="health-badge ${h.status}">${escapeHtml(h.status)}</span>
      </div>
    `;
  }).join('');
}
