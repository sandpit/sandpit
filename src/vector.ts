/**
 * A 2D vector. Methods change the vector in place and return it, so calls chain:
 * `position.add(velocity).limit(10)`. Use `clone()` to keep the original.
 */
export class Vector {
  x: number
  y: number

  constructor (x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  /** Makes a vector from an angle in radians, with an optional length. */
  static fromAngle (angle: number, length = 1): Vector {
    return new Vector(Math.cos(angle) * length, Math.sin(angle) * length)
  }

  set (x: number, y: number): this {
    this.x = x
    this.y = y
    return this
  }

  clone (): Vector {
    return new Vector(this.x, this.y)
  }

  add (other: Vector | number): this {
    const [x, y] = components(other)
    return this.set(this.x + x, this.y + y)
  }

  subtract (other: Vector | number): this {
    const [x, y] = components(other)
    return this.set(this.x - x, this.y - y)
  }

  multiply (other: Vector | number): this {
    const [x, y] = components(other)
    return this.set(this.x * x, this.y * y)
  }

  divide (other: Vector | number): this {
    const [x, y] = components(other)
    return this.set(this.x / x, this.y / y)
  }

  length (): number {
    return Math.hypot(this.x, this.y)
  }

  /** Scales the vector to `length`, and keeps its direction. A zero vector stays zero. */
  setLength (length: number): this {
    const current = this.length()
    return current === 0 ? this : this.multiply(length / current)
  }

  addLength (amount: number): this {
    return this.setLength(this.length() + amount)
  }

  normalize (): this {
    return this.setLength(1)
  }

  /** Shortens the vector to `max` if it is longer. */
  limit (max: number): this {
    return this.length() > max ? this.setLength(max) : this
  }

  /** The angle in radians, from the positive x axis. */
  angle (): number {
    return Math.atan2(this.y, this.x)
  }

  rotate (radians: number): this {
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    return this.set(this.x * cos - this.y * sin, this.x * sin + this.y * cos)
  }

  distance (other: Vector): number {
    return Math.hypot(this.x - other.x, this.y - other.y)
  }

  dot (other: Vector): number {
    return this.x * other.x + this.y * other.y
  }

  /** Moves toward `other` by `amount` (0 to 1). */
  lerp (other: Vector, amount: number): this {
    return this.set(this.x + (other.x - this.x) * amount, this.y + (other.y - this.y) * amount)
  }

  equals (other: Vector): boolean {
    return this.x === other.x && this.y === other.y
  }

  toArray (): [number, number] {
    return [this.x, this.y]
  }
}

function components (value: Vector | number): [number, number] {
  return typeof value === 'number' ? [value, value] : [value.x, value.y]
}
