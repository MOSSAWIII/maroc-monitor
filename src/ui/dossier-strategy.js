import { state } from '../state/store.js';
import { t, pickName } from '../i18n/index.js';
import { SOVEREIGNTY_CHAINS, TARGETS_2030 } from '../config/chains.js';
import { escapeHtml } from '../utils/sanitize.js';

export function buildStrategySectionsHtml() {
  const fin = state.staticData.finance;
  const inet = state.live.internetHealth;
  const peaks = state.staticData.agri?.snowPeaks || [];
  const maxSnow = peaks.reduce((mx, p) => Math.max(mx, state.live.snowpack?.[p.id]?.snowDepthCm || 0), 0);
  const gdeltCount = state.live.gdelt?.length || 0;

  return `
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

    ${fin ? `
    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.finance'))}</span></div>
      <div class="kpi-grid" id="finance-macro-grid">
        <div class="kpi-card">
          <div class="kpi-lbl">MASI (CSE)</div>
          <div class="kpi-val tabular">${fin.monetary.masiIndex.toLocaleString()}</div>
          <div class="kpi-sub"><span class="delta-up">+${fin.monetary.masiYtdPct}% YTD</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.bamRate'))}</div>
          <div class="kpi-val tabular">${fin.monetary.policyRatePct}%</div>
          <div class="kpi-sub">FX: ${fin.monetary.fxReservesMonths}m · CPI ${fin.monetary.inflationCpiPct}%</div>
        </div>
      </div>
      <div class="asset-list" style="margin-top:8px" id="exports-pillars-list">
        ${(fin.exports || []).map((ex) => `
          <div class="kpi-card">
            <div class="dam-gauge-wrap">
              <div class="dam-gauge-top">
                <span style="font-size:11.5px;font-weight:600">${escapeHtml(pickName(ex.label))}</span>
                <span class="tabular" style="font-family:var(--mono);font-size:11px;color:${ex.color}">$${ex.valueUsdB}B (${ex.sharePct}%)</span>
              </div>
              <div class="dam-gauge-track"><div class="dam-gauge-fill" style="width:${ex.sharePct}%;background:${ex.color}"></div></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div>
      <div class="sec-hdr"><span class="sec-title">${escapeHtml(t('sec.cyberSnow'))}</span></div>
      <div class="kpi-grid" id="cyber-snow-grid">
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.inetHealth'))}</div>
          <div class="kpi-val tabular" style="font-size:14px">${escapeHtml((inet?.status || 'nominal').toUpperCase())}</div>
          <div class="kpi-sub">IODA: ${inet?.alerts24h ?? 0} (24h) · GDELT: ${gdeltCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">${escapeHtml(t('kpi.atlasSnow'))}</div>
          <div class="kpi-val tabular">${maxSnow} cm</div>
          <div class="kpi-sub">6 Atlas Peaks · 9 ORMVA</div>
        </div>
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
  `;
}
