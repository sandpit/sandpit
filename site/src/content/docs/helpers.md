---
title: Helpers
order: 6
---

```js
import { Vector, createNoise, randomBetween, randomFrom, lerp, clamp, map, TWO_PI, HALF_PI, QUARTER_PI } from 'sandpit'
```

`Vector` is a 2D vector. Its methods change it in place and chain, so use `clone()` to keep the original:

```js
const velocity = Vector.fromAngle(Math.PI / 4, 2)
position.add(velocity).limit(10)
const distance = position.distance(target)
```

It has `set`, `clone`, `add`, `subtract`, `multiply`, `divide` (with a vector or a number), `length`, `setLength`, `addLength`, `normalize`, `limit`, `angle`, `rotate`, `distance`, `dot`, `lerp`, `equals`, and `toArray`.

The random helpers take an optional random function, so they work with seeds:

```js
const random = sandpit.random('my-seed')
randomBetween(0, sandpit.width, random)
randomFrom(['red', 'green', 'blue'], random)
```

`createNoise` makes smooth simplex noise, which gives values from -1 to 1 that change gradually. Leave out `z` for 2D noise, or use it as time to animate:

```js
const noise = createNoise(sandpit.random('my-seed'))
const angle = noise(x * 0.005, y * 0.005, elapsed / 4000) * Math.PI
```

The math helpers are also grouped as `Mathematics`, and the browser build has `Sandpit.Vector` and `Sandpit.Mathematics`.
