import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir:'./tests', fullyParallel:true, retries:process.env.CI ? 1 : 0,
  expect:{timeout:15_000},
  use:{baseURL:process.env.E2E_BASE_URL || 'http://localhost:3000', trace:'retain-on-failure'},
  projects:[{name:'chromium',use:{...devices['Desktop Chrome'],launchOptions:{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined}}}],
});
