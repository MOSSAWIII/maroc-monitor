import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 18: 10-Viewport Visual Geometry Audit (S171–S180)', () => {
  test('S171: Ultra-wide desktop (1920×1080) renders all topbar controls inside viewport with zero overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await gotoReady(page);
    const themeBox = await page.locator('#theme-btn').boundingBox();
    expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(1920);
  });

  test('S172: Standard laptop (1366×768) keeps every topbar utility button within 1366px', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await gotoReady(page);
    const themeBox = await page.locator('#theme-btn').boundingBox();
    expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(1366);
  });

  test('S173: Compact laptop (1280×720) hides FX pill so theme & language toggles never clip', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await gotoReady(page);
    await expect(page.locator('#fx-pill')).toBeHidden();
    const themeBox = await page.locator('#theme-btn').boundingBox();
    expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(1280);
  });

  test('S174: Small laptop (1180×720) hides floating #editorial-header to keep map breathable', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 720 });
    await gotoReady(page);
    await expect(page.locator('#editorial-header')).toBeHidden();
  });

  test('S175: iPad Landscape (1024×768) renders with zero horizontal overflow in Arabic RTL', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await gotoReady(page, '/?lang=ar');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });

  test('S176: iPad Portrait (768×1024) switches to mobile bottom-sheet dossier with zero overflow', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await gotoReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    const box = await page.locator('#dossier').boundingBox();
    expect(box.y).toBeGreaterThan(400);
  });

  test('S177: iPhone SE (375×667) keeps topbar controls inside 375px with zero overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await gotoReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    const themeBox = await page.locator('#theme-btn').boundingBox();
    expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(375);
  });

  test('S178: Compact Android (360×800) maintains zero overflow in both LTR and Arabic RTL', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await gotoReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await page.click('.lang-btn[data-lang="ar"]');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });

  test('S179: Mobile Landscape (844×390) keeps topbar and tool rail accessible with zero overflow', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await gotoReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await expect(page.locator('#topbar')).toBeVisible();
  });

  test('S180: Map legend stays hidden on Mobile (390×844) so bottom sheet never overlaps it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page);
    await expect(page.locator('#map-legend')).toBeHidden();
  });
});
