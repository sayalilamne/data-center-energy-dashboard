// Overview and Recommendation & delivery pages. Every number here is computed from the model at the
// base conditions (AI training, San Jose, 99.99%, evaporative tower), so the text cannot drift from it.
import { SITE_DEFAULTS, STRATEGIES, compute, withStrategy } from '../lib/model'
import Info from './Info'
import Icon from './Icons'

export const REPO = 'https://github.com/sayalilamne/data-center-energy-dashboard'
const RELATED = 'https://sayalilamne.com/grid-battery-dispatch-dashboard/'
const hi = (t) => <span className="hi">{t}</span>
const run = (k, patch = {}) => compute({ ...withStrategy(SITE_DEFAULTS, k), ...patch })

const R = Object.fromEntries(Object.keys(STRATEGIES).map((k) => [k, run(k)]))
const DRY = run('d2c', { rejection: 'dry' }) // direct-to-chip with an adiabatic dry cooler
const NO_REUSE = run('d2c', { reuse: 0 }) // direct-to-chip with no heat buyer
const mw = (v, d = 1) => v.toFixed(d) + ' MW'
const gal = (v) => v.toFixed(0) + ' M gal'
const pct = (a, b) => Math.round((1 - a / b) * 100) + '%'

export function Overview({ onOpen, onSelect }) {
  const air = R.air, d2c = R.d2c
  return (
    <>
      <div className="cols g-3">
        <div className="card ov"><div className="ov-head"><Icon name="problem" badge /><small>The problem</small></div><div className="num">{mw(air.total, 0)}</div><p>An air-cooled 100 MW AI campus draws this much power, {mw(air.total - air.it, 0)} of it for cooling, electrical losses and the building. It also uses {gal(air.water)} of water a year. The cooling design is fixed before the site is built, so this is locked in for the life of the building.</p></div>
        <div className="card ov"><div className="ov-head"><Icon name="target" badge /><small>The target</small></div><div className="num">Same 100 MW</div><p>Run the same computing on less: the lowest overhead power, water and carbon the site allows, and waste heat put to use instead of rejected outdoors.</p></div>
        <div className="card ov"><div className="ov-head"><Icon name="answer" badge /><small>The solution</small></div><div className="num">−{mw(air.total - d2c.total, 0)}</div><p>Direct-to-chip liquid cooling saves {hi(mw(air.total - d2c.total))} ({pct(d2c.total, air.total)}) and {hi((air.water - d2c.water).toFixed(0) + ' million gallons')} of water a year ({pct(d2c.water, air.water)}), and frees {hi(mw(d2c.reused))} of heat to reuse. A dry cooler cuts the remaining water by {hi(pct(DRY.water, d2c.water))} for {mw(DRY.total - d2c.total)} more power.</p></div>
      </div>
      <div className="card gap">
        <h2>How to use it</h2>
        <ol className="how">
          <li><h3>Set the baseline</h3><p>Open the <b>Dashboard</b> and choose the cooling strategy and site you are starting from, or select <b>Try an example</b>.</p></li>
          <li><h3>Set the simulation</h3><p>Switch to the <b>Simulation</b> tab and choose the design you want to test. Drag the sliders to fine-tune it. The <b>Executive summary</b>, <b>Simulation results</b> and <b>Flowchart</b> update as you go. Select any box in the flowchart for details.</p></li>
          <li><h3>Read the decision</h3><p><b>Recommendation &amp; delivery</b> turns the result into a decision memo, with who owns each workstream and how long each takes.</p></li>
        </ol>
      </div>
      <div className="card gap">
        <h2>Read full analysis</h2><p className="sub">The code and tests, how each result is calculated, and a related project.</p>
        <div className="doc-links">
          <a href={REPO} target="_blank" rel="noopener"><b><span className="t">GitHub</span>&#8288;<span className="arr" aria-hidden="true">↗</span></b><span className="d">Code, tests, the Excel workbook and the full methodology</span></a>
          <a href="#method" onClick={(e) => { e.preventDefault(); onSelect('method') }}><b><span className="t">Methodology &amp; sources</span>&#8288;<span className="arr" aria-hidden="true">→</span></b><span className="d">How each result is calculated, its limits and its sources</span></a>
          <a href={RELATED} target="_blank" rel="noopener"><b><span className="t">Related project: Grid Operations &amp; Battery Dispatch</span>&#8288;<span className="arr" aria-hidden="true">↗</span></b><span className="d">This project sizes a data center’s own power, water and heat; that one asks whether California’s grid can host the new load</span></a>
        </div>
      </div>
      <div className="page-nav"><span /><button className="btn primary" onClick={onOpen}>Open the dashboard <span className="arr" aria-hidden="true">→</span></button></div>
    </>
  )
}

const OPTIONS = [
  ['air', '1. Air cooling', 'The reference point', 'Cannot cool AI training racks (about 80 kW) without spreading them out'],
  ['rdhx', '2. Rear-door heat exchangers', null, 'Little headroom as rack power keeps rising'],
  ['d2c', '3. Direct-to-chip liquid cooling', null, 'Needs a facility water loop, coolant distribution units and liquid-ready servers; 15% to 30% of heat still goes to air'],
  ['imm', '4. Immersion cooling', null, 'Less mature to operate: servicing, fluid handling and hardware warranties'],
]

