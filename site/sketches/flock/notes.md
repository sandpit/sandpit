## Three rules

Each bird follows three rules from Craig Reynolds' boids. It steers away from close neighbors (`separation`). It turns to match the heading of nearby birds (`alignment`). It moves toward their center (`cohesion`). A bird sees only the birds within `sight`.

## Steering with vectors

Positions and velocities are `Vector`s. The `toward` function returns the change in velocity that turns a bird toward a direction, limited by `MAX_FORCE`. Each rule gives one change. The loop multiplies each one by its setting and adds them to `steer`.

## Decide, then move

The loop first computes `steer` for every bird. Then it moves all the birds. If birds moved one at a time, the first birds would move before the others could see them, and the order of the list would change the flock.

## The hawk

The pointer is a hawk. Birds within 90 pixels steer away from it, and within 200 pixels while you press. The see-through fill each frame leaves short trails.
