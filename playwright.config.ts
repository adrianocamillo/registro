import { defineConfig, devices } from '@playwright/test'

const PORT = 5179
const BASE_URL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'line' : [['list']],
  timeout: 30_000,

  use: {
    baseURL: BASE_URL,
    locale: 'it-IT',
    timezoneId: 'Europe/Rome',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'iphone-chiaro',
      use: {
        ...devices['iPhone 14'],
        viewport: { width: 390, height: 844 },
        colorScheme: 'light',
      },
    },
    {
      name: 'iphone-scuro',
      use: {
        ...devices['iPhone 14'],
        viewport: { width: 390, height: 844 },
        colorScheme: 'dark',
      },
    },
  ],

  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
