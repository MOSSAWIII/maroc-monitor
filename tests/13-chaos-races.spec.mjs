import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 13: Rapid-Fire Chaos & Race Conditions (S121–S130)', () => {
  test('S121: Rapidly switching all 4 lenses 12 times in succession produces zero errors and consistent active state', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    const seq = ['energy', 'maritime', 'territorial', 'water', 'maritime', 'energy', 'water', 'territorial', 'energy', 'water', 'maritime', 'territorial'];
    for (const l of seq) await page.click(`.lens-btn[data-lens="${l}"]`);
    await expect(page.locator('.lens-btn[data-lens="territorial"]')).toHaveClass(/active/);
    await expect(page.locator('#admin-toggle-txt')).toHaveText('75P');
    expect(errors).toEqual([]);
  });

  test('S122: Rapidly toggling Dark ↔ Light theme 6 times keeps basemap and UI synchronized', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    for (let i = 0; i < 6; i++) await page.click('#theme-btn');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(errors).toEqual([]);
  });

  test('S123: Rapidly toggling 12R ↔ 75P granularity 10 times produces zero errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    for (let i = 0; i < 10; i++) await page.click('#btn-admin-toggle');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('12R');
    expect(errors).toEqual([]);
  });

  test('S124: Cycling EN → FR → AR → EN while Briefing is open updates Briefing language cleanly', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('.lang-btn[data-lang="fr"]');
    await page.click('.lang-btn[data-lang="ar"]');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.click('.lang-btn[data-lang="en"]');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('S125: Clicking Refresh All Feeds 3 times concurrently settles cleanly to 8/8 LIVE', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('#health-btn');
    await Promise.all([
      page.click('#health-refresh'),
      page.click('#health-refresh'),
      page.click('#health-refresh'),
    ]);
    await page.waitForFunction(() => document.getElementById('health-label')?.textContent === '8/8 LIVE');
    expect(errors).toEqual([]);
  });

  test('S126: Switching lens while a Region Dossier is open preserves the Region Dossier', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await expect(page.locator('#dossier-title')).toContainText('Casablanca-Settat');
    await page.click('.lens-btn[data-lens="energy"]');
    await expect(page.locator('#dossier-title')).toContainText('Casablanca-Settat');
  });

  test('S127: Rapidly typing, clearing, and re-typing in Search never leaves stale dropdown items', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Casablanca');
    await page.fill('#search-input', '');
    await expect(page.locator('#search-results')).not.toHaveClass(/open/);
    await page.fill('#search-input', 'Dakhla');
    await expect(page.locator('#search-results .sr-item').first()).toContainText(/Dakhla/i);
  });

  test('S128: Starting Briefing and clicking Next 8 times loops cleanly through all 6 stops back to Stop 03', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    for (let i = 0; i < 8; i++) await page.click('#briefing-next');
    await expect(page.locator('#briefing-step')).toHaveText('03 / 06');
  });

  test('S129: Toggling all 16 layers ON then switching lens resets cleanly to the new lens defaults', async ({ page }) => {
    await gotoReady(page);
    const rows = page.locator('#layers-list .layer-row:not(.on)');
    const count = await rows.count();
    for (let i = 0; i < count; i++) await page.locator('#layers-list .layer-row:not(.on)').first().click();
    await expect(page.locator('#active-layers-badge')).toHaveText('16');
    await page.click('.lens-btn[data-lens="maritime"]');
    await expect(page.locator('#active-layers-badge')).toHaveText('5');
  });

  test('S130: Switching language while a Region Dossier is open updates Region title and labels immediately', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-01"]');
    await page.click('.lang-btn[data-lang="ar"]');
    await expect(page.locator('#dossier-body')).toContainText('الركائز الاستراتيجية');
  });
});
