## Particles on a field

Each particle has a position and a `life` in three typed arrays. `place` puts a particle at a random point with 2 to 8 seconds of life. `restart` makes a seeded `sandpit.random` from `settings.seed`, and gives it to `createNoise`. The same seed gives the same field. Sandpit calls `restart` from `setup`, `reset`, and `resize`, and `change` calls it when `count` or `seed` changes.

## Following the noise

Each frame, the loop reads the noise at the particle's position and at `time`. It turns the value into an `angle`, and moves the particle one `step` in that direction. The step is scaled by `delta`, and capped at 50ms, so a slow frame does not make a jump. A pressed pointer pushes particles that are closer than 160px. A particle that dies or leaves the canvas goes back to `place`.

## Trails and glow

The loop does not clear the canvas. It paints a dark rectangle with `fade` opacity, so old lines become trails. The noise value puts each line in one of `GROUPS` paths, so particles that flow together share a color. The `'lighter'` blend makes crowded places glow.

## Try this

Set `fade` to 0 to keep every trail. Change `scale` to resize the swirls. All settings go into the URL, so you can share a result as a link.
