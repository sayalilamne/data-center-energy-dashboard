import { useEffect, useRef, useState } from 'react'
import { STRATEGIES } from '../lib/model'
import Icon from './Icons'

const KPIS = [
  ['PUE', 'Power use effectiveness', 'pue', (v) => v.toFixed(2), '', -1],
  ['WUE', 'Water use effectiveness', 'wue', (v) => v.toFixed(2), 'L/kWh', -1],
  ['Electricity', 'Facility total, per year', 'energy', (v) => v.toFixed(0), 'GWh', -1],
  ['Water', 'Cooling makeup, per year', 'water', (v) => v.toFixed(0), 'M gal', -1],
  ['Carbon', 'Grid electricity, per year', 'carbon', (v) => v.toFixed(0), 'kt CO₂', -1],
  ['Heat reused', 'Share of all heat', 'reusedShare', (v) => (v * 100).toFixed(0), '%', 1],
]

const KPI_ICONS = { pue: 'pue', wue: 'wue', energy: 'energy', water: 'water', carbon: 'carbon', reusedShare: 'heat' }

export function Kpis({ base, sim }) {
  return (
    <>
      <div className="kpis">
        {KPIS.map(([name, sub, key, f, unit, good]) => (
          <Kpi key={key} {...{ name, sub, f, unit, good }} icon={KPI_ICONS[key]} b={base?.[key]} s={sim?.[key]} />
        ))}
      </div>
      <p className="finding" aria-live="polite">{finding(base, sim)}</p>
    </>
  )
}

export function Results({ base, sim }) {
  return (
    <>
      <div className="legend"><span><i className="sw b" />Baseline{base && ` · ${base.strategy.short}`}</span><span><i className="sw s" />Simulation{sim && ` · ${sim.strategy.short}`}</span><span><i className="sw both" />Both</span></div>
      <Tips>
        <Card title="Total facility power" note="Overlap is the shared 100 MW."><Squares {...{ base, sim }} /></Card>
        <Card title="Where the extra power goes" note="MW on top of the IT load."><Overhead {...{ base, sim }} /></Card>
        <Card title="Water used for cooling" note="One dot is 10 million gallons a year."><Dots {...{ base, sim }} /></Card>
        <Card title="Heat put back to use" note="Share of all heat."><Rings {...{ base, sim }} /></Card>
        <Card title="Carbon from grid power" note="Thousand tonnes of CO₂ a year."><Carbon {...{ base, sim }} /></Card>
        <Card title="Energy and water trade-off" note="Lower left is better. Grey: typical."><Tradeoff {...{ base, sim }} /></Card>
      </Tips>
      {(base || sim) && <div className="card"><DataTable base={base} sim={sim} /></div>}
    </>
  )
}

function finding(b, s) {
  const hi = (t) => <span className="hi">{t}</span>
  if (!b && !s) return 'Choose a baseline and a simulation to fill in the charts.'
  if (!b || !s) {
    const r = b ?? s
    return <>{r.strategy.short} needs {hi(r.total.toFixed(0) + ' MW')} to run 100 MW of computing. Now choose a {b ? 'simulation' : 'baseline'} to compare.</>
  }
  const mw = b.total - s.total, w = b.water - s.water
  if (Math.abs(mw) < 0.05 && Math.abs(w) < 0.5 && Math.abs(b.reused - s.reused) < 0.05) return 'Both scenarios give the same result. Change an input to see a difference.'
  const part = (v, unit, d) => `${Math.abs(v).toFixed(d)} ${unit} ${v >= 0 ? 'less' : 'more'}`
  return <>The simulation uses {hi(part(mw, 'MW', 1))} power and {hi(part(w, 'million gallons', 0))} water a year, and reuses {hi(s.reused.toFixed(1) + ' MW')} of heat instead of {b.reused < 0.05 ? 'none' : hi(b.reused.toFixed(1) + ' MW')}.</>
}

