import { test, expect } from '@playwright/test';
import { gotoReady, installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 15: Security, XSS & Injection Fuzzing (S141–S150)', () => {
  test('S141: XSS payload in mocked MoroccoAPI dam name is safely escaped in Dossier', async ({ page }) => {
    await gotoReady(page, '/', {
      dams: {
        data: [{
          id: 'al-wahda',
          name: { fr: '<img src=x onerror="window.__xssDam=true">Al Wahda', ar: 'الوحدة' },
          basin: 'sebou',
          latest_level: { date: '2026-10-12', volume_mm3: 100, filling_rate_pct: 12, previous_year_filling_rate_pct: 40 },
        }],
      },
    });
    expect(await page.evaluate(() => Boolean(window.__xssDam))).toBe(false);
    await expect(page.locator('#dossier-body img')).toHaveCount(0);
  });

  test('S142: XSS payload in mocked USGS earthquake place is safely escaped in Alerts', async ({ page }) => {
    await gotoReady(page, '/', {
      quakes: {
        type: 'FeatureCollection',
        features: [{
          id: 'xss_q',
          type: 'Feature',
          properties: { mag: 4.5, place: '<img src=x onerror="window.__xssQuake=true">Rif', time: Date.now() },
          geometry: { type: 'Point', coordinates: [-4.1, 35.1, 10] },
        }],
      },
    });
    expect(await page.evaluate(() => Boolean(window.__xssQuake))).toBe(false);
    await expect(page.locator('#alert-list-box img')).toHaveCount(0);
  });

  test('S143: XSS payload in mocked NASA EONET event title is safely escaped', async ({ page }) => {
    await gotoReady(page, '/', {
      eonet: {
        events: [{
          id: 'xss_e',
          title: '<svg onload="window.__xssEonet=true">Fire',
          categories: [{ title: 'Wildfires' }],
          geometry: [{ date: '2026-12-21', coordinates: [-5.2, 35.1] }],
        }],
      },
    });
    expect(await page.evaluate(() => Boolean(window.__xssEonet))).toBe(false);
    await expect(page.locator('#alert-list-box svg')).toHaveCount(0);
  });

  test('S144: XSS payload in live-feeds.json news title and javascript: URL are blocked/escaped', async ({ page }) => {
    await installApiMocks(page);
    await page.route('**/data/live-feeds.json', (r) =>
      r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          generatedAt: '2026-12-22T00:00:00Z',
          news: [{ title: '<img src=x onerror="window.__xssNews=true">Headline', link: 'javascript:alert(1)', source: 'EvilRSS', pubDate: '2026-12-22' }],
          flights: [],
        }),
      })
    );
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#dossier-body .kpi-grid', { state: 'visible' });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => Boolean(window.__xssNews))).toBe(false);
    await expect(page.locator('#news-wire-list a[href^="javascript:"]')).toHaveCount(0);
  });

  test('S145: XSS payload in URL query params does not execute or corrupt DOM', async ({ page }) => {
    await gotoReady(page, '/?lens=%3Cimg%20src=x%20onerror=window.__xssUrl=1%3E&choro=%22%3E%3Cscript%3E');
    expect(await page.evaluate(() => Boolean(window.__xssUrl))).toBe(false);
  });

  test('S146: Prototype pollution query param (?__proto__[polluted]=true) does not pollute Object.prototype', async ({ page }) => {
    await gotoReady(page, '/?__proto__[polluted]=true&constructor[prototype][polluted]=true');
    expect(await page.evaluate(() => ({}).polluted)).toBeUndefined();
  });

  test('S147: 5,000-character search input does not freeze UI or throw errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.fill('#search-input', 'a'.repeat(5000));
    await expect(page.locator('#search-results')).not.toHaveClass(/open/);
    expect(errors).toEqual([]);
  });

  test('S148: Special regex metacharacters in search input ([.*+?^${}()|[]) do not throw', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.fill('#search-input', '[.*+?^${}()|[\\]\\');
    await expect(page.locator('#search-results')).not.toHaveClass(/open/);
    expect(errors).toEqual([]);
  });

  test('S149: SQL-like string in search input is handled harmlessly', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.fill('#search-input', "' OR 1=1; DROP TABLE dams;--");
    expect(errors).toEqual([]);
  });

  test('S150: Every external link rendered in MarocMonitor UI uses HTTPS and safe rel attributes', async ({ page }) => {
    await gotoReady(page);
    const unsafeLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#dossier a[target="_blank"], #topbar a[target="_blank"]'))
        .filter((a) => !a.href.startsWith('https://') || !(a.rel || '').includes('noopener'))
        .map((a) => a.href)
    );
    expect(unsafeLinks).toEqual([]);
  });
});
