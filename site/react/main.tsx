import { StrictMode, useEffect, useRef, useState, type RefObject } from 'react'
import { createRoot } from 'react-dom/client'
import Sandpit, { type ContextType, type SandpitOptions } from 'sandpit'

/**
 * Runs a sketch in a component. `sketch` runs once each time the component mounts,
 * and Sandpit stops when it unmounts. To pass changing React values into the sketch,
 * read them from refs.
 */
function useSandpit<T extends ContextType> (
  type: T,
  sketch: (sandpit: Sandpit<T>) => void,
  options?: SandpitOptions,
): RefObject<HTMLDivElement | null> {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!container.current) return
    const sandpit = new Sandpit(container.current, type, options)
    sketch(sandpit)
    sandpit.start()
    return () => sandpit.stop()
  // Only `type` restarts the sketch. Props reach it through refs instead.
  }, [type])
  return container
}

interface Ripple { x: number, y: number, radius: number, color: string }

function Ripples ({ color, onRipple }: { color: string, onRipple: () => void }): React.JSX.Element {
  const latest = useRef({ color, onRipple })
  useEffect(() => {
    latest.current = { color, onRipple }
  })

  const container = useSandpit('2d', (sandpit) => {
    // React apps usually own the URL, so leave it alone
    const settings = sandpit.settings({
      speed: { value: 2, min: 0.5, max: 8, step: 0.5 },
      rings: { value: 3, min: 1, max: 8, step: 1 },
    }, { clear: false, reset: false })

    const ripples: Ripple[] = []
    sandpit.touch = () => {
      const { x, y } = sandpit.input
      if (x === undefined || y === undefined) return
      ripples.push({ x, y, radius: 0, color: latest.current.color })
      latest.current.onRipple()
    }

    sandpit.loop = ({ delta }) => {
      const { context, width, height } = sandpit
      sandpit.fill('#111')
      const maxRadius = Math.hypot(width, height)
      for (const ripple of ripples) {
        ripple.radius += settings.speed * (delta / (1000 / 60))
        context.strokeStyle = ripple.color
        for (let ring = 0; ring < settings.rings; ring++) {
          const radius = ripple.radius - ring * 16
          if (radius <= 0) continue
          context.globalAlpha = Math.max(0, 1 - radius / maxRadius)
          context.beginPath()
          context.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2)
          context.stroke()
        }
      }
      context.globalAlpha = 1
      while (ripples[0] && ripples[0].radius > maxRadius) ripples.shift()
    }
  }, { queryable: false })

  return <div ref={container} style={{ position: 'fixed', inset: 0 }} />
}

const colors = ['#7cf0ff', '#ff6ad5', '#ffd166']

function App (): React.JSX.Element {
  const [color, setColor] = useState(colors[0] ?? '#fff')
  const [mounted, setMounted] = useState(true)
  const [count, setCount] = useState(0)

  return (
    <>
      {mounted && <Ripples color={color} onRipple={() => setCount((value) => value + 1)} />}
      <div style={{ position: 'fixed', top: 12, left: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        {colors.map((value) => (
          <button
            key={value}
            aria-label={`Use ${value}`}
            aria-pressed={value === color}
            onClick={() => setColor(value)}
            style={{ width: 28, height: 28, borderRadius: '50%', background: value, border: value === color ? '3px solid #fff' : 0 }}
          />
        ))}
        <button onClick={() => setMounted((value) => !value)}>{mounted ? 'Unmount' : 'Mount'}</button>
        <span>{count} ripples. Tap the canvas.</span>
      </div>
    </>
  )
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>)
