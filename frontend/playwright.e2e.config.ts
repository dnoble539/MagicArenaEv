import { defineConfig, devices } from '@playwright/test'

const host = 'magic-arena-ev.test'

/**
 * Prüft den echten Stack mit Wegwerf-Datenbank. Startet selbst nichts, im Projektordner:
 *
 *   ./gradlew bootJar
 *   docker compose -p magic-arena-e2e -f docker-compose.yml -f docker-compose.e2e.yml --profile app up -d --build --wait
 *   npm --prefix frontend run test:e2e
 *   docker compose -p magic-arena-e2e -f docker-compose.yml -f docker-compose.e2e.yml --profile app down
 */
export default defineConfig({
  testDir: './e2e/stack',
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  reporter: [['list']],
  use: {
    ...devices['Desktop Edge'],
    channel: 'msedge',
    locale: 'de-DE',
    baseURL: `http://${host}:8090`,
    // So braucht der Test keinen Eintrag in der hosts-Datei.
    launchOptions: { args: [`--host-resolver-rules=MAP ${host} 127.0.0.1`] },
    trace: 'retain-on-failure',
  },
})
