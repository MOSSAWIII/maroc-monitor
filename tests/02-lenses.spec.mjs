import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 02: Operational Lenses & Editorial Sync (S11–S20)', () => {
  test('S11: Switching to Energy & Industry lens activates its 5 strategic layers', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await expect(page.locator('.lens-btn[data-lens="energy"]')).toHaveClass(/active/);
    await expect(page.locator('#active-layers-badge')).toHaveText('5');
  });

  test('S12: Energy lens updates floating editorial kicker and title', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await expect(page.locator('#lens-kicker')).toContainText('LENS 02');
    await expect(page.locator('#lens-title')).toContainText('OCP Phosphates');
  });

  test('S13: Switching to Maritime & Digital lens activates its 5 corridor layers (incl. Live Airspace)', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="maritime"]');
    await expect(page.locator('.lens-btn[data-lens="maritime"]')).toHaveClass(/active/);
    await expect(page.locator('#active-layers-badge')).toHaveText('5');
  });

  test('S14: Maritime lens updates editorial header to Gibraltar & Subsea Fiber', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="maritime"]');
    await expect(page.locator('#lens-kicker')).toContainText('LENS 03');
    await expect(page.locator('#lens-title')).toContainText('Subsea Fiber');
  });

  test('S15: Switching to Territory & 2030 lens switches admin granularity to 75 Provinces (75P)', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="territorial"]');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('75P');
  });

  test('S16: Territory & 2030 lens sets default choropleth to RGPH 2024 Population', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="territorial"]');
    await expect(page.locator('#choropleth-select')).toHaveValue('population');
  });

  test('S17: Switching back to Water & Hazards restores Dust choropleth and 12R mode', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="territorial"]');
    await page.click('.lens-btn[data-lens="water"]');
    await expect(page.locator('#choropleth-select')).toHaveValue('dust');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('12R');
  });

  test('S18: Energy lens resets choropleth to Clean Territory (none)', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await expect(page.locator('#choropleth-select')).toHaveValue('none');
  });

  test('S19: Exactly one lens button holds the active class at any time', async ({ page }) => {
    await gotoReady(page);
    for (const lens of ['energy', 'maritime', 'territorial', 'water']) {
      await page.click(`.lens-btn[data-lens="${lens}"]`);
      await expect(page.locator('.lens-btn.active')).toHaveCount(1);
    }
  });

  test('S20: Re-clicking the currently active lens is idempotent and error-free', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="water"]');
    await expect(page.locator('#active-layers-badge')).toHaveText('5');
    await expect(page.locator('.lens-btn[data-lens="water"]')).toHaveClass(/active/);
  });
});
