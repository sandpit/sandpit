## Two chemicals

This is the Gray–Scott model. Chemical A feeds chemical B, and B is removed at a kill rate. Each entry in `PATTERNS` holds a `feed` and `kill` pair, and small changes give very different shapes. When you pick a `pattern`, `change` writes its `steps` and `brush` into the settings. That updates the panel and the URL.

## The dish

`restart` makes two float textures of size `sandpit.width / settings.detail`. Red is A and green is B. It fills the dish with A, then a seeded `sandpit.random` drops in spots of B. The textures need `EXT_color_buffer_float`, because 16-bit floats lose the small changes that Mitosis needs.

## Ping-pong steps

The `simulate` shader reads one texture and writes the other, then the loop swaps them. It runs `steps` times per frame. More steps make the pattern grow faster. Each step blurs both chemicals with a `laplacian`, then adds the reaction `a * b * b`.

## Painting and light

A pressed pointer sets B to 0.9 along a line from the `previous` position, so fast strokes have no gaps. The brush applies only on the first step. The `render` shader colors B with `tint`, and uses the slope of B as a surface normal to add light and shine.
