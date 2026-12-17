import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4199',
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium'),
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4199 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4199',
    reuseExistingServer: false,
  },
})

