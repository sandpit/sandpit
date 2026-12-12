## Two patterns

A moiré pattern appears when two fine patterns overlap. Where their lines almost line up, large shapes appear that neither pattern has.

`pattern` draws rings, lines, or spokes around a point. The loop draws it twice: once in the middle, and once at a center that follows the pointer.

## Difference

The second copy draws with `globalCompositeOperation = 'difference'`. White on black gives white, and white on white gives black. So where lines cross, they cancel, and the ghost shapes get sharp edges.

## Motion

With no pointer, the second center drifts on its own with `Math.sin` and `Math.cos` of the time. The second pattern also turns a little. Small changes make large moves in the ghost shapes.

## Try this

Set `spacing` to 3, then move slowly. Fine patterns make larger ghost shapes.
