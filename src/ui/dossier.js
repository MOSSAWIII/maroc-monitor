import { state, setSelected } from '../state/store.js';
import { t } from '../i18n/index.js';
import { exportIntelCard } from './card-export.js';
import { exportStrategicBriefMd } from './report-export.js';
import { renderNationalView } from './dossier-national.js';
import { renderEntityView } from './dossier-entity.js';

const uiState = {
  activeDossierTab: 'all',
  regionSortBy: 'default',
  newsTopicFilter: 'all',
  territoryListMode: 'regions',
  compareRegionCode: '',
};

export function initDossier() {
  document.getElementById('btn-dossier-back')?.addEventListener('click', () => {
    uiState.compareRegionCode = '';
    setSelected(null);
  });
  document.getElementById('btn-export-card')?.addEventListener('click', () => exportIntelCard());
  document.getElementById('btn-export-md')?.addEventListener('click', () => exportStrategicBriefMd());
  renderDossier();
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
    renderNationalView(body, uiState, renderDossier);
  } else {
    if (document.body.classList.contains('dossier-closed')) {
      document.body.classList.remove('dossier-closed');
      document.getElementById('btn-dossier-toggle')?.setAttribute('aria-pressed', 'true');
    }
    if (kicker) kicker.textContent = `${state.selected.type.toUpperCase()} ${t('dossier.entity')}`;
    if (title) title.textContent = state.selected.name || state.selected.id;
    backBtn?.classList.remove('hidden');
    renderEntityView(body, state.selected, uiState, renderDossier);
  }
}
