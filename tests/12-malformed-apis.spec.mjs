import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 12: Malformed, Corrupt & Hostile API Payloads (S111–S120)', () => {
  test('S111: MoroccoAPI returning null/missing latest_level and unknown dam ID does not crash', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      dams: { data: [{ id: 'unknown-dam-xyz', name: null, basin: null, latest_level: null }] },
    });
    expect(errors).toEqual([]);
  });

  test('S112: Open-Meteo Weather returning null temperatures in daily array does not crash D3 sparkline', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      weather: [{ current: { temperature_2m: null, wind_speed_10m: null }, daily: { time: ['2026-12-22', '2026-12-23'], temperature_2m_max: [null, 22] } }],
    });
    await page.click('[data-reg="MA-01"]');
    expect(errors).toEqual([]);
  });

  test('S113: Open-Meteo Marine returning null wave_height and null sea_surface_temperature does not crash Briefing or Port Dossier', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      marine: Array.from({ length: 7 }, () => ({ current: { wave_height: null, wave_period: null, sea_surface_temperature: null } })),
    });
    await page.click('#btn-briefing');
    await page.fill('#search-input', 'Tanger Med');
    await page.locator('#search-results .sr-item', { hasText: 'Port' }).first().click();
    expect(errors).toEqual([]);
  });

  test('S114: Open-Meteo Dust returning empty array [] does not crash alerts or KPIs', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', { dust: [] });
    await expect(page.locator('#dossier-body')).toContainText('—');
    expect(errors).toEqual([]);
  });

  test('S115: Open-Meteo Flood returning all-null river_discharge does not crash sparkline', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      flood: Array.from({ length: 9 }, () => ({ daily: { time: ['2026-12-22'], river_discharge: [null] } })),
    });
    await page.click('[data-reg="MA-03"]');
    expect(errors).toEqual([]);
  });

  test('S116: USGS returning features with missing geometry or null magnitude is filtered safely', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      quakes: {
        type: 'FeatureCollection',
        features: [
          { id: 'bad1', properties: { mag: null, place: null }, geometry: null },
          { id: 'bad2', properties: { mag: 3.5, place: 'Atlas' }, geometry: { type: 'Point', coordinates: [-7.5, 31.5] } },
        ],
      },
    });
    expect(errors).toEqual([]);
  });

  test('S117: NASA EONET returning empty geometry arrays does not crash map source', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      eonet: { events: [{ id: 'E1', title: 'Empty', categories: [], geometry: [] }] },
    });
    expect(errors).toEqual([]);
  });

  test('S118: FX API returning EUR=0 (division by zero) never displays Infinity or NaN', async ({ page }) => {
    await gotoReady(page, '/', { fx: { rates: { USD: 1, MAD: 10, EUR: 0 } } });
    await expect(page.locator('#fx-eur')).toHaveText('—');
    await expect(page.locator('#fx-usd')).toHaveText('10.00');
  });

  test('S119: Upstream returning HTTP 200 HTML error page ("502 Bad Gateway") marks feed DEGRADED cleanly', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/', {
      dams: (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>502 Bad Gateway</body></html>' }),
    });
    await page.click('#health-btn');
    await expect(page.locator('#health-list .health-row', { hasText: 'MoroccoAPI Dams' }).locator('.health-badge')).toHaveText('degraded');
    expect(errors).toEqual([]);
  });

  test('S120: Corrupted JSON in localStorage cache does not break boot or fallback', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await installApiMocks(page, { dams: 500 });
    await page.addInitScript(() => {
      localStorage.setItem('mm_cache_v1_dams', '{corrupted_json!!!');
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    expect(errors).toEqual([]);
  });
});
