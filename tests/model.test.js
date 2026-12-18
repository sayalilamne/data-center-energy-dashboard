// Tests for the scenario model in src/lib/model.js. Run with `npm test` (Node's built-in test runner).
// Four layers: known answers from the Excel workbook, the published example, physical invariants over
// every combination of inputs, and the direction each input should move the results.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CHIPS, MIXES, REJECTION, REUSE_SPLIT, SITE_DEFAULTS, STRATEGIES, TIERS, WORKLOADS, ZONES, compute, withStrategy } from '../src/lib/model.js'

const run = (strategy, patch = {}) => compute({ ...withStrategy(SITE_DEFAULTS, strategy), ...patch })
const near = (actual, expected, tol, what) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: got ${actual}, expected ${expected} ± ${tol}`)

// Every combination of the dropdown inputs, each at the ends and default of its sliders.
function* everyScenario() {
  for (const strategy in STRATEGIES) for (const zone in ZONES) for (const workload in WORKLOADS)
    for (const tier in TIERS) for (const rejection in REJECTION) {
      const st = STRATEGIES[strategy]
      for (const capture of new Set(st.capture)) for (const reuse of new Set(st.reuse))
        for (const [solar, battery] of [[0, 0], [30, 15], [60, 40]])
          yield { strategy, zone, workload, tier, rejection, capture, reuse, solar, battery }
    }
}

test('no cooling strategy chosen gives no result', () => {
  assert.equal(compute(SITE_DEFAULTS), null)
})

test('base case matches the Excel workbook (direct-to-chip, San Jose, AI training, 99.99%, evaporative)', () => {
  const r = run('d2c')
  // Values are the workbook's cached results: 'Electricity Flow', 'Cooling Flow' and 'Water Flow' sheets.
  near(r.total, 114.5832488, 1e-6, 'total facility power, MW (Electricity Flow C37)')
  near(r.pue, 1.145832488, 1e-8, 'PUE (Electricity Flow C38)')
  near(r.wue, 0.72, 1e-9, 'WUE, L/kWh (Electricity Flow C7)')
  near(r.nonIt, 10.5, 1e-9, 'non-IT load, MW (Electricity Flow C12)')
  near(r.cooling, 10.26375, 1e-9, 'cooling plant load, MW (Cooling Flow C6)')
  near(r.upsIn, 103.2823119, 1e-6, 'UPS input, MW (Electricity Flow C28)')
  near(r.loss.ups, 2.2722109, 1e-6, 'UPS loss, MW (Electricity Flow C29)')
  near(r.loss.rpdu, 1.0101010, 1e-6, 'rack PDU loss, MW (Electricity Flow C24)')
  near(r.loss.lvsw, 0.2280207, 1e-6, 'LV switchgear loss, MW (Electricity Flow C34)')
  near(r.loss.xfmr, 0.5729162, 1e-6, 'transformer loss, MW (Electricity Flow C36)')
  near(r.grid, 63.0207868, 1e-6, 'grid supply, MW (Electricity Flow C41)')
  near(r.solar, 34.3749746, 1e-6, 'solar supply, MW (Electricity Flow C42)')
  near(r.battery, 17.1874873, 1e-6, 'battery supply, MW (Electricity Flow C43)')
  near(r.energy, 923.4493186, 1e-6, 'annual electricity, GWh (Electricity Flow C48)')
  near(r.water, 153.2891814, 1e-6, 'annual water, million gallons (Water Flow C11)')
  near(r.evaporated, 122.6313451, 1e-6, 'evaporated, million gallons (Water Flow C15)')
  near(r.blowdown, 30.6578363, 1e-6, 'blowdown, million gallons (Water Flow C16)')
  // Workbook carbon intensity C52 is 0.12375 kg/kWh (55% grid x 0.225).
  near(r.carbon, 923.4493186 * 0.12375, 1e-6, 'carbon, thousand tonnes CO2')
})

test('the example in the README is reproduced', () => {
  const air = run('air'), d2c = run('d2c')
  const row = (r) => [r.total.toFixed(1), r.pue.toFixed(2), r.wue.toFixed(2), r.energy.toFixed(0), r.water.toFixed(0), r.carbon.toFixed(0), (r.reusedShare * 100).toFixed(0)]
  assert.deepEqual(row(air), ['140.0', '1.40', '1.19', '1128', '253', '140', '0'])
  assert.deepEqual(row(d2c), ['114.6', '1.15', '0.72', '923', '153', '114', '17'])
  assert.equal(((d2c.total - air.total) / air.total * 100).toFixed(0), '-18')
  assert.equal(((d2c.water - air.water) / air.water * 100).toFixed(0), '-39')
})

test('each strategy lands on its published representative PUE and WUE range at base conditions', () => {
  // Documented exceptions (docs/METHODOLOGY.md): immersion PUE is 1.07 because the 99.99% tier adds
  // standby and UPS losses; rear-door and direct-to-chip WUE sit 0.02 above their typical range.
  const pueTol = { air: 0.005, rdhx: 0.005, d2c: 0.005, imm: 0.015 }
  for (const [k, st] of Object.entries(STRATEGIES)) {
    const r = run(k)
    near(r.pue, st.ref.pue, pueTol[k], `${k} PUE`)
    assert.ok(r.wue >= st.ref.wue[0] && r.wue <= st.ref.wue[1] + 0.02, `${k} WUE ${r.wue} outside ${st.ref.wue} (+0.02)`)
  }
})

test('reference tables are internally consistent', () => {
  near(Object.values(CHIPS).reduce((a, b) => a + b), 1, 1e-12, 'IT hardware shares')
  near(Object.values(REUSE_SPLIT).reduce((a, b) => a + b), 1, 1e-12, 'heat end-use shares')
  for (const [k, st] of Object.entries(STRATEGIES)) {
    assert.ok(st.capture[0] <= st.capture[2] && st.capture[2] <= st.capture[1], `${k} default capture inside its range`)
    assert.ok(st.reuse[0] <= st.reuse[2] && st.reuse[2] <= st.reuse[1], `${k} default reuse inside its range`)
  }
  for (const m of Object.values(MIXES)) assert.ok(m.solar + m.battery <= 100)
})

test('physical invariants hold for every combination of inputs', () => {
  let n = 0
  for (const s of everyScenario()) {
    const r = compute(s), at = JSON.stringify(s), eps = 1e-9 * r.total
    n++
    for (const [k, v] of Object.entries(r)) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${k} = ${v} at ${at}`)
    // Energy: what enters the site is IT load + cooling and building load + conversion losses, and all of it leaves as heat.
    near(r.total, r.it + r.nonIt + r.losses, eps, `power balance at ${at}`)
    near(r.total, r.reused + r.rejected, eps, `heat balance at ${at}`)
    near(r.nonIt, r.cooling + r.lighting, eps, `non-IT split at ${at}`)
    near(r.grid + r.solar + r.battery, r.total, eps, `supply balance at ${at}`)
    near(r.liquid + r.air, r.it, eps, `liquid + air heat at ${at}`)
    assert.ok(r.pue > 1 && r.pue < 2, `PUE ${r.pue} at ${at}`)
    assert.ok(r.cooling > 0, `cooling > 0 at ${at}`)
    assert.ok(r.reused <= (s.strategy === 'air' ? r.air : r.liquid) + eps, `reused heat within the captured heat at ${at}`)
    // Water: WUE x IT energy, then split into evaporated and blowdown.
    near(r.water, (r.wue * 100 * r.work.util * 8760 * 1000) / 3.78541 / 1e6, 1e-9 * r.water + 1e-12, `water at ${at}`)
    near(r.evaporated + r.blowdown, r.water, 1e-9 * r.water + 1e-12, `water split at ${at}`)
    // Annual energy and carbon.
    near(r.energy, (r.total * r.work.util * 8760) / 1000, 1e-9 * r.energy, `energy at ${at}`)
    near(r.carbon, r.energy * ((100 - s.solar - s.battery) / 100) * 0.225, 1e-9 * r.energy, `carbon at ${at}`)
  }
  assert.equal(n, 12528) // 4 strategies x 6 zones x 4 workloads x 3 tiers x 2 heat rejection methods x slider settings
})

