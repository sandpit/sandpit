/** Messages between the editor page and the iframe that runs the code. */
export type RunnerMessage =
  | { type: 'ready' }
  | { type: 'run', code: string }
  /** The code ran to the end without an error. */
  | { type: 'ran' }
  /** The code threw before it finished, so the sketch did not start. */
  | { type: 'failed', message: string }
  /** The sketch threw later, for example in `loop`. */
  | { type: 'error', message: string }

/** Reads a message from postMessage, which can carry anything. */
export function messageFrom (data: unknown): RunnerMessage | undefined {
  if (typeof data !== 'object' || data === null || !('type' in data)) return undefined
  const { type } = data
  const text = (key: string): string | undefined => {
    const value: unknown = key in data ? Reflect.get(data, key) : undefined
    return typeof value === 'string' ? value : undefined
  }
  if (type === 'ready' || type === 'ran') return { type }
  const code = text('code')
  if (type === 'run' && code !== undefined) return { type, code }
  const message = text('message')
  if ((type === 'failed' || type === 'error') && message !== undefined) return { type, message }
  return undefined
}
