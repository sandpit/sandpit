## Seeded particles

The `spawn` function makes `count` particles. Each has a `position` and a `velocity`, both `Vector` objects. It uses `sandpit.random(settings.seed)` for every random value, so the same seed always gives the same start. The seed is in the URL, so a shared link shows the same particles.

## Motion

The loop moves each particle by its velocity times `step`. The `step` value scales by `delta`, so the speed is the same at 60Hz and 120Hz. A particle that leaves one edge comes back at the opposite edge, because the loop wraps the position with `%`.

## Trails and glow

With `trails` on, the loop paints a dark rectangle at 0.2 alpha in place of a full clear. Old frames fade slowly, and each particle leaves a tail. The `lighter` composite mode adds colors where particles overlap, so dense areas glow.

## Try this

Press and hold. Each particle turns toward the pointer by a small amount each frame, and `limit(4)` caps its speed. Increase `count` and turn `trails` off to see the swarm without tails.
