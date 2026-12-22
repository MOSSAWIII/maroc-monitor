import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 11: v1.1 Features Deep Audit (S101–S110)', () => {
  test('S101: Floating Map Legend renders Saharan Dust gradient and Dam thresholds on default load', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#map-legend')).toBeVisible();
    await expect(page.locator('#map-legend')).toContainText('Saharan Dust');
    await expect(page.locator('#map-legend .legend-dot')).toHaveCount(3);
  });

  test('S102: Map Legend hides completely when choropleth is "none" AND dams layer is OFF', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await expect(page.locator('#map-legend')).toBeHidden();
  });

  test('S103: Map Legend updates gradient title when switching to Temperature and Population choropleths', async ({ page }) => {
    await gotoReady(page);
    await page.selectOption('#choropleth-select', 'temp');
    await expect(page.locator('#map-legend')).toContainText('Live Temp');
    await page.selectOption('#choropleth-select', 'population');
    await expect(page.locator('#map-legend')).toContainText('RGPH 2024 Pop.');
  });

  test('S104: National Dossier renders YoY Dam Recovery strip with positive delta-up badges', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#yoy-dams-list .asset-row')).toHaveCount(4);
    await expect(page.locator('#yoy-dams-list .delta-up').first()).toContainText('+');
  });

  test('S105: Negative YoY dam delta renders with .delta-dn styling', async ({ page }) => {
    await gotoReady(page, '/', {
      dams: {
        data: [
          { id: 'al-wahda', name: { fr: 'Al Wahda', ar: 'الوحدة' }, basin: 'sebou', latest_level: { date: '2026-10-12', volume_mm3: 900, filling_rate_pct: 25, previous_year_filling_rate_pct: 60 } },
        ],
      },
    });
    await expect(page.locator('#yoy-dams-list .delta-dn')).toContainText('-35 pts');
  });

  test('S106: Clicking a dam in YoY Recovery strip opens Dam Dossier with YoY comparison subtitle', async ({ page }) => {
    await gotoReady(page);
    await page.locator('#yoy-dams-list .asset-row').first().click();
    await expect(page.locator('#dossier-kicker')).toContainText('DAM DOSSIER');
    await expect(page.locator('#dossier-body')).toContainText('pts YoY');
  });

  test('S107: Clicking a Region with a hydraulic basin renders BOTH Weather and GloFAS River Discharge sparklines', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-03"]');
    await expect(page.locator('#dossier-spark svg.spark-svg')).toBeVisible();
    await expect(page.locator('#dossier-flood-spark svg.spark-svg')).toBeVisible();
  });

  test('S108: Clicking a Dam renders its hydraulic basin GloFAS 7-day discharge sparkline', async ({ page }) => {
    await gotoReady(page);
    await page.locator('#yoy-dams-list .asset-row').first().click();
    await expect(page.locator('#dossier-flood-spark svg.spark-svg')).toBeVisible();
  });

  test('S109: Morocco Live Wire renders links with safe target="_blank" and rel="noopener noreferrer"', async ({ page }) => {
    await gotoReady(page);
    const firstNews = page.locator('#news-wire-list a').first();
    await expect(firstNews).toBeVisible();
    await expect(firstNews).toHaveAttribute('target', '_blank');
    await expect(firstNews).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('S110: App survives gracefully if ./data/live-feeds.json returns HTTP 404', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await installApiMocks(page);
    await page.route('**/data/live-feeds.json', (r) => r.fulfill({ status: 404, body: 'Not Found' }));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    await expect(page.locator('#news-wire-list')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
