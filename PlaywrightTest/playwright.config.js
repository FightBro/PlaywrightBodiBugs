// @ts-check
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    /* Browser sichtbar machen */
    headless: false,

    /* 1 Sekunde zwischen jedem Schritt – gut für Präsentation */
    launchOptions: {
      slowMo: 1000,
    },

    trace: 'on-first-retry',
  },

  /* Nur Chromium – reicht für die Präsentation */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});