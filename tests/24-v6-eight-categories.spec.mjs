import { test, expect } from '@playwright/test';
import { installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 24: v6.0 All-Source 8-Category Expansion (S226-S231)', () => {
  test('S226: Layers panel exposes all 25 strategic & live layers including the 8 new categories', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#layers-list .layer-row', { timeout: 10000 });
    const count = await page.locator('#layers-list .layer-row').count();
    expect(count).toBe(25);
    for (const id of ['agri', 'snowpack', 'fires', 'fisheries', 'datacenters', 'health', 'borders', 'gdelt']) {
      await expect(page.locator(`#layers-list .layer-row[data-layer="${id}"]`)).toBeVisible();
    }
  });

  test('S227: Strategy tab renders Finance/MASI/Exports & Cyber/IODA/Atlas Snowpack intelligence cards', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('.d-tab[data-dtab="strategy"]', { timeout: 10000 });
    await page.click('.d-tab[data-dtab="strategy"]');
    await expect(page.locator('#finance-macro-grid')).toBeVisible();
    await expect(page.locator('#finance-macro-grid')).toContainText('MASI');
    await expect(page.locator('#exports-pillars-list')).toContainText('Automotive');
    await expect(page.locator('#cyber-snow-grid')).toBeVisible();
    await expect(page.locator('#cyber-snow-grid')).toContainText('IODA');
  });

  test('S228: Instant search indexes ORMVA Agri, Atlas Snowpack, CHU Hospitals, and Data Centers', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#search-input', { timeout: 10000 });

    for (const q of ['Toubkal', 'Gharb', 'Ibn Rochd', 'CASIX']) {
      await page.fill('#search-input', q);
      await page.waitForSelector('#search-results.open .sr-item', { timeout: 5000 });
      const txt = await page.locator('#search-results').textContent();
      expect(txt).toContain(q);
    }
  });

  test('S229: Toggling new category quick chips (agri, snowpack, fisheries, datacenters, health, borders, gdelt) works with zero errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#quick-chips .q-chip', { timeout: 10000 });

    await page.click('#quick-chips .q-chip[data-qlayer="agri"]');
    await page.click('#quick-chips .q-chip[data-qlayer="snowpack"]');
    await page.click('.lens-btn[data-lens="maritime"]');
    await page.click('#quick-chips .q-chip[data-qlayer="fisheries"]');
    await page.click('#quick-chips .q-chip[data-qlayer="datacenters"]');
    await page.click('.lens-btn[data-lens="territorial"]');
    await page.click('#quick-chips .q-chip[data-qlayer="health"]');
    await page.click('#quick-chips .q-chip[data-qlayer="borders"]');
    await page.click('#quick-chips .q-chip[data-qlayer="gdelt"]');

    expect(errors).toEqual([]);
  });
});
