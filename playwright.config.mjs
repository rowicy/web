import { defineConfig } from '@playwright/test';

if (!process.env.VISUAL_BASE_DIR) {
  throw new Error('Set VISUAL_BASE_DIR to the built base branch worktree.');
}

const baseline = 'http://127.0.0.1:4371';
const candidate = 'http://127.0.0.1:4372';

export default defineConfig({
  testDir: './tests/visual',
  snapshotDir: './visual-baselines',
  snapshotPathTemplate: '{snapshotDir}/{projectName}/{arg}{ext}',
  updateSnapshots: 'none',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  workers: 2,
  use: {
    browserName: 'chromium',
    javaScriptEnabled: false,
    deviceScaleFactor: 1,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    locale: 'ja-JP',
    timezoneId: 'UTC',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    {
      command: 'python3 -m http.server 4371 --bind 127.0.0.1 --directory dist',
      cwd: process.env.VISUAL_BASE_DIR,
      url: baseline,
      stderr: 'ignore',
    },
    {
      command: 'python3 -m http.server 4372 --bind 127.0.0.1 --directory dist',
      url: candidate,
      stderr: 'ignore',
    },
  ],
});
