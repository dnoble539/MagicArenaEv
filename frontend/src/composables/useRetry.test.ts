import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from '@/api/apiError'
import { useRequest } from './useRequest'
import { useRetry } from './useRetry'

const unavailable = () => Promise.reject(new ApiError('unavailable'))

/** Ein Request, dessen nächste Antwort der Test bestimmt. */
const setup = async () => {
  let answer: () => Promise<string> = unavailable
  const request = useRequest(() => answer())
  const retry = useRetry(request.status, () => request.run())
  await request.run()
  return {
    ...request,
    ...retry,
    answerWith: (next: () => Promise<string>) => {
      answer = next
    },
  }
}

describe('useRetry', () => {
  beforeEach(() => {
    document.body.innerHTML = '<h1 tabindex="-1">Events</h1><button>Retry</button><input />'
  })

  it('keeps the failure visible while the retry is running', async () => {
    const { hasFailed, isRetrying, retry, answerWith } = await setup()
    expect(hasFailed.value).toBe(true)
    expect(isRetrying.value).toBe(false)

    answerWith(() => Promise.resolve('ok'))
    const running = retry()
    expect(hasFailed.value).toBe(true)
    expect(isRetrying.value).toBe(true)
    await running
    expect(hasFailed.value).toBe(false)
    expect(isRetrying.value).toBe(false)
  })

  it('does not count a normal request as a retry', async () => {
    const { hasFailed, run, answerWith } = await setup()
    answerWith(() => new Promise(() => undefined))
    void run()
    expect(hasFailed.value).toBe(false)
  })

  it('moves the focus to the heading when the button is gone', async () => {
    const { retry, answerWith } = await setup()
    answerWith(() => Promise.resolve('ok'))
    const button = document.querySelector('button')
    button?.focus()
    const running = retry()
    button?.remove()
    await running
    expect(document.querySelector('h1')).toHaveFocus()
  })

  it('keeps the focus when it fails again or has moved on', async () => {
    const { retry, answerWith } = await setup()
    document.querySelector('button')?.focus()
    await retry()
    expect(document.querySelector('button')).toHaveFocus()

    answerWith(() => Promise.resolve('ok'))
    const running = retry()
    document.querySelector('input')?.focus()
    await running
    await flushPromises()
    expect(document.querySelector('input')).toHaveFocus()
  })
})
