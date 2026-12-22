import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 22: MarocMonitor v4.0 Deep Intelligence (S211–S220)', () => {
  test('S211: Geolocated Morocco News layer renders in layer rail with geolocated count (>0)', async ({ page }) => {
    await gotoReady(page);
    const row = page.locator('.layer-row[data-layer="newsGeo"]');
    await expect(row).toBeVisible();
    const cnt = Number(await row.locator('.layer-cnt').textContent());
    expect(cnt).toBeGreaterThan(0);
  });

  test('S212: Wire tab renders topic filter pills (ALL, WATER, ENERGY, ECONOMY, MARITIME, 2030, CLIMATE)', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="wire"]');
    await expect(page.locator('[data-ntopic]')).toHaveCount(7);
    await page.click('[data-ntopic="economy"]');
    await expect(page.locator('[data-ntopic="economy"]')).toHaveClass(/active/);
  });

  test('S213: Strategy tab renders all 4 World Bank 10-year macro D3 SVG sparklines', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await expect(page.locator('#macro-wb-list svg.spark-svg')).toHaveCount(4);
  });

  test('S214: Strategy tab renders Daily Archive history summary card', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await expect(page.locator('#history-summary')).toBeVisible();
    await expect(page.locator('#history-summary')).toContainText('Latest snapshot');
  });

  test('S215: 12R tab supports toggling to full 75 Provinces (75P) interactive directory', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="regions"]');
    await page.click('[data-tmode="toggle"]');
    await expect(page.locator('#regions-quick-list .asset-row')).toHaveCount(75);
  });

  test('S216: Clicking a Province opens Province Dossier with Point-in-Polygon Contained Assets & Geodesic Proximity', async ({ page }) => {
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="regions"]');
    await page.click('[data-tmode="toggle"]');
    await page.locator('#regions-quick-list .asset-row').first().click();
    await expect(page.locator('#spatial-proximity-box')).toBeVisible();
    await expect(page.locator('#province-contained-list')).toBeVisible();
    await expect(page.locator('#spatial-proximity-box')).toContainText('km');
  });

  test('S217: Clicking a strategic port computes nearest assets and geodesic distance to Strait of Gibraltar', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Tanger Med');
    await page.locator('#search-results .sr-item', { hasText: 'Port' }).first().click();
    await expect(page.locator('#spatial-proximity-box')).toContainText('Strait of Gibraltar');
    await expect(page.locator('#spatial-proximity-box')).toContainText('assets within 150 km');
  });

  test('S218: 3D Atlas Relief rail button toggles aria-pressed cleanly without runtime errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    const btn = page.locator('#btn-terrain-3d');
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(errors).toEqual([]);
  });

  test('S219: Territorial & 2030 lens activates Geolocated News quick chip on the map', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="territorial"]');
    await expect(page.locator('.q-chip[data-qlayer="newsGeo"]')).toHaveClass(/on/);
  });

  test('S220: Zero console/page errors across a complete v4.0 deep-intelligence flow (Strategy → 75P → Province Spatial → 3D → Wire)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('.d-tab[data-dtab="strategy"]');
    await page.click('.d-tab[data-dtab="regions"]');
    await page.click('[data-tmode="toggle"]');
    await page.locator('#regions-quick-list .asset-row').first().click();
    await page.click('#btn-terrain-3d');
    await page.click('#btn-terrain-3d');
    await page.click('#btn-dossier-back');
    await page.click('.d-tab[data-dtab="wire"]');
    await page.click('[data-ntopic="water"]');
    expect(errors).toEqual([]);
  });
});
