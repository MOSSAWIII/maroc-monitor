import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 10: Responsive Mobile, Themes, A11y & Security (S91–S100)', () => {
  test('S91: Dark ↔ Light theme toggle updates data-theme and persists in localStorage', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.click('#theme-btn');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('mm_theme'))).toBe('light');
  });

  test('S92: Toggling Dark ↔ Light swaps MapLibre basemap cleanly with zero runtime errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('#theme-btn');
    await page.waitForTimeout(300);
    await page.click('#theme-btn');
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test('S93: Mobile viewport (390×844) renders #dossier as bottom sheet and hides .fx-pill', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page);
    await expect(page.locator('#fx-pill')).toBeHidden();
    const box = await page.locator('#dossier').boundingBox();
    expect(box.y).toBeGreaterThan(350);
    expect(box.width).toBeGreaterThanOrEqual(385);
  });

  test('S94: Mobile viewport (390×844) starts with layers popover collapsed to protect map visibility', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page);
    await expect(page.locator('#layers-popover')).toBeHidden();
  });

  test('S95: Zero horizontal overflow on Mobile (390×844) in both LTR and Arabic RTL', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page);
    const ltrOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(ltrOverflow).toBe(false);
    await page.click('.lang-btn[data-lang="ar"]');
    const rtlOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(rtlOverflow).toBe(false);
  });

  test('S96: Tablet viewport (1024×768) renders without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await gotoReady(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('S97: Core ARIA landmarks (banner, main, search, dialog) are present and properly labeled', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('header[role="banner"]')).toBeVisible();
    await expect(page.locator('main#map-stage')).toBeVisible();
    await expect(page.locator('[role="search"]')).toBeVisible();
    await expect(page.locator('#health-modal[role="dialog"]')).toHaveAttribute('aria-modal', 'true');
  });

  test('S98: XSS payload typed into #search-input never executes script or injects DOM elements', async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(() => { window.__xssFired = false; });
    await page.fill('#search-input', '<img src=x onerror="window.__xssFired=true">');
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__xssFired)).toBe(false);
    await expect(page.locator('#search-results img')).toHaveCount(0);
  });

  test('S99: MapLibre zoom-in and zoom-out buttons respond cleanly without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('.maplibregl-ctrl-zoom-in');
    await page.click('.maplibregl-ctrl-zoom-out');
    expect(errors).toEqual([]);
  });

  test('S100: App boots cleanly even if browser blocks localStorage (strict privacy mode)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await installApiMocks(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new Error('SecurityError: localStorage disabled'); },
      });
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    expect(errors).toEqual([]);
  });
});
