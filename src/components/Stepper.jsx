import { useEffect, useRef, useState } from 'react'

// id, label lines, short label (compact bar and phones), position along the line
export const STEPS = [
  ['instructions', ['Instructions', '(How to use it)'], 'Instructions', 0.0775],
  ['scope', ['Scope and', 'assumptions'], 'Scope', 0.256],
  ['dashboard', ['Dashboard (Inputs, Executive Summary,', 'Simulation results, & Flowchart)'], 'Dashboard', 0.475],
  ['method', ['How it is', 'calculated'], 'Method', 0.694],
  ['limits', ['Limitations and', 'sources'], 'Limitations', 0.872],
]

const DOT = 9.5, ARC = 16, Y = 22, EASE = 4

const linePath = (x, h, w) => {
  const r = ARC
  return `M0,${Y}L${Math.max(0, x - r - EASE)},${Y}Q${x - r},${Y} ${x - r},${Y - EASE * (h / r)}A${r},${h} 0 0 1 ${x + r},${Y - EASE * (h / r)}Q${x + r},${Y} ${Math.min(w, x + r + EASE)},${Y}L${w},${Y}`
}

export default function Stepper({ step, onSelect, compact }) {
  const box = useRef(null), line = useRef(null), now = useRef(null)
  const [w, setW] = useState(0)
  const [over, setOver] = useState(null)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const narrow = w < 760
  const at = (i) => w * (narrow ? (i + 0.5) / STEPS.length : STEPS[i][3])
  const target = over ?? Math.max(0, STEPS.findIndex(([id]) => id === step))

  // The curve rests over the first stop, then glides along the line to whichever stop is hovered or selected.
  useEffect(() => {
    if (!w) return
    const to = at(target), from = now.current?.w === w ? now.current.x : to
    const put = (x, h) => { now.current = { x, w }; line.current.setAttribute('d', linePath(x, h, w)) }
    if (Math.abs(to - from) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return put(to, ARC)
    const t0 = performance.now(), ms = Math.min(620, 340 + Math.abs(to - from) * 0.35)
    let id
    const tick = (n) => {
      const t = Math.min(1, (n - t0) / ms), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      put(from + (to - from) * e, ARC * (1 - 0.6 * Math.sin(Math.PI * e)))
      if (t < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [target, w, narrow])

  return (
    <nav className={'steps' + (compact ? ' compact' : '') + (narrow ? ' narrow' : '')} aria-label="Sections">
      <div className="wrap">
        <div className="steps-in" ref={box} onPointerLeave={() => setOver(null)}>
          {w > 0 && (
            <svg width={w} height={Y + DOT + 3} aria-hidden="true">
              <path ref={line} pathLength="1" />
              {STEPS.map(([id], i) => <circle key={id} cx={at(i)} cy={Y} r={DOT} className={id === step || over === i ? 'on' : ''} />)}
            </svg>
          )}
          {w > 0 && STEPS.map(([id, lines, short], i) => (
            <button key={id} style={{ left: at(i), fontSize: compact || narrow ? undefined : Math.min(15.5, w / 60) }} aria-current={id === step ? 'true' : undefined} aria-label={lines.join(' ')}
              onPointerEnter={(e) => e.pointerType !== 'touch' && setOver(i)} onFocus={(e) => e.target.matches(':focus-visible') && setOver(i)} onBlur={() => setOver(null)}
              onClick={() => { setOver(null); onSelect(id) }}>
              {compact || narrow ? <span>{short}</span> : lines.map((l) => <span key={l}>{l}</span>)}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}
