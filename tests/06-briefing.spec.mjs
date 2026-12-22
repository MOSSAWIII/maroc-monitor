import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 06: 60-Second Live Briefing Tour (S51–S60)', () => {
  test('S51: Clicking Briefing rail button opens #briefing-bar at stop 01 / 06', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-bar')).toBeVisible();
    await expect(page.locator('#briefing-step')).toHaveText('01 / 06');
  });

  test('S52: Stop 1 activates Maritime lens and populates live Tanger Med swell metric', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await expect(page.locator('.lens-btn[data-lens="maritime"]')).toHaveClass(/active/);
    await expect(page.locator('#briefing-metrics')).toContainText('2.9 m');
  });

  test('S53: Clicking Next advances to Stop 02 / 06 and switches to Water lens', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-next');
    await expect(page.locator('#briefing-step')).toHaveText('02 / 06');
    await expect(page.locator('.lens-btn[data-lens="water"]')).toHaveClass(/active/);
  });

  test('S54: Clicking Next twice reaches Stop 03 / 06 (OCP Phosphate Spine) on Energy lens', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-next');
    await page.click('#briefing-next');
    await expect(page.locator('#briefing-step')).toHaveText('03 / 06');
    await expect(page.locator('.lens-btn[data-lens="energy"]')).toHaveClass(/active/);
  });

  test('S55: Clicking Prev on Stop 01 / 06 wraps cleanly to Stop 06 / 06 (Dakhla Atlantic)', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-prev');
    await expect(page.locator('#briefing-step')).toHaveText('06 / 06');
    await expect(page.locator('#briefing-title')).toContainText('Dakhla');
  });

  test('S56: Clicking Play/Pause toggles icon between ❚❚ and ▶', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-play')).toHaveText('❚❚');
    await page.click('#briefing-play');
    await expect(page.locator('#briefing-play')).toHaveText('▶');
    await page.click('#briefing-play');
    await expect(page.locator('#briefing-play')).toHaveText('❚❚');
  });

  test('S57: Progress bar width updates proportionally on Stop 03 / 06 (50%) and Stop 06 / 06 (100%)', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-next');
    await page.click('#briefing-next');
    await expect(page.locator('#briefing-progress-fill')).toHaveAttribute('style', /50%/);
    await page.click('#briefing-next');
    await page.click('#briefing-next');
    await page.click('#briefing-next');
    await expect(page.locator('#briefing-progress-fill')).toHaveAttribute('style', /100%/);
  });

  test('S58: Pressing Escape exits the briefing tour and hides #briefing-bar', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-bar')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#briefing-bar')).toBeHidden();
  });

  test('S59: Clicking Exit (✕) closes the briefing tour cleanly', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-exit');
    await expect(page.locator('#briefing-bar')).toBeHidden();
  });

  test('S60: Re-launching briefing after exit always restarts cleanly at Stop 01 / 06', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    await page.click('#briefing-next');
    await page.click('#briefing-exit');
    await page.click('#btn-briefing');
    await expect(page.locator('#briefing-step')).toHaveText('01 / 06');
  });
});
