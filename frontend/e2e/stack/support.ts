import { test as base } from '../ui/support'

/**
 * `request` läuft in Node, dort gilt die Namensauflösung aus der Browser-Konfiguration nicht.
 * Deshalb geht es direkt an 127.0.0.1, mit dem Host-Header der echten Adresse.
 */
export const test = base.extend({
  request: async ({ playwright, baseURL }, use) => {
    const { host, port } = new URL(baseURL ?? '')
    const context = await playwright.request.newContext({
      baseURL: `http://127.0.0.1:${port}`,
      extraHTTPHeaders: { Host: host },
      maxRedirects: 0,
    })
    await use(context)
    await context.dispose()
  },
})

export { expect } from '../ui/support'
