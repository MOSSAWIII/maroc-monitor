import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks, MOCK_DAMS } from './helpers/mock-apis.mjs';

test.describe('Suite 09: Network Resilience, Caching & ALLINT Source Health (S81–S90)', () => {
  test('S81: When all 8 APIs succeed, health pill displays 8/8 LIVE with green status dot', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#health-label')).toHaveText('8/8 LIVE');
    await expect(page.locator('#health-dot')).toHaveClass(/live/);
  });

  test('S82: Clicking health pill opens Source Health modal listing all 8 upstream feeds', async ({ page }) => {
    await gotoReady(page);
    await page.click('#health-btn');
    await expect(page.locator('#health-modal')).toBeVisible();
    await expect(page.locator('#health-list .health-row')).toHaveCount(8);
  });

  test('S83: Closing Source Health modal works via ✕ button and backdrop click', async ({ page }) => {
    await gotoReady(page);
    await page.click('#health-btn');
    await page.click('#health-close');
    await expect(page.locator('#health-modal')).toBeHidden();
    await page.click('#health-btn');
    await page.locator('#health-modal').click({ position: { x: 10, y: 10 } });
    await expect(page.locator('#health-modal')).toBeHidden();
  });

  test('S84: Single API failure (MoroccoAPI 500) marks ONLY dams DEGRADED while 7/8 remain LIVE', async ({ page }) => {
    await gotoReady(page, '/', { dams: 500 });
    await expect(page.locator('#health-label')).toHaveText('7/8 LIVE');
    await page.click('#health-btn');
    const damHealth = page.locator('#health-list .health-row', { hasText: 'MoroccoAPI Dams' });
    await expect(damHealth.locator('.health-badge')).toHaveText('degraded');
  });

  test('S85: USGS seismic failure explicitly shows DEGRADED in KPI card — never a fake 0', async ({ page }) => {
    await gotoReady(page, '/', { quakes: 500 });
    const quakeCard = page.locator('#dossier-body .kpi-card', { hasText: 'USGS M≥2.5' });
    await expect(quakeCard.locator('.kpi-val')).toHaveText('DEGRADED');
  });

  test('S86: NASA EONET failure explicitly shows DEGRADED in KPI card — never a fake 0', async ({ page }) => {
    await gotoReady(page, '/', { eonet: 'abort' });
    const eonetCard = page.locator('#dossier-body .kpi-card', { hasText: 'NASA EONET' });
    await expect(eonetCard.locator('.kpi-val')).toHaveText('DEGRADED');
  });

  test('S87: Stale-while-revalidate cache serves cached Dams when upstream fails after prior load', async ({ page }) => {
    await installApiMocks(page, { dams: 'abort' });
    await page.addInitScript((damsPayload) => {
      const parsed = damsPayload.data.map((d) => ({
        id: d.id, basin: d.basin, name: { fr: d.name.fr, en: d.name.fr, ar: d.name.ar },
        coords: [-5.2, 34.6], region: 'MA-03', fill: d.latest_level.filling_rate_pct,
        volume: d.latest_level.volume_mm3, date: d.latest_level.date,
      }));
      localStorage.setItem('mm_cache_v1_dams', JSON.stringify({ ts: Date.now() - 120000, data: parsed }));
    }, MOCK_DAMS);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => (document.getElementById('health-label')?.textContent || '').includes('LIVE'));
    await page.click('#health-btn');
    const damHealth = page.locator('#health-list .health-row', { hasText: 'MoroccoAPI Dams' });
    await expect(damHealth.locator('.health-badge')).toHaveText('cached');
  });

  test('S88: Total offline mode (all 8 APIs aborted, empty cache) still renders map & all 12 regions cleanly', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      dams: 'abort', weather: 'abort', dust: 'abort', marine: 'abort',
      flood: 'abort', quakes: 'abort', eonet: 'abort', fx: 'abort',
      _skipHealthWait: true,
    });
    await page.waitForFunction(() => document.getElementById('health-label')?.textContent === '0/8 LIVE');
    await expect(page.locator('#regions-quick-list .asset-row')).toHaveCount(12);
    expect(errors).toEqual([]);
  });

  test('S89: Clicking Refresh All Feeds in Source Health modal re-triggers live fetch requests', async ({ page }) => {
    let damHits = 0;
    await gotoReady(page, '/', {
      dams: (route) => {
        damHits++;
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DAMS) });
      },
    });
    const before = damHits;
    await page.click('#health-btn');
    await page.click('#health-refresh');
    await page.waitForFunction(() => document.getElementById('health-label')?.textContent === '8/8 LIVE');
    expect(damHits).toBeGreaterThan(before);
  });

  test('S90: FX API failure leaves topbar FX pill displaying clean "—" placeholders', async ({ page }) => {
    await gotoReady(page, '/', { fx: 500 });
    await expect(page.locator('#fx-eur')).toHaveText('—');
    await expect(page.locator('#fx-usd')).toHaveText('—');
  });
});
