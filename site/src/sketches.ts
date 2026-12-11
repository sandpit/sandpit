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
]
