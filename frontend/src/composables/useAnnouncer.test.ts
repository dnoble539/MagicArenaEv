import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { useAnnouncer } from './useAnnouncer'

describe('useAnnouncer', () => {
  it('publishes a message', async () => {
    const { announce, announcement } = useAnnouncer()
    announce('Gespeichert')
    await nextTick()
    expect(announcement.value).toBe('Gespeichert')
  })

  it('clears the region first, so that a repeated message is read again', async () => {
    const { announce, announcement } = useAnnouncer()
    announce('Fehler')
    await nextTick()
    announce('Fehler')
    expect(announcement.value).toBe('')
    await nextTick()
    expect(announcement.value).toBe('Fehler')
  })

  it('keeps only the latest of several messages', async () => {
    const { announce, announcement } = useAnnouncer()
    announce('eins')
    announce('zwei')
    await nextTick()
    expect(announcement.value).toBe('zwei')
  })
})
