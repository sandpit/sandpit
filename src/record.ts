export type RecordFormat = 'mp4' | 'gif'

/** Turns frames from one canvas into a file. */
export interface FrameEncoder {
  readonly format: RecordFormat
  /** Encodes the canvas as it looks now. */
  add: () => Promise<void>
  finish: () => Promise<Blob>
  /** Stops encoding and frees the encoder, when a recording ends early. */
  cancel: () => Promise<void>
}

/**
 * Makes an encoder for frames drawn on `canvas`. Each encoder library loads only here,
 * so sketches that never record do not download it. An MP4 needs WebCodecs with H.264,
 * so without it the encoder makes a GIF.
 */
export async function createEncoder (
  format: RecordFormat,
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  fps: number,
): Promise<FrameEncoder> {
  if (format === 'mp4') {
    try {
      const encoder = await createMp4Encoder(canvas, fps)
      if (encoder) return encoder
      console.warn('Sandpit: this browser cannot encode H.264 video, so record() makes a GIF.')
    } catch (error) {
      // The <script> build loads the MP4 encoder from a CDN, which can fail offline
      console.warn('Sandpit: could not load the MP4 encoder, so record() makes a GIF.', error)
    }
  }

  const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
  const gif = GIFEncoder()
  return {
    format: 'gif',
    add: async () => {
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
      const palette = quantize(data, 256)
      gif.writeFrame(applyPalette(data, palette), canvas.width, canvas.height, { palette, delay: 1000 / fps })
    },
    finish: async () => {
      gif.finish()
      return new Blob([gif.bytes()], { type: 'image/gif' })
    },
    cancel: async () => {},
  }
}

/** Returns `undefined` when the browser cannot encode H.264 video at this size. */
async function createMp4Encoder (canvas: HTMLCanvasElement, fps: number): Promise<FrameEncoder | undefined> {
  const { BufferTarget, CanvasSource, canEncodeVideo, Mp4OutputFormat, Output, QUALITY_HIGH } = await import('mediabunny')
  const { width, height } = canvas
  if (!await canEncodeVideo('avc', { width, height, quality: QUALITY_HIGH })) return undefined
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const source = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_HIGH })
  output.addVideoTrack(source, { frameRate: fps })
  await output.start()
  let count = 0
  return {
    format: 'mp4',
    add: () => source.add(count++ / fps, 1 / fps),
    finish: async () => {
      await output.finalize()
      if (!target.buffer) throw new Error('Sandpit: the MP4 encoder made no data.')
      return new Blob([target.buffer], { type: 'video/mp4' })
    },
    cancel: () => output.cancel(),
  }
}
