import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 21: MarocMonitor v3.0 Strategic Capabilities (S201–S210)', () => {
  test('S201: Live Airspace (OpenSky) layer renders in layer rail with live aircraft count (>0)', async ({ page }) => {
    await gotoReady(page);
    const flRow = page.locator('.layer-row[data-layer="flights"]');
    await expect(flRow).toBeVisible();
    const cnt = Number(await flRow.locator('.layer-cnt').textContent());
    expect(cnt).toBeGreaterThan(0);
  });

  test('S202: Maritime lens enables Live Airspace quick chip on the map', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="maritime"]');
    await expect(page.locator('.q-chip[data-qlayer="flights"]')).toHaveClass(/on/);
  });

  test('S203: Clicking Strategy tab in Dossier displays all 5 Sovereignty Chains', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await expect(page.locator('#chains-list .alert-card')).toHaveCount(5);
  });

  test('S204: Clicking a Sovereignty Chain (Gibraltar) activates its interdependent layers and opens Chain Dossier', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await page.locator('#chains-list .alert-card').first().click();
    await expect(page.locator('#dossier-kicker')).toContainText('CHAIN DOSSIER');
    await expect(page.locator('#dossier-body')).toContainText('Tanger Med');
    await expect(page.locator('#active-layers-badge')).toHaveText('4');
  });

  test('S205: Strategy tab renders all 4 Vision 2030 Sovereignty Target gauges', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await expect(page.locator('#targets-2030-list .kpi-card')).toHaveCount(4);
    await expect(page.locator('#targets-2030-list')).toContainText('52');
    await expect(page.locator('#targets-2030-list')).toContainText('1.7');
  });

  test('S206: Region Dossier renders 1v1 Territorial Comparator dropdown with 11 other regions', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    const sel = page.locator('#compare-select');
    await expect(sel).toBeVisible();
    await expect(sel.locator('option')).toHaveCount(12); // placeholder + 11 regions
  });

  test('S207: Selecting a second region in 1v1 Comparator renders side-by-side comparison table', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await page.selectOption('#compare-select', 'MA-01');
    const tbl = page.locator('#compare-table');
    await expect(tbl).toBeVisible();
    await expect(tbl).toContainText('32.2%');
    await expect(tbl).toContainText('10.6%');
  });

  test('S208: Clicking MD export button downloads a complete Markdown Strategic Situation Brief', async ({ page }) => {
    await gotoReady(page);
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btn-export-md'),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^marocmonitor-brief-\d{4}-\d{2}-\d{2}\.md$/);
    const text = fs.readFileSync(await dl.path(), 'utf8');
    expect(text).toContain('# MarocMonitor — Strategic Situation Brief');
    expect(text).toContain('## 3. Sovereignty Chains Status');
    expect(text).toContain('## 5. National Sovereignty Trajectories (Vision 2030)');
  });

  test('S209: Clicking Back from Region Dossier resets 1v1 Comparator selection cleanly', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await page.selectOption('#compare-select', 'MA-01');
    await expect(page.locator('#compare-table')).toBeVisible();
    await page.click('#btn-dossier-back');
    await page.click('[data-reg="MA-06"]');
    await expect(page.locator('#compare-table')).toHaveCount(0);
  });

  test('S210: Switching Region sort pills (Pop / °C / Dust) reorders the 12 Regions list without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('.sort-pill[data-rsort="pop"]');
    await expect(page.locator('#regions-quick-list .asset-row').first()).toContainText('Casablanca-Settat');
    await page.click('.sort-pill[data-rsort="dust"]');
    await expect(page.locator('#regions-quick-list .asset-row').first()).toContainText('Draa-Tafilalet');
    expect(errors).toEqual([]);
  });
});
