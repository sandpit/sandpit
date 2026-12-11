import { describe, expect, test } from 'bun:test'
import seedrandom from 'seedrandom'
import { clamp, createNoise, lerp, map, randomBetween, randomFrom, Vector } from '../src'

describe('Vector', () => {
  test('chains changes in place', () => {
    const position = new Vector(1, 1)
    const result = position.add(new Vector(2, 3)).multiply(2)
    expect(result).toBe(position)
    expect(position.toArray()).toEqual([6, 8])
    expect(position.length()).toBe(10)
  })

  test('setLength keeps direction, and leaves a zero vector alone', () => {
    expect(new Vector(3, 4).setLength(10).toArray()).toEqual([6, 8])
    expect(new Vector(0, 0).setLength(10).toArray()).toEqual([0, 0])
  })

  test('limit only shortens', () => {
    expect(new Vector(30, 40).limit(5).toArray()).toEqual([3, 4])
    expect(new Vector(3, 4).limit(50).toArray()).toEqual([3, 4])
  })

  test('fromAngle and rotate agree', () => {
    const a = Vector.fromAngle(Math.PI / 2, 2)
    const b = new Vector(2, 0).rotate(Math.PI / 2)
    expect(a.x).toBeCloseTo(b.x)
    expect(a.y).toBeCloseTo(b.y)
  })
})

describe('math', () => {
  test('randomBetween uses the random function you pass', () => {
    expect(randomBetween(10, 20, () => 0.5)).toBe(15)
  })

  test('randomFrom picks from arrays and objects', () => {
    expect(randomFrom(['a', 'b', 'c'], () => 0.5)).toBe('b')
    expect(randomFrom({ puppies: 'so good', kitties: 'also great' }, () => 0.9)).toEqual({ kitties: 'also great' })
    expect(randomFrom([])).toBeUndefined()
  })

  test('lerp, clamp, and map', () => {
    expect(lerp(0, 10, 0.25)).toBe(2.5)
    expect(clamp(12, 0, 10)).toBe(10)
    expect(map(5, 0, 10, 100, 200)).toBe(150)
  })
})

describe('createNoise', () => {
  const sample = (noise: (x: number, y: number, z?: number) => number): number[] =>
    Array.from({ length: 2000 }, (_, index) => noise(index * 0.37, index * 0.11, index * 0.05))

  test('the same seed gives the same noise, and another seed does not', () => {
    const first = sample(createNoise(seedrandom('a')))
    expect(sample(createNoise(seedrandom('a')))).toEqual(first)
    expect(sample(createNoise(seedrandom('b')))).not.toEqual(first)
  })

  test('stays in [-1, 1] and uses most of the range', () => {
    const values = sample(createNoise(seedrandom('range')))
    expect(Math.min(...values)).toBeGreaterThanOrEqual(-1)
    expect(Math.max(...values)).toBeLessThanOrEqual(1)
    expect(Math.max(...values)).toBeGreaterThan(0.6)
    expect(Math.min(...values)).toBeLessThan(-0.6)
  })

  test('is smooth: nearby points give nearby values', () => {
    const noise = createNoise(seedrandom('smooth'))
    for (let index = 0; index < 500; index++) {
      const x = index * 0.731
      const y = index * 0.413
      expect(Math.abs(noise(x, y) - noise(x + 0.001, y))).toBeLessThan(0.02)
    }
  })
})