export function Recommendation() {
  const air = R.air, d2c = R.d2c, imm = R.imm
  const effect = (r) => <>{mw(r.total)}, PUE {r.pue.toFixed(2)}, {gal(r.water)} a year</>
  const vsAir = (r) => <>{mw(air.total - r.total)} and {gal(air.water - r.water)} less than air; {(r.reusedShare * 100).toFixed(0)}% of heat reused</>
  return (
    <>
      <div className="page-head"><h2 className="page-title">Recommendation &amp; delivery<Info text="A one-page decision memo for a data center developer, then what implementing it would take: owners, timelines and dependencies." /></h2></div>
      <div className="card memo">
        <h3><Icon name="memo" />Decision memo</h3>
        <dl className="memo-dl">
          <dt>Decision</dt><dd>Which cooling strategy and heat rejection method should a new 100 MW AI training campus in California be designed around?</dd>
          <dt>Problem</dt><dd>Air cooling needs {mw(air.total)} and {gal(air.water)} of water a year to run 100 MW of computing. AI training racks run at about 80 kW, beyond what air handles well. The choice is made at design and is costly to change later.</dd>
          <dt>Goals</dt><dd>The lowest overhead power (PUE), water (WUE) and carbon for the same computing; cooling that supports AI rack densities; heat reuse where there is a buyer.</dd>
          <dt>Non-goals</dt><dd>Cost and payback, equipment sizing, permitting and embodied carbon. Those follow once the design basis is agreed.</dd>
        </dl>
        <h3 className="gap-sm"><Icon name="options" />Options</h3>
        <p className="sub">Each option at the base conditions: AI training in San Jose, 99.99% reliability, evaporative tower.</p>
        <div className="table-scroll"><table className="options">
          <thead><tr><th>Option</th><th>Effect in the model</th><th>Rack density</th><th>Main risk</th></tr></thead>
          <tbody>
            {OPTIONS.map(([k, name, note, risk]) => (
              <tr key={k}><th>{name}</th><td>{effect(R[k])}{k === 'air' ? '. ' + note : <><br />{vsAir(R[k])}</>}</td><td>{STRATEGIES[k].table.density}</td><td>{risk}</td></tr>
            ))}
            <tr><th>5. Dry cooler instead of an evaporative tower</th><td>With direct-to-chip: water {gal(d2c.water)} → {gal(DRY.water)} a year; {mw(DRY.total - d2c.total)} more power, PUE {d2c.pue.toFixed(2)} → {DRY.pue.toFixed(2)}</td><td>Any</td><td>Uses the most power on the hottest afternoons, when the grid is tightest</td></tr>
          </tbody>
        </table></div>
        <div className="rec">
          <h3><Icon name="recommend" />Recommendation</h3>
          <p>{hi('Design around direct-to-chip liquid cooling with an adiabatic dry cooler, and line up a buyer for the heat.')} Direct-to-chip cools AI training racks with widely supplied hardware. Against air cooling, the pair uses {mw(air.total - DRY.total)} less power and {pct(DRY.water, air.water)} less water ({gal(air.water)} → {gal(DRY.water)} a year). Immersion saves a further {mw(d2c.total - imm.total, 0)} but is less mature to operate: pilot it in one hall rather than design the campus around it. Where water is plentiful and power is tight, keep the evaporative tower and save {mw(DRY.total - d2c.total)}.</p>
        </div>
        <h3 className="gap-sm"><Icon name="risk" />What to watch</h3>
        <ul className="list">
          <li><b>Part load.</b> PUE is calculated at full design load. At lower utilization the overheads weigh more, so check annual energy against the operating plan.</li>
          <li><b>The hottest days.</b> A dry cooler draws the most power on hot afternoons. Size the utility connection for that peak, not the annual average the model shows.</li>
          <li><b>A buyer for the heat.</b> Without one, reuse is zero: direct-to-chip WUE rises from {d2c.wue.toFixed(2)} to {NO_REUSE.wue.toFixed(2)} L/kWh, and water from {gal(d2c.water)} to {gal(NO_REUSE.water)} a year with an evaporative tower.</li>
          <li><b>Rising rack power.</b> Each GPU generation raises rack density. The share of heat captured by liquid sets how much air cooling is still needed.</li>
        </ul>
      </div>
      <div className="card gap">
        <h3><Icon name="owners" />What it would take</h3>
        <p className="sub">Who owns each workstream, what it involves, and what it depends on. Timelines are typical ranges, not project-specific.</p>
        <div className="table-scroll"><table className="owners">
          <thead><tr><th>Workstream</th><th>Owner</th><th>What it involves</th><th>Time</th><th>Dependencies</th></tr></thead>
          <tbody>
            <tr><th>Cooling design basis</th><td>Design and engineering lead; IT hardware team</td><td>Facility water loop temperatures, coolant distribution units, liquid-ready server specifications</td><td>Design phase, 6 to 12 months</td><td>Server vendor roadmaps; rack density forecast</td></tr>
            <tr><th>Heat rejection and water</th><td>Facilities lead; local water utility</td><td>Dry cooler or tower selection, makeup water supply, water permits</td><td>6 to 18 months</td><td>Water availability; climate zone; hot-day power peak</td></tr>
            <tr><th>Power and grid connection</th><td>Energy and procurement team; electric utility</td><td>Connection sized to total facility power ({mw(DRY.total, 0)} rather than {mw(air.total, 0)}); solar and storage contracts for the renewable share</td><td>2 to 5 years</td><td>Utility capacity and interconnection queue; power purchase market</td></tr>
            <tr><th>Heat reuse</th><td>Sustainability lead; heat buyer (district energy, campus or industry)</td><td>Heat supply agreement, piping, heat pumps if a higher temperature is needed</td><td>2 to 4 years</td><td>A buyer nearby; permits; heat demand through the year</td></tr>
            <tr><th>Operations readiness</th><td>Data center operations; IT hardware team</td><td>Leak detection, coolant quality, maintenance procedures, warranty terms</td><td>Before commissioning</td><td>Vendor support; staff training</td></tr>
          </tbody>
        </table></div>
      </div>
    </>
  )
}
