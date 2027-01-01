import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { server } from './server'

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  useAnnouncer().announce('')
})
afterAll(() => {
  server.close()
})
