import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 01: Boot, DOM Integrity & Zero-Error Telemetry (S01–S10)', () => {
  test('S01: Cold load returns HTTP 200 with zero uncaught console or page errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await gotoReady(page);
    expect(errors).toEqual([]);
  });

  test('S02: MapLibre canvas renders inside #map with full-viewport non-zero dimensions', async ({ page }) => {
    await gotoReady(page);
    const canvas = page.locator('#map canvas.maplibregl-canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box.width).toBeGreaterThan(800);
    expect(box.height).toBeGreaterThan(500);
  });

  test('S03: All 9 static /data/ GeoJSON and JSON datasets load with HTTP 200', async ({ page }) => {
    const loaded = new Set();
    page.on('response', (res) => {
      if (res.url().includes('/data/') && res.status() === 200) {
        loaded.add(res.url().split('/data/')[1]);
      }
    });
    await gotoReady(page);
    for (const file of [
      'morocco-regions.geojson', 'morocco-provinces.geojson', 'regions-meta.json',
      'strategic-water.json', 'strategic-energy.json', 'strategic-industry.json',
      'strategic-maritime.json', 'strategic-digital.json', 'strategic-2030.json',
    ]) {
      expect(loaded.has(file)).toBe(true);
    }
  });

  test('S04: Zero-FOUC script honors stored light theme before module scripts execute', async ({ page }) => {
    await installApiMocks(page);
    await page.addInitScript(() => localStorage.setItem('mm_theme', 'light'));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('S05: Skip-to-dossier accessibility link exists and targets #dossier', async ({ page }) => {
    await gotoReady(page);
    const skip = page.locator('a.skip-link');
    await expect(skip).toHaveAttribute('href', '#dossier');
    await skip.focus();
    await expect(skip).toBeFocused();
  });

  test('S06: SEO title, description, Open Graph, and Twitter Card meta tags are present', async ({ page }) => {
    await gotoReady(page);
    await expect(page).toHaveTitle(/MarocMonitor/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Morocco/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /MarocMonitor/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  });

  test('S07: MapLibre NavigationControl zoom and compass buttons mount cleanly', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('.maplibregl-ctrl-zoom-in')).toBeVisible();
    await expect(page.locator('.maplibregl-ctrl-zoom-out')).toBeVisible();
    await expect(page.locator('.maplibregl-ctrl-compass')).toBeVisible();
  });

  test('S08: Default operational lens on clean load is Water & Hazards', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('.lens-btn[data-lens="water"]')).toHaveClass(/active/);
    await expect(page.locator('#lens-kicker')).toContainText('LENS 01');
  });

  test('S09: Default administrative granularity on clean load is 12 Regions (12R)', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#admin-toggle-txt')).toHaveText('12R');
  });

  test('S10: Live MAD FX ticker hydrates EUR/MAD and USD/MAD rates in topbar', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#fx-usd')).toHaveText('9.95');
    await expect(page.locator('#fx-eur')).toHaveText('10.82');
  });
});
