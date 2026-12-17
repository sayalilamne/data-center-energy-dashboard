import { useEffect, useRef } from 'react'
import { H, W } from '../lib/flow'

const GAP = 30 // distance between dots
const SPEED = 24 // units per second
const STEP = 5

// Small light dots that travel along each line to show direction. One canvas, paused off screen.
export default function Sparks({ edges, scale, dim, on }) {
  const ref = useRef(null)
  const lines = useRef([])
  const cache = useRef(new Map())

  useEffect(() => {
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    lines.current = edges.filter(({ e, f }) => f?.w > 0 && !dim(e)).map(({ f }) => {
      let s = cache.current.get(f.d)
      if (!s) {
        probe.setAttribute('d', f.d)
        const len = probe.getTotalLength(), n = Math.max(1, Math.ceil(len / STEP)), pts = new Float32Array((n + 1) * 2)
        for (let i = 0; i <= n; i++) { const p = probe.getPointAtLength((len * i) / n); pts[i * 2] = p.x; pts[i * 2 + 1] = p.y }
        s = { len, n, pts }
        if (cache.current.size > 600) cache.current.clear()
        cache.current.set(f.d, s)
      }
      return { ...s, r: Math.max(0.8, Math.min(1.7, f.w * 0.11)) }
    })
  })

  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), k = scale * Math.min(2, devicePixelRatio || 1)
    c.width = W * k; c.height = H * k
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let id, visible = true
    const tick = (now) => {
      g.setTransform(k, 0, 0, k, 0, 0)
      g.clearRect(0, 0, W, H)
      g.fillStyle = 'rgba(255,255,255,.72)'
      g.beginPath()
      const shift = ((now / 1000) * SPEED) % GAP
      for (const l of lines.current) {
        for (let s = shift; s < l.len - 4; s += GAP) {
          const q = (s / l.len) * l.n, i = Math.floor(q), t = q - i, j = i * 2, p = l.pts
          const x = p[j] + (p[j + 2] - p[j]) * t, y = p[j + 1] + (p[j + 3] - p[j + 1]) * t
          g.moveTo(x + l.r, y); g.arc(x, y, l.r, 0, 6.2832)
        }
      }
      g.fill()
      if (visible) id = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id)
      visible = e.isIntersecting
      if (visible) id = requestAnimationFrame(tick)
    })
    io.observe(c)
    return () => { io.disconnect(); cancelAnimationFrame(id) }
  }, [on, scale])

  return <canvas ref={ref} aria-hidden="true" style={{ width: W, height: H }} />
}
