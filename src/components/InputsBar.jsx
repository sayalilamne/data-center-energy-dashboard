import { useState } from 'react'
import { MIXES, REJECTION, STRATEGIES, TIERS, WORKLOADS, ZONES, mixKey, withStrategy } from '../lib/model'

const NAMES = { base: 'Baseline', sim: 'Simulation' }

export default function InputsBar({ scenarios, active, setActive, update, onExample, onReset }) {
  const [open, setOpen] = useState(true)

  const s = scenarios[active]
  const st = s.strategy && STRATEGIES[s.strategy]
  const set = (patch) => update(active, { ...s, ...patch })
  const mix = mixKey(s)
  const empty = !scenarios.base.strategy && !scenarios.sim.strategy

  return (
    <section className={'inputs is-' + active + (open ? '' : ' closed')} aria-label="Scenario inputs">
      <div className="wrap inputs-in">
        <div className="tabs" role="group" aria-label="Scenario to edit">
          {['base', 'sim'].map((k) => (
            <button key={k} className={k} aria-pressed={active === k} onClick={() => setActive(k)}>
              <i />{NAMES[k]}<small>{scenarios[k].strategy ? STRATEGIES[scenarios[k].strategy].short : 'Not set'}</small>
            </button>
          ))}
        </div>
        {open && (
          <div className="inputs-body">
            <div className="selects">
              <Select label="Cooling strategy" main value={s.strategy ?? ''} onChange={(v) => update(active, withStrategy(s, v))}
                options={Object.entries(STRATEGIES).map(([k, v]) => [k, v.name])} placeholder="Choose…" />
              <Select label="Climate zone" value={s.zone} onChange={(zone) => set({ zone })} options={names(ZONES)} />
              <Select label="Workload" value={s.workload} onChange={(workload) => set({ workload })} options={names(WORKLOADS)} />
              <Select label="Reliability" value={s.tier} onChange={(tier) => set({ tier })} options={names(TIERS)} />
              <Select label="Heat rejection" value={s.rejection} onChange={(rejection) => set({ rejection })} options={names(REJECTION)} />
              <Select label="Power mix" value={mix} onChange={(k) => k !== 'custom' && set({ solar: MIXES[k].solar, battery: MIXES[k].battery })}
                options={[...names(MIXES), ...(mix === 'custom' ? [['custom', 'Custom']] : [])]} />
            </div>
            <div className="sliders">
              <Slider label="Heat captured by liquid" value={s.capture} min={st?.capture[0] ?? 0} max={st?.capture[1] ?? 100}
                disabled={!st || st.capture[1] === 0} onChange={(capture) => set({ capture })} />
              <Slider label="Captured heat reused" value={s.reuse} min={st?.reuse[0] ?? 0} max={st?.reuse[1] ?? 100}
                disabled={!st} onChange={(reuse) => set({ reuse })} />
              <Slider label="On-site solar" value={s.solar} min={0} max={60} onChange={(solar) => set({ solar })} />
              <Slider label="Battery" value={s.battery} min={0} max={40} onChange={(battery) => set({ battery })} />
            </div>
          </div>
        )}
        <div className="inputs-act">
          {empty ? <button className="solid" onClick={onExample}>Try an example</button> : <button onClick={onReset}>Clear</button>}
          <button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide inputs' : 'Edit inputs'}</button>
        </div>
      </div>
    </section>
  )
}

const names = (o) => Object.entries(o).map(([k, v]) => [k, v.name])

function Select({ label, value, onChange, options, placeholder, main }) {
  return (
    <label className={'select' + (main ? ' main' : '') + (value ? '' : ' unset')}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && !value && <option value="" disabled>{placeholder}</option>}
        {options.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
    </label>
  )
}

function Slider({ label, value, min, max, onChange, disabled }) {
  const p = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <label className={'slider' + (disabled ? ' disabled' : '')}>
      <span>{label}<b>{disabled && max === 0 ? 'None' : disabled ? '–' : value + '%'}</b></span>
      <input type="range" min={min} max={Math.max(max, min + 1)} value={value} disabled={disabled} style={{ '--p': p + '%' }}
        onChange={(e) => onChange(+e.target.value)} />
    </label>
  )
}
