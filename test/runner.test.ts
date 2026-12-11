import { describe, expect, test } from 'bun:test'
import { messageFrom } from '../site/src/scripts/runner'

// messageFrom is the only check on messages between the editor and the runner iframe
describe('messageFrom', () => {
  test('reads each message type', () => {
    expect(messageFrom({ type: 'ready' })).toEqual({ type: 'ready' })
    expect(messageFrom({ type: 'ran' })).toEqual({ type: 'ran' })
    expect(messageFrom({ type: 'run', code: 'x()' })).toEqual({ type: 'run', code: 'x()' })
    expect(messageFrom({ type: 'failed', message: 'boom' })).toEqual({ type: 'failed', message: 'boom' })
    expect(messageFrom({ type: 'error', message: 'boom' })).toEqual({ type: 'error', message: 'boom' })
  })

  test('drops only the extra fields', () => {
    expect(messageFrom({ type: 'run', code: 'x()', extra: true })).toEqual({ type: 'run', code: 'x()' })
  })

  test('rejects anything else', () => {
    for (const data of [
      undefined, null, 'run', 42, [], {},
      { type: 'unknown' },
      { type: 'run' },
      { type: 'run', code: 42 },
      { type: 'failed' },
      { type: 'error', message: { text: 'boom' } },
    ]) expect(messageFrom(data)).toBeUndefined()
  })
})
