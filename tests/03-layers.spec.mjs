import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 03: Layer Rail, Toggles & Choropleths (S21–S30)', () => {
  test('S21: Layers popover closes via ✕ button and reopens via rail icon', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#layers-popover')).toBeVisible();
    await page.click('#layers-close');
    await expect(page.locator('#layers-popover')).toBeHidden();
    await page.click('#btn-layers');
    await expect(page.locator('#layers-popover')).toBeVisible();
  });

  test('S22: Closing layers popover adds body.layers-closed so editorial header shifts smoothly', async ({ page }) => {
    await gotoReady(page);
    await page.click('#layers-close');
    await expect(page.locator('body')).toHaveClass(/layers-closed/);
  });

  test('S23: All 17 strategic and live layer rows render in the layers list', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#layers-list .layer-row')).toHaveCount(17);
  });

  test('S24: Live Dams layer row displays exact mocked dam count (5)', async ({ page }) => {
    await gotoReady(page);
    const damRow = page.locator('.layer-row[data-layer="dams"]');
    await expect(damRow.locator('.layer-cnt')).toHaveText('5');
  });

  test('S25: Toggling an active layer OFF decrements active-layers-badge by 1', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#active-layers-badge')).toHaveText('5');
    await page.click('.layer-row[data-layer="dams"]');
    await expect(page.locator('#active-layers-badge')).toHaveText('4');
    await expect(page.locator('.layer-row[data-layer="dams"]')).not.toHaveClass(/on/);
  });

  test('S26: Toggling an inactive cross-lens layer ON (e.g. Subsea Cables) increments badge by 1', async ({ page }) => {
    await gotoReady(page);
    await page.click('.layer-row[data-layer="cables"]');
    await expect(page.locator('#active-layers-badge')).toHaveText('6');
    await expect(page.locator('.layer-row[data-layer="cables"]')).toHaveClass(/on/);
  });

  test('S27: Turning all active layers OFF cleanly reaches 0 without errors', async ({ page }) => {
    await gotoReady(page);
    for (const id of ['dams', 'desalination', 'waterTransfers', 'quakes', 'eonet']) {
      await page.click(`.layer-row[data-layer="${id}"]`);
    }
    await expect(page.locator('#active-layers-badge')).toHaveText('0');
  });

  test('S28: Choropleth selector cycles through all 5 shading modes cleanly', async ({ page }) => {
    await gotoReady(page);
    for (const val of ['none', 'temp', 'dust', 'population', 'density']) {
      await page.selectOption('#choropleth-select', val);
      await expect(page.locator('#choropleth-select')).toHaveValue(val);
    }
  });

  test('S29: Admin rail button toggles 12R ↔ 75P granularity', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#admin-toggle-txt')).toHaveText('12R');
    await page.click('#btn-admin-toggle');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('75P');
    await page.click('#btn-admin-toggle');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('12R');
  });

  test('S30: Reset camera rail button executes without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('#btn-reset-cam');
    expect(errors).toEqual([]);
  });
});
