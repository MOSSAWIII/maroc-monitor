import { test, expect } from '@playwright/test';
import { gotoReady } from './helpers/mock-apis.mjs';

test.describe('Suite 19: Accessibility, Focus Management & Keyboard-Only Flow (S181–S190)', () => {
  test('S181: Every interactive <button> on screen has accessible text, aria-label, or title', async ({ page }) => {
    await gotoReady(page);
    const unlabeled = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button'))
        .filter((b) => {
          const text = (b.textContent || '').trim();
          const label = b.getAttribute('aria-label') || b.getAttribute('title') || '';
          return !text && !label;
        })
        .map((b) => b.outerHTML.slice(0, 80))
    );
    expect(unlabeled).toEqual([]);
  });

  test('S182: Every <input> and <select> has an associated <label> or aria-label', async ({ page }) => {
    await gotoReady(page);
    const unlabeled = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, select'))
        .filter((el) => {
          const hasAria = Boolean(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
          const hasLabel = Boolean(el.id && document.querySelector(`label[for="${el.id}"]`));
          return !hasAria && !hasLabel;
        })
        .map((el) => el.outerHTML.slice(0, 80))
    );
    expect(unlabeled).toEqual([]);
  });

  test('S183: Exactly one <h1> exists on the page for clean screen-reader outline', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('S184: Pressing Enter on a focused lens button activates that lens', async ({ page }) => {
    await gotoReady(page);
    await page.locator('.lens-btn[data-lens="energy"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.lens-btn[data-lens="energy"]')).toHaveClass(/active/);
  });

  test('S185: Pressing Space on a focused layer row toggles that layer', async ({ page }) => {
    await gotoReady(page);
    const row = page.locator('.layer-row[data-layer="dams"]');
    await row.focus();
    await page.keyboard.press('Space');
    await expect(row).not.toHaveClass(/on/);
  });

  test('S186: aria-pressed accurately tracks #btn-layers and #btn-dossier-toggle states', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#btn-layers')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#btn-layers');
    await expect(page.locator('#btn-layers')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#btn-dossier-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#btn-dossier-toggle');
    await expect(page.locator('#btn-dossier-toggle')).toHaveAttribute('aria-pressed', 'false');
  });

  test('S187: CSS color-scheme property matches active Dark and Light themes', async ({ page }) => {
    await gotoReady(page);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain('dark');
    await page.click('#theme-btn');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain('light');
  });

  test('S188: Toast region uses role="status" and aria-live="polite"', async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator('#toast')).toHaveAttribute('role', 'status');
    await expect(page.locator('#toast')).toHaveAttribute('aria-live', 'polite');
  });

  test('S189: Tabbing from top of document reaches skip-link first', async ({ page }) => {
    await gotoReady(page);
    await page.keyboard.press('Tab');
    await expect(page.locator('a.skip-link')).toBeFocused();
  });

  test('S190: html[lang] always stays synchronized across EN → FR → AR → EN switches', async ({ page }) => {
    await gotoReady(page);
    for (const lang of ['fr', 'ar', 'en']) {
      await page.click(`.lang-btn[data-lang="${lang}"]`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    }
  });
});
