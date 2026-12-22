import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 17: Deep URL State & Browser Navigation Edge Cases (S161–S170)', () => {
  test('S161: Out-of-bounds URL coordinates (?lat=999&lng=-999&z=99) are clamped safely without crashing MapLibre', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/?lat=999&lng=-999&z=99');
    await expect(page.locator('#map canvas.maplibregl-canvas')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('S162: Negative zoom (?z=-5) falls back safely without crashing MapLibre', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/?z=-5');
    await expect(page.locator('#map canvas.maplibregl-canvas')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('S163: Compound deep link (?lang=ar&theme=light&lens=maritime) applies all 3 simultaneously', async ({ page }) => {
    await gotoReady(page, '/?lang=ar&theme=light&lens=maritime');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('.lens-btn[data-lens="maritime"]')).toHaveClass(/active/);
  });

  test('S164: Deep link ?choro=temp automatically renders Live Temp Floating Legend on boot', async ({ page }) => {
    await gotoReady(page, '/?choro=temp');
    await expect(page.locator('#map-legend')).toContainText('Live Temp');
  });

  test('S165: Deep link ?choro=density automatically renders Density Floating Legend on boot', async ({ page }) => {
    await gotoReady(page, '/?choro=density');
    await expect(page.locator('#map-legend')).toContainText('Density (/km²)');
  });

  test('S166: State changes survive full page.reload() via URL sync + localStorage', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="maritime"]');
    await page.click('.lang-btn[data-lang="fr"]');
    await page.waitForFunction(() => new URLSearchParams(window.location.search).get('lens') === 'maritime');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    await expect(page.locator('.lens-btn[data-lens="maritime"]')).toHaveClass(/active/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  test('S167: URL query parameters never accumulate duplicate keys after repeated interactions', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await page.click('.lens-btn[data-lens="water"]');
    await page.waitForTimeout(350);
    const dupes = await page.evaluate(() => {
      const p = new URLSearchParams(window.location.search);
      return p.getAll('lens').length;
    });
    expect(dupes).toBe(1);
  });

  test('S168: Share button gracefully falls back to showing URL in toast if clipboard API rejects', async ({ page }) => {
    await installApiMocks(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('NotAllowedError')) },
        configurable: true,
      });
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    await page.click('#btn-share');
    await expect(page.locator('#toast')).toBeVisible();
  });

  test('S169: Selecting Clean Territory (choro=none) omits choro parameter from URL', async ({ page }) => {
    await gotoReady(page);
    await page.selectOption('#choropleth-select', 'none');
    await page.waitForFunction(() => !new URLSearchParams(window.location.search).has('choro'));
  });

  test('S170: Deep link with URL hash (#dossier) loads cleanly without breaking query state', async ({ page }) => {
    await gotoReady(page, '/?lens=energy#dossier');
    await expect(page.locator('.lens-btn[data-lens="energy"]')).toHaveClass(/active/);
  });
});
