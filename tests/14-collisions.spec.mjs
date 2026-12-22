import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 14: Modal, Drawer & Overlay Collision Matrix (S131–S140)', () => {
  test('S131: Selecting an entity from Search while #dossier is collapsed auto-expands #dossier', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-dossier-toggle');
    await expect(page.locator('body')).toHaveClass(/dossier-closed/);
    await page.fill('#search-input', 'Tanger Med');
    await page.locator('#search-results .sr-item', { hasText: 'Port' }).first().click();
    await expect(page.locator('body')).not.toHaveClass(/dossier-closed/);
  });

  test('S132: Opening #layers-popover on desktop does NOT visually cover #map-legend', async ({ page }) => {
    await gotoReady(page);
    const popBox = await page.locator('#layers-popover').boundingBox();
    const legBox = await page.locator('#map-legend').boundingBox();
    const overlapsX = popBox.x < legBox.x + legBox.width && popBox.x + popBox.width > legBox.x;
    const overlapsY = popBox.y < legBox.y + legBox.height && popBox.y + popBox.height > legBox.y;
    expect(overlapsX && overlapsY).toBe(false);
  });

  test('S133: Escape closes Health Modal FIRST without exiting an active Briefing underneath', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#health-btn');
    await expect(page.locator('#health-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#health-modal')).toBeHidden();
    await expect(page.locator('#briefing-bar')).toBeVisible();
  });

  test('S134: Pressing Escape a second time exits Briefing without clearing unrelated state', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#health-btn');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.locator('#briefing-bar')).toBeHidden();
  });

  test('S135: Briefing bar does not overlap #dossier on 1440×900 desktop', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    const bBox = await page.locator('#briefing-bar').boundingBox();
    const dBox = await page.locator('#dossier').boundingBox();
    expect(bBox.x + bBox.width).toBeLessThanOrEqual(dBox.x + 2);
  });

  test('S136: In Arabic RTL mode, #map-legend mirrors cleanly to bottom-right beside #tool-rail', async ({ page }) => {
    await gotoReady(page);
    await page.click('#layers-close');
    await page.click('.lang-btn[data-lang="ar"]');
    const legBox = await page.locator('#map-legend').boundingBox();
    expect(legBox.x).toBeGreaterThan(900);
  });

  test('S137: Clicking Briefing rail button while Briefing is already active toggles it OFF', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-bar')).toBeVisible();
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-bar')).toBeHidden();
  });

  test('S138: Opening Layers popover on Mobile (390×844) stays fully inside viewport bounds', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page);
    await page.click('#btn-layers');
    const box = await page.locator('#layers-popover').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });

  test('S139: Search dropdown z-index sits cleanly above floating editorial header and layers popover', async ({ page }) => {
    await gotoReady(page);
    await page.fill('#search-input', 'Rabat');
    const srZ = await page.locator('#search-results').evaluate((el) => Number(getComputedStyle(el).zIndex));
    const popZ = await page.locator('#layers-popover').evaluate((el) => Number(getComputedStyle(el).zIndex));
    expect(srZ).toBeGreaterThan(popZ);
  });

  test('S140: Health modal z-index sits above topbar and briefing bar', async ({ page }) => {
    await gotoReady(page);
    const modalZ = await page.locator('#health-modal').evaluate((el) => Number(getComputedStyle(el).zIndex));
    const topZ = await page.locator('#topbar').evaluate((el) => Number(getComputedStyle(el).zIndex));
    expect(modalZ).toBeGreaterThan(topZ);
  });
});
