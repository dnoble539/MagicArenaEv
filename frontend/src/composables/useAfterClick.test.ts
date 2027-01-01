import { fireEvent } from '@testing-library/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withSetup } from '@/test/render'
import { useAfterClick } from './useAfterClick'

describe('useAfterClick', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('runs at once when no pointer is pressed', () => {
    const callback = vi.fn()
    withSetup(useAfterClick)(callback)
    expect(callback).toHaveBeenCalledOnce()
  })

  it.each(['pointerUp', 'pointerCancel'] as const)(
    'waits for the whole click while the pointer is pressed (%s)',
    (release) => {
      const callback = vi.fn()
      const afterClick = withSetup(useAfterClick)
      fireEvent.pointerDown(document.body)
      afterClick(callback)
      vi.runAllTimers()
      expect(callback).not.toHaveBeenCalled()

      fireEvent[release](document.body)
      expect(callback).not.toHaveBeenCalled()
      vi.runAllTimers()
      expect(callback).toHaveBeenCalledOnce()
    },
  )
})
