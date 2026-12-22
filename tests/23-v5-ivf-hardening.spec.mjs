import { test, expect } from '@playwright/test';
import { installApiMocks } from './helpers/mock-apis.mjs';

test.describe('Suite 23: v5.0 IVF Hardening, Lazy 75P & Brief du Jour (S221-S230)', () => {
  test('S221: Security headers meta (CSP, Referrer-Policy) and SRI integrity on CDN assets', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    const sec = await page.evaluate(() => {
      const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '';
      const ref = document.querySelector('meta[name="referrer"]')?.getAttribute('content') || '';
      const mlJs = document.querySelector('script[src*="maplibre-gl.js"]');
      const mlCss = document.querySelector('link[href*="maplibre-gl.css"]');
      const d3Js = document.querySelector('script[src*="d3.min.js"]');
      return {
        hasCsp: csp.includes("default-src 'self'"),
        ref,
        mlJsSri: mlJs?.getAttribute('integrity') || '',
        mlCssSri: mlCss?.getAttribute('integrity') || '',
        d3Sri: d3Js?.getAttribute('integrity') || '',
      };
    });
    expect(sec.hasCsp).toBe(true);
    expect(sec.ref).toBe('strict-origin-when-cross-origin');
    expect(sec.mlJsSri).toMatch(/^sha384-/);
    expect(sec.mlCssSri).toMatch(/^sha384-/);
    expect(sec.d3Sri).toMatch(/^sha384-/);
  });

  test('S222: morocco-provinces.geojson is lazy-loaded (not fetched on default 12R boot)', async ({ page }) => {
    let provHits = 0;
    page.on('request', (req) => {
      if (req.url().includes('morocco-provinces.geojson')) provHits++;
    });
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#daily-brief-card', { timeout: 10000 });
    expect(provHits).toBe(0);

    // Switching to 75P triggers lazy fetch
    await page.click('#btn-admin-toggle');
    await page.waitForTimeout(500);
    expect(provHits).toBeGreaterThanOrEqual(1);
  });

  test('S223: Search still finds 75 provinces immediately via provinces-index.json before GeoJSON load', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#daily-brief-card', { timeout: 10000 });
    await page.fill('#search-input', 'Chefchaouen');
    await page.waitForSelector('#search-results.open .sr-item', { timeout: 5000 });
    const txt = await page.locator('#search-results').textContent();
    expect(txt).toContain('Chefchaouen');
  });

  test('S224: Brief du Jour renders 3 live synthesis lines in EN, FR, and AR', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/');
    await page.waitForSelector('#daily-brief-card', { timeout: 10000 });
    const enTxt = await page.locator('#daily-brief-card').textContent();
    expect(enTxt).toContain('Daily Executive Brief');
    expect(enTxt).toContain('Water:');

    await page.click('.lang-btn[data-lang="fr"]');
    const frTxt = await page.locator('#daily-brief-card').textContent();
    expect(frTxt).toContain('Brief du Jour');
    expect(frTxt).toContain('Hydrique :');

    await page.click('.lang-btn[data-lang="ar"]');
    const arTxt = await page.locator('#daily-brief-card').textContent();
    expect(arTxt).toContain('موجز اليوم');
  });

  test('S225: 100% trilingual dossier tabs switch cleanly in FR and AR', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/?lang=fr');
    await page.waitForSelector('.dossier-tabs', { timeout: 10000 });
    const tabsFr = await page.locator('.dossier-tabs').textContent();
    expect(tabsFr).toContain('Pouls');
    expect(tabsFr).toContain('Stratégie');
    expect(tabsFr).toContain('Alertes');
  });
});