test('inputs move the results in the expected direction', () => {
  for (const zone in ZONES) for (const workload in WORKLOADS) for (const tier in TIERS) for (const rejection in REJECTION) {
    const site = { zone, workload, tier, rejection }, at = JSON.stringify(site)
    // More liquid cooling, lower PUE.
    const pue = ['air', 'rdhx', 'd2c', 'imm'].map((k) => run(k, site).pue)
    assert.ok(pue.every((v, i) => i === 0 || v < pue[i - 1]), `PUE falls from air to immersion at ${at}`)
    // Reusing more heat means less to evaporate.
    const low = run('d2c', { ...site, reuse: 0 }), high = run('d2c', { ...site, reuse: 50 })
    assert.ok(high.reused > low.reused && high.wue < low.wue && high.total === low.total, `heat reuse at ${at}`)
    // More solar and battery, less grid carbon.
    assert.ok(run('d2c', { ...site, solar: 45, battery: 30 }).carbon < run('d2c', { ...site, solar: 15, battery: 5 }).carbon, `power mix at ${at}`)
  }
  for (const k in STRATEGIES) {
    const evap = run(k), dry = run(k, { rejection: 'dry' })
    assert.ok(dry.wue < evap.wue && dry.pue > evap.pue, `${k}: a dry cooler saves water and costs power`)
    const tiers = ['std', 'high', 'five'].map((tier) => run(k, { tier }).pue)
    assert.ok(tiers[0] < tiers[1] && tiers[1] < tiers[2], `${k}: higher reliability tiers add losses`)
    const zones = Object.entries(ZONES).sort((a, b) => a[1].cool - b[1].cool).map(([zone]) => run(k, { zone }))
    assert.ok(zones.every((r, i) => i === 0 || r.pue >= zones[i - 1].pue), `${k}: hotter climates need more cooling power`)
  }
})
