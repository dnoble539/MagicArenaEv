import { describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { ApiError } from '@/api/apiError'
import { useRequest } from './useRequest'

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useRequest', () => {
  it('starts idle and goes through loading to success', async () => {
    const request = useRequest((_signal, value: number) => Promise.resolve(value * 2))
    expect(request.status.value).toBe('idle')
    const run = request.run(4)
    expect(request.status.value).toBe('loading')
    await run
    expect(request.status.value).toBe('success')
    expect(request.data.value).toBe(8)
  })

  it('keeps the previous result while loading and after a failure', async () => {
    let next = Promise.resolve('first')
    const request = useRequest(() => next)
    await request.run()
    next = Promise.reject(new ApiError('unavailable'))
    const run = request.run()
    expect(request.status.value).toBe('loading')
    expect(request.data.value).toBe('first')
    await run
    expect(request.status.value).toBe('error')
    expect(request.error.value?.kind).toBe('unavailable')
    expect(request.data.value).toBe('first')
  })

  it('clears the error when a new request starts', async () => {
    let next: Promise<string> = Promise.reject(new ApiError('unavailable'))
    const request = useRequest(() => next)
    await request.run()
    next = Promise.resolve('ok')
    const run = request.run()
    expect(request.error.value).toBeUndefined()
    await run
  })

  it('aborts the running request and ignores its late answer', async () => {
    const first = deferred<string>()
    const second = deferred<string>()
    const signals: AbortSignal[] = []
    const answers = [first, second]
    const request = useRequest((signal, index: number) => {
      signals.push(signal)
      return (answers[index] ?? first).promise
    })
    const runs = [request.run(0), request.run(1)]
    expect(signals[0]?.aborted).toBe(true)
    second.resolve('new')
    first.resolve('old')
    await Promise.all(runs)
    expect(request.data.value).toBe('new')
  })

  it('does not treat an abort as an error', async () => {
    const first = deferred<string>()
    const request = useRequest((_signal, index: number) =>
      index === 0 ? first.promise : Promise.resolve('new'),
    )
    const aborted = request.run(0)
    await request.run(1)
    first.reject(new DOMException('aborted', 'AbortError'))
    await aborted
    expect(request.status.value).toBe('success')
    expect(request.error.value).toBeUndefined()
  })

  it('aborts when its scope ends', () => {
    let signal: AbortSignal | undefined
    const scope = effectScope()
    scope.run(() => {
      void useRequest((s) => {
        signal = s
        return new Promise(() => undefined)
      }).run()
    })
    scope.stop()
    expect(signal?.aborted).toBe(true)
  })

  it('wraps unexpected errors', async () => {
    const request = useRequest(() => Promise.reject(new TypeError('bug')))
    await request.run()
    expect(request.error.value).toBeInstanceOf(ApiError)
  })
})
