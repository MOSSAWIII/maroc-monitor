import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 16: Extreme Data & Boundary Value Testing (S151–S160)', () => {
  test('S151: All 25 dams at 0% critical fill still caps alert list at <= 10 items', async ({ page }) => {
    const zeroDams = {
      data: Array.from({ length: 25 }, (_, i) => ({
        id: `dam-${i}`, name: { fr: `Dam ${i}`, ar: `سد ${i}` }, basin: 'sebou',
        latest_level: { date: '2026-10-12', volume_mm3: 0, filling_rate_pct: 0, previous_year_filling_rate_pct: 10 },
      })),
    };
    await gotoReady(page, '/', { dams: zeroDams });
    const count = await page.locator('#alert-list-box .alert-card').count();
    expect(count).toBeLessThanOrEqual(10);
    await expect(page.locator('#dossier-body')).toContainText('0.0%');
  });

  test('S152: All dams at 100% full shows 100.0% avg and zero CRITICAL DAM alerts', async ({ page }) => {
    const fullDams = {
      data: [{ id: 'al-wahda', name: { fr: 'Al Wahda' }, basin: 'sebou', latest_level: { date: '2026-10-12', volume_mm3: 3500, filling_rate_pct: 100, previous_year_filling_rate_pct: 100 } }],
    };
    await gotoReady(page, '/', { dams: fullDams });
    await expect(page.locator('#dossier-body')).toContainText('100.0%');
    await expect(page.locator('#alert-list-box')).not.toContainText('CRITICAL DAM');
  });

  test('S153: Extreme heatwave (52.4°C) and 999 µg/m³ dust renders clean alerts without overflow', async ({ page }) => {
    await gotoReady(page, '/', {
      weather: Array.from({ length: 12 }, () => ({ current: { temperature_2m: 52.4, wind_speed_10m: 95 }, daily: { time: ['2026-12-22', '2026-12-23'], temperature_2m_max: [52.4, 53.1] } })),
      dust: Array.from({ length: 12 }, () => ({ current: { dust: 999, pm2_5: 420, european_aqi: 500 } })),
    });
    await expect(page.locator('#dossier-body')).toContainText('999 µg');
    await expect(page.locator('#alert-list-box')).toContainText('SAHARAN DUST');
  });

  test('S154: Extreme M8.2 earthquake triggers critical SEISMIC M8.2 alert', async ({ page }) => {
    await gotoReady(page, '/', {
      quakes: {
        type: 'FeatureCollection',
        features: [{ id: 'mega', type: 'Feature', properties: { mag: 8.2, place: 'Atlantic Offshore', time: Date.now() }, geometry: { type: 'Point', coordinates: [-10.5, 33.5, 25] } }],
      },
    });
    await expect(page.locator('#alert-list-box .alert-card.crit').first()).toContainText('SEISMIC M8.2');
  });

  test('S155: Zero anomalies across all feeds renders localized empty-alerts message cleanly', async ({ page }) => {
    await gotoReady(page, '/', {
      dams: { data: [{ id: 'al-wahda', name: { fr: 'Al Wahda' }, basin: 'sebou', latest_level: { date: '2026-10-12', volume_mm3: 3000, filling_rate_pct: 85 } }] },
      weather: Array.from({ length: 12 }, () => ({ current: { temperature_2m: 20, wind_speed_10m: 10 }, daily: { time: ['2026-12-22'], temperature_2m_max: [20] } })),
      dust: Array.from({ length: 12 }, () => ({ current: { dust: 5, pm2_5: 4, european_aqi: 12 } })),
      marine: Array.from({ length: 7 }, () => ({ current: { wave_height: 0.8, wave_period: 6, sea_surface_temperature: 18 } })),
      quakes: { type: 'FeatureCollection', features: [] },
      eonet: { events: [] },
    });
    await expect(page.locator('#alert-list-box')).toContainText('No active threshold alerts');
  });

  test('S156: Extreme 9.8 m Atlantic swell triggers critical MARINE SWELL alert', async ({ page }) => {
    await gotoReady(page, '/', {
      marine: Array.from({ length: 7 }, () => ({ current: { wave_height: 9.8, wave_period: 16.2, sea_surface_temperature: 16.5 } })),
    });
    await expect(page.locator('#dossier-body')).toContainText('9.8 m');
    await expect(page.locator('#alert-list-box .alert-card.crit', { hasText: 'MARINE SWELL' }).first()).toBeVisible();
  });

  test('S157: Negative Atlas winter temperatures (-8.5°C) render cleanly in D3 sparkline', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      weather: Array.from({ length: 12 }, () => ({
        current: { temperature_2m: -8.5, wind_speed_10m: 22 },
        daily: { time: ['2026-12-22', '2026-12-23', '2026-12-24'], temperature_2m_max: [-8.5, -5.2, -3.0] },
      })),
    });
    await page.click('[data-reg="MA-08"]');
    await expect(page.locator('#dossier-spark svg.spark-svg')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('S158: Flat constant 7-day sparkline ([20,20,20,20,20,20,20]) renders with valid finite SVG path', async ({ page }) => {
    await gotoReady(page, '/', {
      weather: Array.from({ length: 12 }, () => ({
        current: { temperature_2m: 20, wind_speed_10m: 5 },
        daily: { time: ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'], temperature_2m_max: [20, 20, 20, 20, 20, 20, 20] },
      })),
    });
    await page.click('[data-reg="MA-01"]');
    const dAttr = await page.locator('#dossier-spark svg path').first().getAttribute('d');
    expect(dAttr).not.toContain('NaN');
  });

  test('S159: Single-point 1-day sparkline ([24]) does not produce NaN coordinates in SVG', async ({ page }) => {
    await gotoReady(page, '/', {
      weather: Array.from({ length: 12 }, () => ({
        current: { temperature_2m: 24, wind_speed_10m: 5 },
        daily: { time: ['2026-12-22'], temperature_2m_max: [24] },
      })),
    });
    await page.click('[data-reg="MA-01"]');
    const cx = await page.locator('#dossier-spark svg circle').first().getAttribute('cx');
    expect(cx).not.toBe('NaN');
  });

  test('S160: Empty news array in live-feeds.json cleanly omits Morocco Live Wire section', async ({ page }) => {
    await installApiMocks(page);
    await page.route('**/data/live-feeds.json', (r) =>
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ generatedAt: '2026-12-22', news: [], flights: [] }) })
    );
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    await expect(page.locator('#news-wire-list')).toHaveCount(0);
  });
});
