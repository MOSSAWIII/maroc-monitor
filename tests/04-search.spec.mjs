import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 04: Instant Search (/) & Keyboard Shortcuts (S31–S40)', () => {
  test('S31: Pressing "/" focuses #search-input from anywhere on the page', async ({ page }) => {
    await gotoReady(page);
    await page.keyboard.press('/');
    await expect(page.locator('#search-input')).toBeFocused();
  });

  test('S32: Searching "Casablanca" returns region and asset matches', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Casablanca');
    await expect(page.locator('#search-results')).toHaveClass(/open/);
    await expect(page.locator('#search-results .sr-item').first()).toContainText(/Casablanca/i);
  });

  test('S33: Searching a province ("Al Hoceima") finds Province entry and opens its dossier', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Al Hoceima');
    const provItem = page.locator('#search-results .sr-item', { hasText: 'Province' }).first();
    await expect(provItem).toBeVisible();
    await provItem.click();
    await expect(page.locator('#dossier-kicker')).toContainText('PROVINCE DOSSIER');
    await expect(page.locator('#dossier-title')).toContainText('Al Hoceima');
  });

  test('S34: Searching a live dam ("Al Wahda") opens Dam Dossier', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Al Wahda');
    await page.locator('#search-results .sr-item', { hasText: 'Dam' }).first().click();
    await expect(page.locator('#dossier-kicker')).toContainText('DAM DOSSIER');
    await expect(page.locator('#dossier-body')).toContainText('80%');
  });

  test('S35: Searching a strategic port ("Tanger Med") opens Port Dossier with live wave height', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Tanger Med');
    await page.locator('#search-results .sr-item', { hasText: 'Port' }).first().click();
    await expect(page.locator('#dossier-kicker')).toContainText('PORT DOSSIER');
    await expect(page.locator('#dossier-body')).toContainText('2.9 m');
  });

  test('S36: Searching an airport IATA code ("CMN") locates Mohammed V Airport', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'CMN');
    const item = page.locator('#search-results .sr-item', { hasText: 'Airport' }).first();
    await expect(item).toContainText('CMN');
  });

  test('S37: Arabic script search in AR mode finds Arabic-named assets ("طنجة")', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lang-btn[data-lang="ar"]');
    await page.fill('#search-input', 'طنجة');
    await expect(page.locator('#search-results .sr-item').first()).toContainText('طنجة');
  });

  test('S38: Non-matching search query keeps dropdown hidden', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'zzzz_nonexistent_xyz_999');
    await expect(page.locator('#search-results')).not.toHaveClass(/open/);
  });

  test('S39: Clicking outside .tb-search closes the search results dropdown', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Agadir');
    await expect(page.locator('#search-results')).toHaveClass(/open/);
    await page.click('#topbar .tb-brand');
    await expect(page.locator('#search-results')).not.toHaveClass(/open/);
  });

  test('S40: Pressing Escape closes search results and clears active dossier selection', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Agadir');
    await page.locator('#search-results .sr-item').first().click();
    await expect(page.locator('#btn-dossier-back')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#dossier-kicker')).toContainText('NATIONAL');
  });
});
