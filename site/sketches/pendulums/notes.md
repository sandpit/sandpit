## A pendulum wave

Each pendulum swings a different number of times in one `cycle`. The first swings `swings` times, and each next one swings once more. They drift apart into waves, then line up again at the end of each cycle.

## Seen from above

The pendulums go down the screen, one per row. Each one moves left and right by `Math.sin(TWO_PI * swings * time / cycle)`. There are no strings or physics, because the positions come only from the time.

## A perfect loop

Every pendulum swings a whole number of times per cycle. So the picture at the end of a cycle is the same as at the start.

A tap calls `sandpit.record` with `frames: settings.cycle * 30` at 30 frames per second. That is exactly one cycle, so the video loops with no seam. While it records, Sandpit runs the loop on a fixed clock, so the file has every frame.

## Try this

Set `count` to 60 and `swings` to 2. More pendulums make finer waves.
