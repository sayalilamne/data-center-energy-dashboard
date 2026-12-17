import { useEffect, useMemo, useRef, useState } from 'react'
import Sparks from './Sparks'
import { EDGES, H, KINDS, LEVELS, NODES, NODE_H, W, edgeGeometry, nodeLabel } from '../lib/flow'

const READABLE = 0.74 // below this scale the labels get small, so offer an enlarged view

export default function FlowChart({ base, sim }) {
  const wrap = useRef(null)
  const [width, setWidth] = useState(W)
  const [zoom, setZoom] = useState(null)
  const [seen, setSeen] = useState(false)
  const [mode, setMode] = useState('both')
  const [kind, setKind] = useState(null)
  const [pick, setPick] = useState(null)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(wrap.current)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.08 })
    io.observe(wrap.current)
    return () => { ro.disconnect(); io.disconnect() }
  }, [])

  const fit = width / W
  const small = fit < READABLE
  const enlarged = small && (zoom ?? width < 700)
  const scale = enlarged ? READABLE : fit

  // What is on screen: with only one scenario chosen, show that one.
  const view = base && sim ? mode : sim ? 'sim' : base ? 'base' : 'none'
  const front = view === 'base' ? base : view === 'none' ? null : sim
  const ghost = view === 'both' ? base : null

  // After the first top-to-bottom reveal, later changes draw straight away.
  const started = seen && !!front
  useEffect(() => {
    if (!started) { setSettled(false); return }
    const id = setTimeout(() => setSettled(true), 4200)
    return () => clearTimeout(id)
  }, [started])

  const edges = useMemo(() => EDGES.map((e) => {
    const idle = edgeGeometry(e, null)
    return { e, idle, f: front && edgeGeometry(e, front), g: ghost && edgeGeometry(e, ghost) }
  }), [front, ghost])

  const touches = (e) => pick && (e.from === pick || e.to === pick || (pick.startsWith('chip') && e.from === 'chips'))
  const dim = (e) => (kind ? e.kind !== kind : pick ? !touches(e) : false)
  const lit = useMemo(() => {
    if (!kind && !pick) return null
    const s = new Set(pick ? [pick] : [])
    for (const { e, f, g } of edges) if ((!front || f.w > 0 || g?.w > 0) && (kind ? e.kind === kind : touches(e))) { s.add(e.from); s.add(e.to) }
    return s
  }, [kind, pick, edges])

  return (
    <div className={'flow' + (ghost ? ' cmp' : '') + (settled ? ' settled' : '') + (seen ? ' seen' : '') + (front ? ' live' : '')}>
      <div className="flow-keys" role="group" aria-label="Highlight one type of flow">
        {Object.entries(KINDS).map(([k, v]) => (
          <button key={k} aria-pressed={kind === k} onClick={() => { setPick(null); setKind(kind === k ? null : k) }}>
            <i style={{ background: v.color }} />{v.name}
          </button>
        ))}
      </div>

      {small && (
        <div className="flow-size">
          <button onClick={() => setZoom(!enlarged)}>{enlarged ? 'Fit to screen' : 'Enlarge'}</button>
          <span>{enlarged ? 'Scroll sideways to see cooling, water and heat.' : 'Select any box for details.'}</span>
        </div>
      )}

      <div className="flow-scroll" ref={wrap} tabIndex={0} role="region" aria-label="Flow chart, scrolls sideways on small screens">
        <div style={{ width: W * scale, height: H * scale }}>
          <div className="flow-stage" style={{ width: W, height: H, transform: `scale(${scale})` }} onClick={() => setPick(null)}>
            {LEVELS.map(([name, y0, y1]) => (
              <div className="level" key={name} style={{ top: y0, height: y1 - y0 }}><span>{name}</span></div>
            ))}
            <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
              {edges.map(({ e, idle }) => (
                <path key={e.id} d={idle.d} className={'frame' + (e.standby ? ' standby' : '')} style={{ opacity: lit && dim(e) ? 0.35 : 1 }} />
              ))}
              {ghost && edges.map(({ e, f, g }) => g.w > 0 && g.w >= (f?.w ?? 0) && (
                <path key={e.id} d={g.d} className="ghost" style={{ strokeWidth: g.w, opacity: dim(e) ? 0.04 : 0.34 }} />
              ))}
              {front && edges.map(({ e, f }) => f.w > 0 && (
                <g key={e.id} className="edge" style={{ '--c': KINDS[e.kind].color, '--d': `${(e.kind === 'power' || e.kind === 'supply' ? f.y0 : 1500 + (1450 - f.y0) * 0.6) * 0.95}ms`, opacity: dim(e) ? (e.from === 'mobo' || e.from === 'recov' ? 0.02 : 0.08) : 1 }}>
                  {!ghost && <path d={f.d} pathLength="1" className="line glow" style={{ strokeWidth: f.w + 9 }} />}
                  <path d={f.d} pathLength="1" className="line" style={{ strokeWidth: f.w }} />
                  {f.arrow && <path d={f.arrow} className="head" />}
                </g>
              ))}
              {ghost && edges.map(({ e, f, g }) => g.w > 0 && g.w < (f?.w ?? 0) && (
                <path key={e.id} d={g.d} className="ghost over" style={{ strokeWidth: g.w, opacity: dim(e) ? 0.03 : 0.3 }} />
              ))}
            </svg>
            <Sparks edges={edges} scale={scale} dim={dim} on={settled} />
            {Object.entries(NODES).map(([id, [x, y, w, , val, , used]]) => {
              const v = front && val ? val(front) : null
              const was = ghost && val ? val(ghost) : null
              const off = front && used && !used(front)
              return (
                <button key={id} className={'node' + (off ? ' off' : '') + (pick === id ? ' on' : '')}
                  style={{ left: x - w / 2, top: y - NODE_H / 2, width: w, height: NODE_H, opacity: lit && !lit.has(id) ? 0.28 : undefined }}
                  onClick={(ev) => { ev.stopPropagation(); setKind(null); setPick(pick === id ? null : id) }}>
                  <b>{nodeLabel(id, front)}</b>
                  {v && !off && <span>{v}{was && was !== v && w > 110 && <em> was {was.replace(/ (MW|captured).*$|M gal\/yr$/, '')}</em>}</span>}
                </button>
              )
            })}
            {!small && <Note id={pick} base={base} sim={sim} front={front} />}
          </div>
        </div>
      </div>

      {small && pick && <div className="sheet"><Note id={pick} base={base} sim={sim} front={front} /><button onClick={() => setPick(null)}>Close</button></div>}

      <div className="flow-foot">
        <div className="seg" role="group" aria-label="Scenario shown in the flow chart">
          {[['base', 'Baseline'], ['both', 'Compare both'], ['sim', 'Simulation']].map(([k, n]) => (
            <button key={k} aria-pressed={view === k} disabled={k === 'both' ? !(base && sim) : k === 'base' ? !base : !sim} onClick={() => setMode(k)}>{n}</button>
          ))}
        </div>
        <p>{view === 'none' ? 'Choose a cooling strategy above and the lines will draw in.'
          : view === 'both' ? 'Colour is the simulation. The faint white band is the baseline.'
            : `Showing the ${view === 'base' ? 'baseline' : 'simulation'}: ${front.strategy.short}.`} Line thickness is illustrative.</p>
      </div>
    </div>
  )
}

function Note({ id, base, sim, front }) {
  if (!id) {
    return (
      <div className="note" aria-live="polite">
        <h4>Read the chart</h4>
        <p>Power and cooling run down to the servers. Heat runs back up. Select any box to see what it does and how the two scenarios compare.</p>
      </div>
    )
  }
  const [, , , , val, text, used] = NODES[id]
  const show = (r) => (used && !used(r) ? 'Not used' : val(r))
  return (
    <div className="note" aria-live="polite" onClick={(e) => e.stopPropagation()}>
      <h4>{nodeLabel(id, front)}</h4>
      <p>{text}{front && used && !used(front) ? ' Not used in the scenario shown.' : ''}</p>
      {val && (base || sim) && (
        <dl>
          {base && <><dt><i className="sw b" />Baseline</dt><dd>{show(base)}</dd></>}
          {sim && <><dt><i className="sw s" />Simulation</dt><dd>{show(sim)}</dd></>}
        </dl>
      )}
    </div>
  )
}