// Ring segment from r0 to r1, starting at 12 o'clock. Negative shares run to the left.
function arc(cx, cy, r0, r1, share) {
  const f = Math.max(-0.9999, Math.min(0.9999, share)), a = f * 2 * Math.PI, big = Math.abs(f) > 0.5 ? 1 : 0, cw = f > 0 ? 1 : 0
  const at = (r, t) => `${(cx + r * Math.sin(t)).toFixed(2)},${(cy - r * Math.cos(t)).toFixed(2)}`
  return `M${at(r1, 0)}A${r1},${r1} 0 ${big} ${cw} ${at(r1, a)}L${at(r0, a)}A${r0},${r0} 0 ${big} ${1 - cw} ${at(r0, 0)}Z`
}

function useCount(target) {
  const [v, setV] = useState(target ?? 0)
  const cur = useRef(target ?? 0)
  useEffect(() => {
    if (target == null) { cur.current = 0; setV(0); return }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cur.current = target; setV(target); return }
    const from = cur.current, t0 = performance.now()
    let id
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / 650), e = 1 - (1 - t) ** 3
      cur.current = from + (target - from) * e
      setV(cur.current)
      if (t < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [target])
  return v
}

function Kpi({ name, sub, f, unit, good, icon, b, s }) {
  const main = s ?? b
  const v = useCount(main)
  const both = b != null && s != null
  const pts = unit === '%'
  const diff = both ? (pts ? (s - b) * 100 : ((s - b) / b) * 100) : 0
  const flat = Math.abs(diff) < 0.5
  const tone = !both || flat ? 'flat' : diff * good > 0 ? 'good' : 'bad'
  return (
    <div className="kpi">
      <Meter diff={both && !flat ? diff : 0} tone={tone} on={both} pts={pts} />
      <div>
        <h3><Icon name={icon} />{name}</h3><small>{sub}</small>
        <div className={'num' + (main == null ? ' blank' : '')}>{main == null ? '–' : f(v)}<i>{unit}</i></div>
        <div className="vs">
          {both ? <><b className={tone}>{flat ? 'Same as' : tone === 'good' ? 'Better than' : 'Worse than'}</b> <span>baseline {f(b)}{pts && '%'}</span></>
            : main == null ? 'Waiting for inputs' : s != null ? 'Simulation' : 'Baseline'}
        </div>
      </div>
    </div>
  )
}

// Change from baseline. The ring fills to the left for a reduction and to the right for an increase; a full ring is 100%.
function Meter({ diff, tone, on, pts }) {
  const v = useCount(diff), n = Math.round(Math.abs(v))
  return (
    <svg className={'meter ' + tone} viewBox="0 0 100 100" role="img"
      aria-label={on ? `${Math.round(Math.abs(diff))}${pts ? ' points' : '%'} ${diff < 0 ? 'lower' : 'higher'} than baseline` : 'No comparison yet'}>
      <circle className="m-track" cx="50" cy="50" r="40" />
      {n > 0 && <path className="m-fill" d={arc(50, 50, 31, 49, v / 100)} />}
      <text x="50" y={on ? 53 : 57} className="m-num">{on ? `${n ? (v < 0 ? '−' : '+') : ''}${n}${pts ? '' : '%'}` : '–'}</text>
      {on && <text x="50" y="67" className="m-word">{n ? (pts ? 'points' : v < 0 ? 'lower' : 'higher') : 'no change'}</text>}
    </svg>
  )
}

const Card = ({ title, note, children }) => <figure className="card chart"><figcaption><h3>{title}</h3><p className="sub">{note}</p></figcaption>{children}</figure>

function Tips({ children }) {
  const [tip, setTip] = useState(null)
  const ref = useRef(null)
  const move = (e) => {
    const t = e.target.closest?.('[data-tip]')
    if (!t) return setTip(null)
    const r = ref.current.getBoundingClientRect()
    setTip({ x: Math.min(e.clientX - r.left, r.width - 190), y: e.clientY - r.top, text: t.dataset.tip })
  }
  return (
    <div className="cards" ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setTip(null)}>
      {children}
      {tip && <div className="tip" style={{ left: tip.x + 14, top: tip.y + 14 }}>{tip.text}</div>}
    </div>
  )
}

const Svg = ({ label, children }) => <svg viewBox="0 0 360 230" preserveAspectRatio="xMinYMid" role="img" aria-label={label}>{children}</svg>
const say = (b, s, f) => [b && `baseline ${f(b)}`, s && `simulation ${f(s)}`].filter(Boolean).join(', ') || 'no inputs yet'

