import { afterEach, describe, expect, it } from 'vitest'
import { useJustCreated } from './useJustCreated'

describe('useJustCreated', () => {
  afterEach(() => {
    window.history.replaceState(null, '')
  })

  it('is true once after the event was created', () => {
    window.history.replaceState({ created: true, position: 3 }, '')
    expect(useJustCreated()).toBe(true)
    expect(useJustCreated()).toBe(false)
  })

  it('leaves the rest of the history entry to the router', () => {
    window.history.replaceState({ created: true, position: 3 }, '')
    useJustCreated()
    // Ausdrücklich `false`: Einen fehlenden Schlüssel würde der Router aus seinem Speicher ergänzen.
    expect(window.history.state).toEqual({ created: false, position: 3 })
  })

  it('is false without a history entry', () => {
    window.history.replaceState(null, '')
    expect(useJustCreated()).toBe(false)
    expect(window.history.state).toBeNull()
  })
})
