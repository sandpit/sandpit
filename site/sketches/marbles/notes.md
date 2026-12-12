## Marbles and gravity

The `restart` function places `count` marbles with `sandpit.random(settings.seed)`. Each marble gets a radius near `size` and one of four palette tints. The `gravity` function picks a direction on the screen. It uses the device tilt first, then the pointer position, then a slow drift.

## Tilt on a phone

On a touch screen, the sketch shows a "Use tilt" button. The button calls `sandpit.enableOrientation()`, because iOS only allows the request from a tap. After that, `input.orientation` gives `gamma` and `beta`, which become gravity.

## Bounces

The loop adds gravity to each velocity, scaled by `step` from `delta`. Marbles bounce off the walls and lose speed by `bounce`. The `collide` function pushes overlapping marbles apart, and the heavier marble moves less. It runs 4 passes, because pushing one marble out can push it into the next.

## The glass shader

The shader draws the floor in `floorColor`, with drifting light and a fine grid. For a pixel inside a marble, it reads the floor at a bent position, so the grid looks magnified. Red, green, and blue bend by different amounts, which splits the colors near the rim. Set `refraction` to 0. The floor then shows through with no bend.