// Square area is total power. Baseline sits up and left, simulation down and right, so the
// 10 x 10 square they share is exactly the 100 MW IT load.
function Squares({ base, sim }) {
  const a = base ? Math.sqrt(base.total) : 0, b = sim ? Math.sqrt(sim.total) : 0, both = base && sim
  const span = both ? a + b - 10 : Math.max(a, b), k = Math.min(14.6, 198 / (span || 1)), x0 = 14, y0 = 212 - span * k
  const at = both ? (a - 10) * k : 0
  const sq = (side, off = 0) => ({ x: x0 + off, y: y0 + off, width: side * k, height: side * k })
  const core = both ? sq(10, at) : { x: x0, y: 212 - 10 * k, width: 10 * k, height: 10 * k }
  return (
    <Svg label={`Facility power: ${say(base, sim, (r) => r.total.toFixed(1) + ' MW')}`}>
      {!base && !sim && <><path className="axis" d="M14,16V212H214" />{[0.25, 0.5, 0.75, 1].map((g) => <path key={g} className="grid" d={`M14,${212 - 185 * g}H${14 + 185 * g}V212`} />)}</>}
      <rect className="b fill" {...sq(a)} data-tip={base && `Baseline: ${base.total.toFixed(1)} MW in total`} />
      <rect className="s fill" {...sq(b, at)} data-tip={sim && `Simulation: ${sim.total.toFixed(1)} MW in total`} />
      {(base || sim) && <rect className={both ? 'both' : 'core'} {...core} />}
      {(base || sim) && <text className="t on" x={core.x + 5 * k} y={core.y + 5 * k + 5} textAnchor="middle">100 MW IT</text>}
      <Side x={228} rows={[['Baseline', base && base.total.toFixed(1) + ' MW', 'b'], ['Simulation', sim && sim.total.toFixed(1) + ' MW', 's']]} />
    </Svg>
  )
}

const Side = ({ x, rows, y = 78 }) => rows.map(([n, v, c], i) => (
  <g key={n} transform={`translate(${x},${y + i * 56})`}>
    <rect className={c + ' fill'} width="10" height="10" y="-9" rx="2" style={{ opacity: v ? 1 : 0.3 }} />
    <text className="t mute" x="16">{n}</text><text className="t big" x="0" y="25">{v || '–'}</text>
  </g>
))

const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) }

function Overhead({ base, sim }) {
  const rows = [['Cooling', 'cooling'], ['Electrical losses', 'losses'], ['Lighting + building', 'lighting']]
  const max = nice(Math.max(20, ...[base, sim].map((r) => r?.cooling ?? 0)) * 1.02), x0 = 14, w = 290, X = (v) => (v / max) * w
  return (
    <Svg label={`Cooling power: ${say(base, sim, (r) => r.cooling.toFixed(1) + ' MW')}`}>
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}><path className={g ? 'grid' : 'axis'} d={`M${x0 + w * g},14V206`} /><text className="t mute sm" x={x0 + w * g} y="222" textAnchor={g ? 'middle' : 'start'}>{+(max * g).toFixed(1)}{g === 1 ? ' MW' : ''}</text></g>
      ))}
      {rows.map(([n, k], i) => {
        const y = 16 + i * 64, b = base ? Math.max(2, X(base[k])) : 0, s = sim ? Math.max(2, X(sim[k])) : 0
        return (
          <g key={k}>
            <text className="t" x={x0 + 8} y={y + 10}>{n}</text>
            <text className="t val" x={x0 + w} y={y + 10} textAnchor="end">{[base, sim].filter(Boolean).map((r) => r[k].toFixed(1)).join(' → ')}</text>
            <rect className="b fill" x={x0} y={y + 18} height="20" width={b} data-tip={base && `Baseline ${n.toLowerCase()}: ${base[k].toFixed(2)} MW`} />
            <rect className="s fill" x={x0} y={y + 28} height="20" width={s} data-tip={sim && `Simulation ${n.toLowerCase()}: ${sim[k].toFixed(2)} MW`} />
            <rect className="both" x={x0} y={y + 28} height="10" width={Math.min(b, s)} />
          </g>
        )
      })}
    </Svg>
  )
}

