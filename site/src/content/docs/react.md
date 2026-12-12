---
title: React
order: 9
---

A sandpit owns its canvas and loop, so create it in an effect and stop it in the cleanup:

```tsx
function Sketch() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!container.current) return
    const sandpit = new Sandpit(container.current, '2d', { queryable: false })
    sandpit.loop = () => { /* draw */ }
    sandpit.start()
    return () => sandpit.stop()
  }, [])
  return <div ref={container} style={{ position: 'fixed', inset: 0 }} />
}
```

`stop()` removes everything, so this works with StrictMode, which mounts components twice in development. Pass changing props into the sketch through refs. Most React apps own the URL, so `queryable: false` is a good default. See [the React example](https://github.com/sandpit/sandpit/blob/main/site/react/main.tsx) for a reusable `useSandpit` hook.
