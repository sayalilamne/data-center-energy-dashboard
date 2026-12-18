import { useEffect, useMemo, useState } from 'react'
import { SITE_DEFAULTS, STRATEGIES, compute, withStrategy } from './lib/model'
import { useSectionMotion } from './lib/motion'
import Stepper, { STEPS } from './components/Stepper'
import InputsBar from './components/InputsBar'
import { Kpis, Results } from './components/Summary'
import FlowChart from './components/FlowChart'
import Info from './components/Info'

const REPO = 'https://github.com/sayalilamne/data-center-energy-dashboard'
const LOGO = import.meta.env.BASE_URL + 'logo.svg'
const EMPTY = { base: SITE_DEFAULTS, sim: SITE_DEFAULTS }
const fromHash = () => STEPS.find(([id]) => '#' + id === location.hash)?.[0] ?? 'instructions'

export default function App() {
  const [step, setStep] = useState(fromHash)
  const [scenarios, setScenarios] = useState(EMPTY)
  const [active, setActive] = useState('base')
  const base = useMemo(() => compute(scenarios.base), [scenarios.base])
  const sim = useMemo(() => compute(scenarios.sim), [scenarios.sim])
  const full = step !== 'instructions'
  useSectionMotion(step)

  useEffect(() => {
    const sync = () => setStep(fromHash())
    addEventListener('popstate', sync); addEventListener('hashchange', sync)
    return () => { removeEventListener('popstate', sync); removeEventListener('hashchange', sync) }
  }, [])

  const select = (id) => {
    if (id !== step) { history.pushState(null, '', '#' + id); setStep(id) }
    scrollTo({ top: 0, behavior: 'instant' })
  }
  const update = (key, next) => setScenarios((s) => ({ ...s, [key]: next }))
  const example = () => {
    setScenarios({ base: withStrategy(SITE_DEFAULTS, 'air'), sim: withStrategy(SITE_DEFAULTS, 'd2c') })
    setActive('sim')
  }
  const reset = () => { setScenarios(EMPTY); setActive('base') }

  return (
    <div className={full ? 'full' : ''}>
      <div className="lift" inert={full ? '' : undefined}>
        <header className="hero">
          <div className="wrap">
            <div>
              <h1>Data Center Energy &amp; Resource Flow – Dashboard</h1>
              <p className="sub">100 MW AI data center, California</p>
              <p className="lede">Compare two cooling designs and see how each one changes the power, water and heat moving through the facility.</p>
            </div>
            <img className="mark" src={LOGO} alt="" width="128" height="128" />
          </div>
        </header>
      </div>
      <Stepper step={step} onSelect={select} compact={full} />
      {step === 'dashboard' && <InputsBar {...{ scenarios, active, setActive, update }} onExample={example} onReset={reset} />}

      <main className="wrap">
        {step === 'instructions' && (
          <section className="page" key="instructions">
            <div className="card">
              <h2>How to use it</h2>
              <ol className="how">
                <li><h3>Set the baseline</h3><p>Open the <b>Dashboard</b> and choose the cooling strategy and site you are starting from.</p></li>
                <li><h3>Set the simulation</h3><p>Switch to the <b>Simulation</b> tab and choose the design you want to test. Drag the sliders to fine-tune it.</p></li>
                <li><h3>Compare</h3><p>The <b>Executive summary</b>, <b>Simulation results</b> and <b>Flowchart</b> update as you go. Select any box in the flowchart for details.</p></li>
              </ol>
            </div>
            <div className="page-nav"><span /><button className="btn primary" onClick={() => select('dashboard')}>Open the dashboard <span className="arr" aria-hidden="true">→</span></button></div>
          </section>
        )}

        {step === 'scope' && (
          <section className="page" key="scope">
            <div className="page-head"><h2 className="page-title">Scope and assumptions<Info text="What the model covers, what it holds fixed and how far its numbers can be trusted." /></h2></div>
            <div className="cols g-3">
              <div className="card"><h3>What is covered</h3><p>Everything from the utility connection and power sources to the processors, then the heat and water leaving the campus.</p></div>
              <div className="card"><h3>What stays fixed</h3><p><span className="hi">100 MW</span> of IT load in California on the CAISO grid. Every megawatt of electricity that enters leaves as heat, either reused or rejected outdoors.</p></div>
              <div className="card"><h3>What it is</h3><p>An illustrative steady-state model built on published industry ranges. It is not measured data or a site design.</p></div>
            </div>
            <PageNav step={step} onSelect={select} />
          </section>
        )}

        {step === 'dashboard' && (
          <section className="page" key="dashboard">
            <section className="scene">
              <div className="scene-head"><h2>Executive summary<Info text={'Each ring shows the change from the baseline: it fills left for a reduction and right for an increase.\nChoose a baseline and a simulation in the inputs above, or select Try an example.'} /></h2></div>
              <div className="card"><Kpis base={base} sim={sim} /></div>
            </section>
            <section className="scene">
              <div className="scene-head"><h2>Simulation results<Info text={'Baseline is crimson, simulation is blue, and strong blue marks where the two overlap.\nHover over or tap any shape for its exact value. The table at the end lists every result.'} /></h2></div>
              <Results base={base} sim={sim} />
            </section>
            <section className="scene">
              <div className="scene-head"><h2>Flowchart<Info text={'Power and cooling run down to the servers. Heat runs back up.\nUse the buttons to highlight one type of flow, and select any box to see what it does and how the two scenarios compare. Line thickness is illustrative.'} /></h2></div>
              <div className="card dark"><FlowChart base={base} sim={sim} /></div>
            </section>
            <PageNav step={step} onSelect={select} />
          </section>
        )}

        {step === 'method' && (
          <section className="page" key="method">
            <div className="page-head"><h2 className="page-title">How it is calculated<Info text="The four results and the formula behind each, then the cooling strategies the dashboard compares." /></h2></div>
            <div className="cols g-4">
              <div className="card"><h3>PUE</h3><p>Total facility power ÷ IT power. Cooling power scales with workload, climate and heat rejection method. Electrical losses are added stage by stage.</p></div>
              <div className="card"><h3>WUE</h3><p>Annual cooling water ÷ annual IT energy. It falls when more heat is reused, because less has to be evaporated.</p></div>
              <div className="card"><h3>Heat</h3><p>Total electricity = heat reused + heat rejected. Reused heat is the chosen share of the heat captured.</p></div>
              <div className="card"><h3>Carbon</h3><p>Grid share of annual electricity × <span className="hi">0.225 kg CO₂ per kWh</span>, the EPA eGRID rate for California. Solar and battery shares count as carbon-free.</p></div>
            </div>
            <div className="card gap">
              <h3>Cooling strategies compared</h3>
              <div className="table-scroll"><table className="strategies">
                <thead><tr><th>Strategy</th><th>Liquid capture</th><th>PUE*</th><th>WUE (L/kWh)</th><th>Heat grade</th><th>Max density</th><th>Heat reuse</th></tr></thead>
                <tbody>{Object.entries(STRATEGIES).map(([k, { name, table: t }]) => (
                  <tr key={k}>
                    <th>{name}{k === 'd2c' && ' (base)'}{k === scenarios.base.strategy && <i className="tag b">Baseline</i>}{k === scenarios.sim.strategy && <i className="tag s">Simulation</i>}</th>
                    <td>{t.capture}</td><td>{t.pue}</td><td>{t.wue}</td><td>{t.grade}</td><td>{t.density}</td><td>{t.reuse}</td>
                  </tr>
                ))}</tbody>
              </table></div>
              <p className="foot">*Representative values. The dashboard gives 1.07 for immersion under base conditions, because the 99.99% reliability tier adds standby and UPS losses.</p>
            </div>
            <PageNav step={step} onSelect={select} />
          </section>
        )}

        {step === 'limits' && (
          <section className="page" key="limits">
            <div className="page-head"><h2 className="page-title">Limitations and sources<Info text="Where the model simplifies, and the published references its ranges come from." /></h2></div>
            <div className="cols g-2">
              <div className="card">
                <h3>Limitations</h3>
                <ul className="list">
                  <li>Results are annual averages. Hourly weather, load and grid carbon are not modeled.</li>
                  <li>PUE is calculated at full design load and applied to the whole year. Real sites are a little less efficient at part load.</li>
                  <li>Solar and battery are shares of annual electricity, not equipment sizes. At 30% of a 100 MW campus, most solar would be contracted off-site. Battery power is assumed to be charged from solar, with no round-trip losses.</li>
                  <li>The source workbook models direct-to-chip cooling. The other three strategies are scaled from it to match the comparison table.</li>
                  <li>Heat reuse limits, the processor mix and the split between heat uses are illustrative assumptions.</li>
                  <li>The model does not check whether a workload’s rack density suits the chosen cooling strategy.</li>
                  <li>Costs, construction time and embodied carbon are outside the scope.</li>
                </ul>
              </div>
              <div className="card">
                <h3>Sources</h3>
                <ul className="list src">
                  <li><b>ASHRAE TC 9.9</b> Thermal Guidelines, 5th edition (2021); Liquid Cooling Guidelines, 2nd edition (2014)</li>
                  <li><b>Lawrence Berkeley National Laboratory</b> US Data Center Energy Usage Reports (2016, 2024)</li>
                  <li><b>The Green Grid</b> WP#49 PUE (2012); WP#35 WUE (2011)</li>
                  <li><b>Uptime Institute</b> Tier Standard: Topology</li>
                  <li><b>US EPA</b> eGRID2022, California (CAMX) subregion emission rate (published 2024)</li>
                  <li><b>California Energy Commission</b> Building Climate Zones</li>
                  <li><b>RenewIT Project</b> EU FP7, renewable energy and heat reuse in data centres (2016)</li>
                </ul>
                <p className="links"><a className="btn" href={REPO} target="_blank" rel="noopener">View the code on GitHub <span className="arr" aria-hidden="true">↗</span></a></p>
              </div>
            </div>
            <PageNav step={step} onSelect={select} />
          </section>
        )}
      </main>
    </div>
  )
}

// Back and next buttons at the foot of each page.
function PageNav({ step, onSelect }) {
  const i = STEPS.findIndex(([id]) => id === step), prev = STEPS[i - 1], next = STEPS[i + 1]
  return (
    <nav className="page-nav" aria-label="Pages">
      {prev ? <button className="btn" onClick={() => onSelect(prev[0])} aria-label={'Back to ' + prev[1]}><span className="arr back" aria-hidden="true">←</span> {prev[2]}</button> : <span />}
      {next && <button className="btn primary" onClick={() => onSelect(next[0])} aria-label={'Next: ' + next[1]}>{next[1].replace(/ \(.*\)$/, '')} <span className="arr" aria-hidden="true">→</span></button>}
    </nav>
  )
}