function Dots({ base, sim }) {
  return (
    <Svg label={`Water: ${say(base, sim, (r) => r.water.toFixed(0) + ' million gallons a year')}`}>
      {[[base, 'b', 'Baseline', 14], [sim, 's', 'Simulation', 194]].map(([r, c, n, x]) => (
        <g key={c} transform={`translate(${x},0)`} data-tip={r && `${n}: ${r.water.toFixed(1)}M gallons a year`}>
          <rect width="156" height="170" y="4" fill="transparent" />
          {Array.from({ length: 40 }, (_, i) => {
            const cx = 10 + (i % 8) * 19, cy = 160 - Math.floor(i / 8) * 34
            const part = r ? Math.max(0, Math.min(1, r.water / 10 - i)) : 0
            return <g key={i}>{part < 1 && <circle className="pit" cx={cx} cy={cy} r="7.5" />}<circle className={c + ' fill dot'} cx={cx} cy={cy} r={7.5 * Math.sqrt(part)} style={{ transitionDelay: i * 12 + 'ms' }} /></g>
          })}
          <text className="t mute" y="194">{n}</text><text className="t big" y="217">{r ? r.water.toFixed(0) + 'M gal' : '–'}</text>
        </g>
      ))}
    </Svg>
  )
}

function Rings({ base, sim }) {
  const shares = { b: useCount(base?.reusedShare ?? 0), s: useCount(sim?.reusedShare ?? 0) }
  return (
    <Svg label={`Heat reused: ${say(base, sim, (r) => (r.reusedShare * 100).toFixed(0) + '%')}`}>
      {[[base, 'b', 'Baseline', 85], [sim, 's', 'Simulation', 265]].map(([r, c, n, x]) => (
        <g key={c} data-tip={r && `${n}: ${r.reused.toFixed(1)} MW reused, ${r.rejected.toFixed(1)} MW rejected`}>
          <circle cx={x} cy="80" r="72" fill="transparent" />
          <circle className={'track ' + (r ? c : '')} cx={x} cy="80" r="58" />
          {shares[c] > 0.002 && <path className={c + ' ring'} d={arc(x, 80, 45, 71, shares[c])} />}
          <text className="t huge" x={x} y="89" textAnchor="middle">{r ? (r.reusedShare * 100).toFixed(0) + '%' : '–'}</text>
          <text className="t mute" x={x} y="176" textAnchor="middle">{n}</text>
          <text className="t" x={x} y="196" textAnchor="middle">{r ? r.reused.toFixed(1) + ' MW reused' : ''}</text>
        </g>
      ))}
    </Svg>
  )
}

function Carbon({ base, sim }) {
  const max = nice(Math.max(100, base?.carbon ?? 0, sim?.carbon ?? 0) * 1.1), y0 = 190, h = 166
  return (
    <Svg label={`Carbon: ${say(base, sim, (r) => r.carbon.toFixed(0) + ' thousand tonnes')}`}>
      {[0, 0.25, 0.5, 0.75, 1].map((g) => <g key={g}><path className={g ? 'grid' : 'axis'} d={`M44,${y0 - h * g}H346`} /><text className="t mute sm" x="36" y={y0 - h * g + 4} textAnchor="end">{+(max * g).toFixed(1)}</text></g>)}
      {[[base, 'b', 'Baseline', 92, 122], [sim, 's', 'Simulation', 162, 252]].map(([r, c, n, x, tx]) => {
        const H = r ? (r.carbon / max) * h : 0
        return (
          <g key={c}>
            <rect className={c + ' fill'} x={x} y={y0 - H} width="120" height={H} data-tip={r && `${n}: ${r.carbon.toFixed(1)} kt CO₂, ${(r.gridShare * 100).toFixed(0)}% grid power`} />
            {r && <text className="t val" x={tx} y={y0 - H - 8} textAnchor="middle">{r.carbon.toFixed(0)}</text>}
            <text className="t mute" x={tx} y="212" textAnchor="middle">{n}</text>
          </g>
        )
      })}
      {base && sim && (() => { const H = (Math.min(base.carbon, sim.carbon) / max) * h; return <rect className="both" x="162" y={y0 - H} width="50" height={H} /> })()}
    </Svg>
  )
}

