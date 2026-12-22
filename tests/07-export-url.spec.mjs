import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 07: PNG Intel Card Export & URL State Sync (S61–S70)', () => {
  test('S61: Clicking PNG in National view downloads a valid PNG binary (>10 KB)', async ({ page }) => {
    await gotoReady(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btn-export-card'),
    ]);
    expect(download.suggestedFilename()).toMatch(/^marocmonitor-national-\d+\.png$/);
    const filePath = await download.path();
    const buf = fs.readFileSync(filePath);
    expect(buf.length).toBeGreaterThan(10_000);
    // Verify PNG magic signature 89 50 4E 47
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
    expect(buf[2]).toBe(0x4e);
    expect(buf[3]).toBe(0x47);
  });

  test('S62: Clicking PNG in Region Dossier includes region code in filename', async ({ page }) => {
    await gotoReady(page);
    await page.click('[data-reg="MA-06"]');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btn-export-card'),
    ]);
    expect(download.suggestedFilename()).toMatch(/^marocmonitor-ma-06-\d+\.png$/);
  });

  test('S63: Clicking PNG in Light Editorial theme succeeds and triggers download toast', async ({ page }) => {
    await gotoReady(page);
    await page.click('#theme-btn');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#btn-export-card'),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.png$/);
    await expect(page.locator('#toast')).toBeVisible();
  });

  test('S64: Switching lens updates URL query parameter ?lens=energy after debounce', async ({ page }) => {
    await gotoReady(page);
    await page.click('.lens-btn[data-lens="energy"]');
    await page.waitForFunction(() => new URLSearchParams(window.location.search).get('lens') === 'energy');
  });

  test('S65: Switching theme and language syncs ?theme=light&lang=fr into URL', async ({ page }) => {
    await gotoReady(page);
    await page.click('#theme-btn');
    await page.click('.lang-btn[data-lang="fr"]');
    await page.waitForFunction(() => {
      const p = new URLSearchParams(window.location.search);
      return p.get('theme') === 'light' && p.get('lang') === 'fr';
    });
  });

  test('S66: Deep-linking ?lens=energy&theme=light&lang=fr hydrates exact state on load', async ({ page }) => {
    await gotoReady(page, '/?lens=energy&theme=light&lang=fr');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('.lens-btn[data-lens="energy"]')).toHaveClass(/active/);
  });

  test('S67: Deep-linking ?admin=provinces&choro=population restores 75P and Population shading', async ({ page }) => {
    await gotoReady(page, '/?admin=provinces&choro=population');
    await expect(page.locator('#admin-toggle-txt')).toHaveText('75P');
    await expect(page.locator('#choropleth-select')).toHaveValue('population');
  });

  test('S68: Deep-linking custom coordinates ?lat=31.63&lng=-7.98&z=8 loads without error', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/?lat=31.63&lng=-7.98&z=8');
    expect(errors).toEqual([]);
  });

  test('S69: Clicking Share rail button triggers shareable URL toast notification', async ({ page }) => {
    await gotoReady(page);
    await page.click('#btn-share');
    await expect(page.locator('#toast')).toBeVisible();
  });

  test('S70: Invalid URL query parameters (?lens=bogus&theme=xyz&lang=zz) fall back gracefully', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await gotoReady(page, '/?lens=bogus&theme=xyz&lang=zz&lat=abc&z=nan');
    await expect(page.locator('.lens-btn[data-lens="water"]')).toHaveClass(/active/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(errors).toEqual([]);
  });
});
