import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 05: Intelligence Dossier & D3 Sparklines (S41–S50)', () => {
  test('S41: National dossier renders all 6 live KPI cards', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#dossier-body .kpi-card')).toHaveCount(6);
    await expect(page.locator('#dossier-body')).toContainText('36.83M');
  });

  test('S42: National dossier renders all 12 Moroccan regions in the quick snapshot list', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#regions-quick-list .asset-row')).toHaveCount(12);
  });

  test('S43: Clicking a region in the quick list opens its Region Dossier with RGPH 2024 stats', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await expect(page.locator('#dossier-title')).toContainText('Casablanca-Settat');
    await expect(page.locator('#dossier-body')).toContainText('32.2%');
  });

  test('S44: Region Dossier renders a D3 v7 SVG 7-day trend sparkline with path and data points', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-01"]');
    const spark = page.locator('#dossier-spark svg.spark-svg');
    await expect(spark).toBeVisible();
    await expect(spark.locator('circle')).toHaveCount(7);
  });

  test('S45: Region Dossier displays regional strategic pillars and local strategic assets', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await expect(page.locator('#dossier-body .bm-pill').first()).toBeVisible();
    await expect(page.locator('#dossier-body .asset-row').first()).toBeVisible();
  });

  test('S46: Clicking Back button (←) in Entity Dossier returns cleanly to National Overview', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-08"]');
    await expect(page.locator('#btn-dossier-back')).toBeVisible();
    await page.click('#btn-dossier-back');
    await expect(page.locator('#dossier-kicker')).toContainText('NATIONAL');
    await expect(page.locator('#btn-dossier-back')).toBeHidden();
  });

  test('S47: Live Physical Alerts list populates sorted threshold alerts (Critical Dam, Seismic, Dust, Swell)', async ({ page }) => {
    await gotoReady(page);
    const alerts = page.locator('#alert-list-box .alert-card');
    const count = await alerts.count();
    expect(count).toBeGreaterThanOrEqual(4);
    await expect(page.locator('#alert-list-box')).toContainText('CRITICAL DAM');
    await expect(page.locator('#alert-list-box')).toContainText('SEISMIC');
  });

  test('S48: Clicking a live Alert card selects the corresponding entity dossier', async ({ page }) => {
    await gotoReady(page);
    await page.locator('#alert-list-box .alert-card').first().click();
    await expect(page.locator('#btn-dossier-back')).toBeVisible();
  });

  test('S49: Dossier rail toggle collapses and expands #dossier via body.dossier-closed', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-dossier-toggle');
    await expect(page.locator('body')).toHaveClass(/dossier-closed/);
    await expect(page.locator('#btn-dossier-toggle')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#btn-dossier-toggle');
    await expect(page.locator('body')).not.toHaveClass(/dossier-closed/);
  });

  test('S50: Clicking a strategic asset row inside a Region Dossier executes camera fly without error', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await page.locator('#dossier-body .asset-row').first().click();
    expect(errors).toEqual([]);
  });
});
