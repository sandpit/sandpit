/** A function that returns a number in [0, 1), like `Math.random` or `sandpit.random(seed)`. */
export type Random = () => number

export const TWO_PI: number = Math.PI * 2
export const HALF_PI: number = Math.PI / 2
export const QUARTER_PI: number = Math.PI / 4

/** Returns a random number in [min, max). */
export function randomBetween (min: number, max: number, random: Random = Math.random): number {
  return min + random() * (max - min)
}

/**
 * Returns a random item from an array, or a random `{ key: value }` pair from an object.
 */
export function randomFrom<T> (items: readonly T[], random?: Random): T | undefined
export function randomFrom<T extends object> (items: T, random?: Random): Partial<T>
export function randomFrom (items: object, random: Random = Math.random): unknown {
  if (Array.isArray(items)) return items[Math.floor(random() * items.length)]
  const entries = Object.entries(items)
  const entry = entries[Math.floor(random() * entries.length)]
  return entry ? { [entry[0]]: entry[1] } : {}
}

/** Linear interpolation from `start` to `end` by `amount` (0 to 1). */
export function lerp (start: number, end: number, amount: number): number {
  return start + (end - start) * amount
}

export function clamp (value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Maps `value` from the range [inMin, inMax] to the range [outMin, outMax]. */
export function map (value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin)
}

export { createNoise, type Noise } from './noise'
