import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const cachedChrome = path.join(
  process.env.LOCALAPPDATA || '',
  'ms-playwright',
  'chromium-1208',
  'chrome-win64',
  'chrome.exe'
);

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  timeout: 25_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 8_000,
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: fs.existsSync(cachedChrome) ? cachedChrome : undefined,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    },
  },
  webServer: {
    command: 'node tests/server.mjs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 10_000,
  },
});
