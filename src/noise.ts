import type { Random } from './math'

/** Returns smooth noise in [-1, 1]. Leave out `z` for 2D noise. */
export type Noise = (x: number, y: number, z?: number) => number

// The 12 edge midpoints of a cube, the gradient directions of 3D simplex noise
const GRADIENTS = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
] as const

const F3 = 1 / 3
const G3 = 1 / 6

/**
 * Makes a 3D simplex noise function. Pass a seeded random function, such as
 * `sandpit.random('seed')`, to get the same noise each time.
 */
export function createNoise (random: Random = Math.random): Noise {
  // Shuffle 0 to 255, then repeat it, so lookups never need to wrap
  const order = Array.from({ length: 256 }, (_, index) => index)
  for (let index = 255; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const swap = order[index] ?? 0
    order[index] = order[other] ?? 0
    order[other] = swap
  }
  const permutation = Uint8Array.from({ length: 512 }, (_, index) => order[index & 255] ?? 0)

  // The contribution of one simplex corner at offset (x, y, z) from the sample point.
  // The radius is 0.5: the common 0.6 reaches past the four corners summed, which leaves seams.
  function corner (hash: number, x: number, y: number, z: number): number {
    const falloff = 0.5 - x * x - y * y - z * z
    if (falloff < 0) return 0
    const direction = GRADIENTS[hash % 12] ?? GRADIENTS[0]
    return falloff ** 4 * (direction[0] * x + direction[1] * y + direction[2] * z)
  }

  return (x, y, z = 0) => {
    // Find the simplex cell that holds the point
    const skew = (x + y + z) * F3
    const i = Math.floor(x + skew)
    const j = Math.floor(y + skew)
    const k = Math.floor(z + skew)
    const unskew = (i + j + k) * G3
    const x0 = x - i + unskew
    const y0 = y - j + unskew
    const z0 = z - k + unskew

    // Find which of the six tetrahedra in the cell holds the point
    let i1, j1, k1, i2, j2, k2
    if (x0 >= y0) {
      if (y0 >= z0) [i1, j1, k1, i2, j2, k2] = [1, 0, 0, 1, 1, 0]
      else if (x0 >= z0) [i1, j1, k1, i2, j2, k2] = [1, 0, 0, 1, 0, 1]
      else [i1, j1, k1, i2, j2, k2] = [0, 0, 1, 1, 0, 1]
    } else {
      if (y0 < z0) [i1, j1, k1, i2, j2, k2] = [0, 0, 1, 0, 1, 1]
      else if (x0 < z0) [i1, j1, k1, i2, j2, k2] = [0, 1, 0, 0, 1, 1]
      else [i1, j1, k1, i2, j2, k2] = [0, 1, 0, 1, 1, 0]
    }

    const ii = i & 255
    const jj = j & 255
    const kk = k & 255
    const at = (a: number, b: number, c: number): number =>
      permutation[ii + a + (permutation[jj + b + (permutation[kk + c] ?? 0)] ?? 0)] ?? 0

    const total =
      corner(at(0, 0, 0), x0, y0, z0) +
      corner(at(i1, j1, k1), x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3) +
      corner(at(i2, j2, k2), x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3) +
      corner(at(1, 1, 1), x0 - 1 + 3 * G3, y0 - 1 + 3 * G3, z0 - 1 + 3 * G3)

    // Scale the sum to [-1, 1]. The peak of the sum, measured, is about 0.013.
    return 76 * total
  }
}
