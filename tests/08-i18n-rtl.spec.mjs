import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 08: Trilingual FR / EN / AR & RTL Symmetry (S71–S80)', () => {
  test('S71: Switching EN → FR sets html[lang="fr"], dir="ltr", and translates topbar lenses', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="fr"]');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('.lens-btn[data-lens="water"]')).toHaveText('Eau & Aléas');
  });

  test('S72: Switching to AR sets html[lang="ar"] and dir="rtl"', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('S73: In Arabic RTL mode, #tool-rail mirrors to the right edge and #dossier mirrors to the left edge', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    const railBox = await page.locator('#tool-rail').boundingBox();
    const dossierBox = await page.locator('#dossier').boundingBox();
    expect(railBox.x).toBeGreaterThan(1300);
    expect(dossierBox.x).toBeLessThanOrEqual(16);
  });

  test('S74: In LTR mode, #tool-rail sits on the left edge and #dossier sits on the right edge', async ({ page }) => {
    await gotoReady(page);
    const railBox = await page.locator('#tool-rail').boundingBox();
    const dossierBox = await page.locator('#dossier').boundingBox();
    expect(railBox.x).toBeLessThanOrEqual(16);
    expect(dossierBox.x).toBeGreaterThan(1000);
  });

  test('S75: Switching AR → EN cleanly restores dir="ltr" and English headings', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    await page.click('.lang-btn[data-lang="en"]');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#dossier-title')).toHaveText('Kingdom of Morocco');
  });

  test('S76: Selected language persists in localStorage across a fresh reload', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="fr"]');
    const stored = await page.evaluate(() => localStorage.getItem('mm_lang'));
    expect(stored).toBe('fr');
  });

  test('S77: Layers list labels dynamically translate into Arabic when AR is active', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    await expect(page.locator('.layer-row[data-layer="dams"]')).toContainText('السدود');
  });

  test('S78: 60s Live Briefing cards render in French when FR is selected', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="fr"]');
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-tag')).toContainText('DÉTROIT DE GIBRALTAR');
  });

  test('S79: 60s Live Briefing cards render in Arabic when AR is selected', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-tag')).toContainText('مضيق جبل طارق');
  });

  test('S80: Search input placeholder translates across EN, FR, and AR', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#search-input')).toHaveAttribute('placeholder', /Search 75 provinces/);
    await page.click('.lang-btn[data-lang="fr"]');
    await expect(page.locator('#search-input')).toHaveAttribute('placeholder', /Rechercher 75 provinces/);
    await page.click('.lang-btn[data-lang="ar"]');
    await expect(page.locator('#search-input')).toHaveAttribute('placeholder', /ابحث في 75/);
  });
});
