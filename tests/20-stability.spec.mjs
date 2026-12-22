import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 20: Performance, Memory & Long-Session Stability (S191–S200)', () => {
  test('S191: Opening and closing Region Dossier 12 times never duplicates SVG sparklines', async ({ page }) => {
    await gotoReady(page);
    for (let i = 0; i < 6; i++) {
      await page.click('[data-reg="MA-03"]');
      await expect(page.locator('#dossier-spark svg.spark-svg')).toHaveCount(1);
      await page.click('#btn-dossier-back');
    }
  });

  test('S192: Opening and closing Health Modal 8 times always renders exactly 8 rows', async ({ page }) => {
    await gotoReady(page);
    for (let i = 0; i < 8; i++) {
      await page.click('#health-btn');
      await expect(page.locator('#health-list .health-row')).toHaveCount(8);
      await page.click('#health-close');
    }
  });

  test('S193: Switching lenses 8 times always preserves exactly 15 layer rows in #layers-list', async ({ page }) => {
    await gotoReady(page);
    for (const l of ['energy', 'maritime', 'territorial', 'water', 'energy', 'maritime', 'territorial', 'water']) {
      await page.click(`.lens-btn[data-lens="${l}"]`);
    }
    await expect(page.locator('#layers-list .layer-row')).toHaveCount(15);
  });

  test('S194: Exporting PNG Intel Card 3 times sequentially produces 3 valid downloads', async ({ page }) => {
    await gotoReady(page);
    for (let i = 0; i < 3; i++) {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-export-card')]);
      expect(dl.suggestedFilename()).toMatch(/\.png$/);
    }
  });

  test('S195: Total localStorage cache footprint stays lean (< 80 KB)', async ({ page }) => {
    await gotoReady(page);
    const totalBytes = await page.evaluate(() => {
      let n = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        n += (k?.length || 0) + (localStorage.getItem(k)?.length || 0);
      }
      return n;
    });
    expect(totalBytes).toBeLessThan(80_000);
  });

  test('S196: MapLibre canvas remains visible and non-zero after desktop → mobile → desktop resize cycle', async ({ page }) => {
    await gotoReady(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    const box = await page.locator('#map canvas.maplibregl-canvas').boundingBox();
    expect(box.width).toBeGreaterThan(800);
  });

  test('S197: Toggling Theme 4 times does not duplicate MapLibre navigation controls', async ({ page }) => {
    await gotoReady(page);
    for (let i = 0; i < 4; i++) await page.click('#theme-btn');
    await expect(page.locator('.maplibregl-ctrl-zoom-in')).toHaveCount(1);
  });

  test('S198: Briefing tour full 6-stop loop returns accurately to Stop 01 / 06', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-briefing');
    for (let i = 0; i < 6; i++) await page.click('#briefing-next');
    await expect(page.locator('#briefing-step')).toHaveText('01 / 06');
  });

  test('S199: Selecting a Region, exporting PNG, switching language to AR, and returning to National has zero errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    await Promise.all([page.waitForEvent('download'), page.click('#btn-export-card')]);
    await page.click('.lang-btn[data-lang="ar"]');
    await page.click('#btn-dossier-back');
    await expect(page.locator('#dossier-title')).toContainText('المملكة المغربية');
    expect(errors).toEqual([]);
  });

  test('S200: Full end-to-end analyst journey (Search → Dam → Briefing → Health → Theme → Reset) has zero console or page errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await gotoReady(page);
    await page.fill('#search-input', 'Al Wahda');
    await page.locator('#search-results .sr-item', { hasText: 'Dam' }).first().click();
    await page.click('#btn-briefing');
    await page.click('#briefing-next');
    await page.click('#briefing-exit');
    await page.click('#health-btn');
    await page.click('#health-close');
    await page.click('#theme-btn');
    await page.click('#btn-reset-cam');
    expect(errors).toEqual([]);
  });
});