function Tradeoff({ base, sim }) {
  const xm = Math.max(1.6, (base?.pue ?? 0) + 0.1, (sim?.pue ?? 0) + 0.1), ym = Math.max(1.5, (base?.wue ?? 0) + 0.2, (sim?.wue ?? 0) + 0.2)
  const X = (p) => 44 + ((p - 1) / (xm - 1)) * 300, Y = (w) => 182 - (w / ym) * 166
  return (
    <Svg label={`PUE and WUE: ${say(base, sim, (r) => `PUE ${r.pue.toFixed(2)} WUE ${r.wue.toFixed(2)}`)}`}>
      {[0, 0.5, 1, 1.5].filter((v) => v <= ym).map((v) => <g key={v}><path className={v ? 'grid' : 'axis'} d={`M44,${Y(v)}H346`} /><text className="t mute sm" x="36" y={Y(v) + 4} textAnchor="end">{v.toFixed(1)}</text></g>)}
      {[1, 1.2, 1.4, 1.6, 1.8].filter((v) => v <= xm + 0.001).map((v) => <g key={v}><path className={v > 1 ? 'grid' : 'axis'} d={`M${X(v)},16V182`} /><text className="t mute sm" x={X(v)} y="198" textAnchor="middle">{v.toFixed(1)}</text></g>)}
      <text className="t mute" x="195" y="218" textAnchor="middle">PUE</text><text className="t mute" x="50" y="12">WUE, L/kWh</text>
      {Object.values(STRATEGIES).map((s) => (
        <g key={s.name} data-tip={`${s.name}: PUE ${s.table.pue}, WUE ${s.table.wue} L/kWh`}>
          <rect x={X(s.ref.pue) - 10} y={Y(s.ref.wue[1]) - 6} width="20" height={Y(s.ref.wue[0]) - Y(s.ref.wue[1]) + 12} fill="transparent" />
          <path className="range" d={`M${X(s.ref.pue)},${Y(s.ref.wue[0])}V${Y(s.ref.wue[1])}`} />
        </g>
      ))}
      {base && sim && <path className="move" d={`M${X(base.pue)},${Y(base.wue)}L${X(sim.pue)},${Y(sim.wue)}`} />}
      {[[base, 'b', 'Baseline'], [sim, 's', 'Simulation']].map(([r, c, n]) => r && (
        <circle key={c} className={c + ' fill pt'} cx={X(r.pue)} cy={Y(r.wue)} r="14" data-tip={`${n}: PUE ${r.pue.toFixed(2)}, WUE ${r.wue.toFixed(2)} L/kWh`} />
      ))}
    </Svg>
  )
}

function DataTable({ base, sim }) {
  const rows = [['Total facility power, MW', (r) => r.total.toFixed(2)], ['Cooling power, MW', (r) => r.cooling.toFixed(2)], ['Electrical losses, MW', (r) => r.losses.toFixed(2)],
    ['Lighting + building, MW', (r) => r.lighting.toFixed(2)], ['PUE', (r) => r.pue.toFixed(3)], ['WUE, L/kWh', (r) => r.wue.toFixed(2)], ['Water, M gal/yr', (r) => r.water.toFixed(1)],
    ['Heat captured by liquid, MW', (r) => r.liquid.toFixed(1)], ['Heat reused, MW', (r) => r.reused.toFixed(2)], ['Heat rejected, MW', (r) => r.rejected.toFixed(2)],
    ['Electricity, GWh/yr', (r) => r.energy.toFixed(1)], ['Carbon, kt CO₂/yr', (r) => r.carbon.toFixed(1)]]
  return (
    <details className="more">
      <summary>View the results as a table</summary>
      <div className="table-scroll"><table>
        <thead><tr><th>Result</th><th>Baseline</th><th>Simulation</th></tr></thead>
        <tbody>{rows.map(([n, f]) => <tr key={n}><th>{n}</th><td>{base ? f(base) : '–'}</td><td>{sim ? f(sim) : '–'}</td></tr>)}</tbody>
      </table></div>
    </details>
  )
}
