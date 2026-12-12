## A canvas and a loop

`new Sandpit('#app', '2d')` adds a canvas that fills the page. Sandpit sizes it for your screen, so you always draw in CSS pixels.

`loop` runs once each frame. Here it fills the background and draws one circle in the middle with the canvas API. `start()` starts the loop.

Change `40` to `120`. The sketch runs again as you type.

## Time

`loop` gets `elapsed`, the milliseconds since the first frame. Divide it by 1000 to get seconds.

`Math.cos` and `Math.sin` of the same angle give a point on a circle. As the time goes up, the point goes around the middle once every 6.3 seconds.

## Settings

`sandpit.settings()` makes a panel with a control for each value, and returns the values. Read them in `loop`, and the sketch follows the controls.

Open the panel and move `speed`. Then look at the address bar: every value is in the URL, so a link shows the sketch exactly as you see it.

## The pointer

`sandpit.input` has the pointer position, relative to the canvas. Mouse, touch, and pen all work the same way.

The center moves part of the way to the pointer each frame. `delta` is the time since the last frame, so the movement is the same on 60Hz and 120Hz screens. With no pointer, the center goes back to the middle.

## Many circles

A `for` loop draws `count` circles. Each one gets an equal share of the ring: `index / count` of a full turn, `TWO_PI`.

Move `count` up to 200, and `size` down to 2.

## Seeds

`sandpit.random(settings.seed)` makes a random function. The same seed always gives the same numbers, so the same sketch.

Each circle gets one random `offset`, and its size comes from it. A tap writes a new seed. That calls `change`, which makes new offsets. The seed is in the URL too.

## Noise

`createNoise` makes simplex noise: random values that change smoothly. Each circle reads the noise at its own place, `offset * 10`, and at the current time. The result moves the circle in or out of the ring.

Set `wobble` to 1, and `speed` to 0.3.

## Trails

Sandpit does not clear the canvas between frames. Instead of a solid fill, `trails` covers the canvas with a see-through rectangle. Old frames fade slowly, and leave trails.

Turn `trails` off and on to compare.

## Color and light

Each circle gets a hue from `oklch()`, a CSS color that keeps the same brightness across hues. The offset moves the hue a little for each circle.

`'lighter'` blending adds colors together, so overlaps glow. Set it back to `'source-over'` after drawing, or the trails fill glows too.

## Save it

The panel has a `save png` button, which downloads the next frame. `{ record: true }`, the second argument to `settings()`, adds a `record` button. It downloads an MP4 of the loop, with every frame.

`share` puts your code in a link. You can also use `sandpit.save()` and `sandpit.record()` from your own code. Read the [docs](/docs/) for more, or open any [sketch](/) in the editor.
