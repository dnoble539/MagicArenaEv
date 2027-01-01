import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

/** Prüft jede Seite in jedem Zustand gegen vorgegebene Antworten, ohne Backend. */
export default defineConfig({
  testDir: './e2e/ui',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    channel: 'msedge',
    locale: 'de-DE',
    trace: 'retain-on-failure',
    // Sonst misst axe mitten in einer Einblendung. Animiert werden nur Ladeanzeigen und Dialoge.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Edge'], channel: 'msedge', locale: 'de-DE' } },
    {
      name: 'phone',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 360, height: 780 },
        channel: 'msedge',
        locale: 'de-DE',
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: false,
  },
})
