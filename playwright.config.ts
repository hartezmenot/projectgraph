import { defineConfig, devices } from '@playwright/test';

// E2E tests open the BUILT dist/projectgraph.html through file:// (run `npm run build` first).
// Projects:
//  - chromium: Playwright's bundled Chromium (needs `npx playwright install chromium`).
//  - msedge:   the locally installed Microsoft Edge (Windows/macOS), no download needed.
//  - firefox / webkit: optional engines (`npx playwright install firefox webkit`).
// Playwright's WebKit is NOT Safari; a pass there is not macOS+Safari evidence (AT16).
const only = process.env.PG_BROWSERS?.split(',').map((s) => s.trim());

const all = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'msedge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
    trace: 'retain-on-failure',
  },
  projects: only ? all.filter((p) => only.includes(p.name)) : all.filter((p) => p.name === 'chromium'),
});
