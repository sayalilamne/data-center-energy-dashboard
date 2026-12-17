import { useEffect, useMemo, useState } from 'react'
import { SITE_DEFAULTS, STRATEGIES, compute, withStrategy } from './lib/model'
import Stepper, { STEPS } from './components/Stepper'
import Stage, { Scene, toScene } from './components/Stage'
import InputsBar from './components/InputsBar'
import { Kpis, Results } from './components/Summary'
import FlowChart from './components/FlowChart'

const REPO = 'https://github.com/sayalilamne/data-center-energy-dashboard'
const EMPTY = { base: SITE_DEFAULTS, sim: SITE_DEFAULTS }
const fromHash = () => STEPS.find(([id]) => '#' + id === location.hash)?.[0] ?? null

export default function App() {
  const [step, setStep] = useState(fromHash)
  const [scenarios, setScenarios] = useState(EMPTY)
  const [active, setActive] = useState('base')
  const base = useMemo(() => compute(scenarios.base), [scenarios.base])
  const sim = useMemo(() => compute(scenarios.sim), [scenarios.sim])
  const full = step === 'dashboard'

  useEffect(() => {
    const sync = () => setStep(fromHash())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  const select = (id) => {
    if (id !== step) { history.pushState(null, '', '#' + id); setStep(id) }
    if (full && id === 'dashboard') toScene(0)
    else scrollTo({ top: 0, behavior: 'instant' })
  }
  const update = (key, next) => setScenarios((s) => ({ ...s, [key]: next }))
  const example = () => {
    setScenarios({ base: withStrategy(SITE_DEFAULTS, 'air'), sim: withStrategy(SITE_DEFAULTS, 'd2c') })
    setActive('sim')
  }
  const reset = () => { setScenarios(EMPTY); setActive('base') }

  return (
    <main className={full ? 'full' : ''}>
      <div className="lift" inert={full ? '' : undefined}>
        <header className="hero">
          <div className="wrap">
            <h1>Energy &amp; Resource Flow Dashboard</h1>
            <p className="sub">100 MW AI data center, California</p>
            <p className="lede">Compare two cooling designs and see how each one changes the power, water and heat moving through the facility.</p>
          </div>
        </header>
      </div>
      <Stepper step={step} onSelect={select} compact={full} />

      {step === 'instructions' && (
        <section className="panel wrap" key="instructions">
          <h2>How to use it</h2>
          <ol className="three nums">
            <li><h3>Set the baseline</h3><p>Open the dashboard and choose the cooling strategy and site you are starting from.</p></li>
            <li><h3>Set the simulation</h3><p>Switch tabs and choose the design you want to test. Drag the sliders to fine-tune it.</p></li>
            <li><h3>Compare</h3><p>The charts and flowchart update as you go. Select any box in the flowchart for details.</p></li>
          </ol>
          <button className="btn" onClick={() => select('dashboard')}>Open the dashboard</button>
        </section>
      )}

      {step === 'scope' && (
        <section className="panel wrap" key="scope">
          <h2>Scope and assumptions</h2>
          <div className="three">
            <div><h3>What is covered</h3><p>Everything from the utility connection and on-site power to the processors, then the heat and water leaving the campus.</p></div>
            <div><h3>What stays fixed</h3><p>100 MW of IT load in California on the CAISO grid. Every megawatt of electricity that enters leaves as heat, either reused or rejected outdoors.</p></div>
            <div><h3>What it is</h3><p>An illustrative steady-state model built on published industry ranges. It is not measured data or a site design.</p></div>
          </div>
        </section>
      )}

      {full && (
        <Stage key="dashboard" bar={<InputsBar {...{ scenarios, active, setActive, update }} onExample={example} onReset={reset} />}>
          <Scene title="Executive summary" next={[1, 'Simulation results']}><Kpis base={base} sim={sim} /></Scene>
          <Scene title="Simulation results" next={[2, 'Flowchart']}><Results base={base} sim={sim} /></Scene>
          <Scene title="Flowchart" dark><FlowChart base={base} sim={sim} /></Scene>
        </Stage>
      )}

      {step === 'method' && (
        <section className="panel wrap" key="method">
          <h2>How it is calculated</h2>
          <div className="four">
            <div><h3>PUE</h3><p>Total facility power ÷ IT power. Cooling power scales with workload, climate and heat rejection method. Electrical losses are added stage by stage.</p></div>
            <div><h3>WUE</h3><p>Annual cooling water ÷ annual IT energy. It falls when more heat is reused, because less has to be evaporated.</p></div>
            <div><h3>Heat</h3><p>Total electricity = heat reused + heat rejected. Reused heat is the chosen share of the heat captured.</p></div>
            <div><h3>Carbon</h3><p>Grid electricity × 0.225 kg CO₂ per kWh. Solar and battery power count as carbon-free.</p></div>
          </div>
          <h3 className="gap">Cooling strategies compared</h3>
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
        </section>
      )}

      {step === 'limits' && (
        <section className="panel wrap two" key="limits">
          <div>
            <h2>Limitations</h2>
            <ul className="list">
              <li>Results are annual averages. Hourly weather, load and grid carbon are not modeled.</li>
              <li>The source workbook models direct-to-chip cooling. The other three strategies are scaled from it to match the comparison table.</li>
              <li>Heat reuse limits, the processor mix and the split between heat uses are illustrative assumptions.</li>
              <li>The model does not check whether a workload’s rack density suits the chosen cooling strategy.</li>
              <li>Costs, construction time and embodied carbon are outside the scope.</li>
            </ul>
          </div>
          <div>
            <h2>Sources</h2>
            <ul className="list src">
              <li><b>ASHRAE TC 9.9</b> Thermal Guidelines; Liquid Cooling Guidelines (2021)</li>
              <li><b>Lawrence Berkeley National Laboratory</b> US Data Center Energy Usage Report (2016)</li>
              <li><b>The Green Grid</b> PUE and WUE metric white papers</li>
              <li><b>Uptime Institute</b> Tier Standard: Topology</li>
              <li><b>CAISO and US EPA</b> Grid fuel mix; eGRID emission factors (2023)</li>
              <li><b>California Energy Commission</b> Building Climate Zones</li>
              <li><b>RenewIT Project</b> Green Data Centres (2016)</li>
            </ul>
            <p className="links"><a className="btn" href={REPO} target="_blank" rel="noopener">View the code on GitHub</a></p>
          </div>
        </section>
      )}
    </main>
  )
}
