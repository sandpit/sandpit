export interface SketchInfo {
  /** The folder name under `site/sketches/`. */
  slug: string
  title: string
  description: string
  /** What people can do with the pointer, or with the device. */
  hint: string
}

/** Every sketch, in gallery order. The Vite config checks this against the folders. */
export const sketches: readonly SketchInfo[] = [
  {
    slug: 'flow',
    title: 'Flow field',
    description: 'Thousands of particles follow a field of simplex noise and leave long trails.',
    hint: 'Press to scatter the particles.',
  },
  {
    slug: 'warp',
    title: 'Domain warp',
    description: 'Noise that warps noise that warps noise, in a WebGL2 fragment shader.',
    hint: 'Move to pull the warp.',
  },
  {
    slug: 'reaction',
    title: 'Reaction–diffusion',
    description: 'Two chemicals react and spread. A Gray–Scott model on the GPU.',
    hint: 'Draw to add the second chemical.',
  },
  {
    slug: 'contours',
    title: 'Contours',
    description: 'Lines of equal height over moving noise, found with marching squares.',
    hint: 'Press to raise a hill.',
  },
  {
    slug: 'packing',
    title: 'Circle packing',
    description: 'Circles grow until they touch. Each seed gives a new picture.',
    hint: 'Tap for a new seed.',
  },
  {
    slug: 'voronoi',
    title: 'Voronoi',
    description: 'Drifting seeds split the plane into cells, each one the area closest to its seed.',
    hint: 'Drag a cell to move it. Tap for a new seed.',
  },
  {
    slug: 'dots',
    title: 'Dots',
    description: 'A grid of springs. Push the dots and they bounce back.',
    hint: 'Move through the dots.',
  },
  {
    slug: 'particles',
    title: 'Particles',
    description: 'Seeded particles with vectors and settings that live in the URL.',
    hint: 'Press to attract.',
  },
  {
    slug: 'paint',
    title: 'Paint',
    description: 'Multitouch drawing with pressure and mirror symmetry.',
    hint: 'Draw with fingers, a pen, or a mouse.',
  },
  {
    slug: 'marbles',
    title: 'Marbles',
    description: 'Marbles roll with gravity and bump into each other.',
    hint: 'Tilt your phone, or move the pointer to tip the table.',
  },
  {
    slug: 'truchet',
    title: 'Truchet tiles',
    description: 'One tile, turned at random, makes endless paths. The seed sets every turn.',
    hint: 'Move to turn tiles. Tap for a new seed.',
  },
  {
    slug: 'harmonograph',
    title: 'Harmonograph',
    description: 'Four decaying pendulums draw one slow line, like the Victorian drawing machine.',
    hint: 'Tap for the next figure.',
  },
  {
    slug: 'flock',
    title: 'Flock',
    description: 'Boids that keep apart, match heading, and stay together, built with vectors.',
    hint: 'Move to scare the flock. Press to scare it more.',
  },
  {
    slug: 'life',
    title: 'Life',
    description: "Conway's Game of Life on a wrapping grid, with a fading trail of old cells.",
    hint: 'Draw to bring cells to life.',
  },
  {
    slug: 'tree',
    title: 'Tree',
    description: 'A recursive tree that sways in noise. The seed sets its shape.',
    hint: 'Move left or right to push the wind.',
  },
  {
    slug: 'moire',
    title: 'Moiré',
    description: 'Two copies of one pattern overlap, and large ghost shapes appear.',
    hint: 'Move to slide the second pattern.',
  },
  {
    slug: 'metaballs',
    title: 'Metaballs',
    description: 'Blobs that melt together, in a WebGL1 fragment shader with no helpers.',
    hint: 'Move to add a blob.',
  },
  {
    slug: 'pendulums',
    title: 'Pendulum wave',
    description: 'Pendulums of different lengths drift apart and line up again. One cycle loops perfectly.',
    hint: 'Tap to record one full cycle as an MP4.',
  },
]
