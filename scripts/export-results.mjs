// Writes the dashboard model's base-case results and reference tables to validation/js_results.json,
// so validation/test_workbook.py can compare them with the Excel workbook.
import { writeFileSync } from 'node:fs'
import { MIXES, REJECTION, SITE_DEFAULTS, TIERS, WORKLOADS, ZONES, compute, withStrategy } from '../src/lib/model.js'

const r = compute(withStrategy(SITE_DEFAULTS, 'd2c'))
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]))
const out = {
  scenario: r.scenario,
  results: {
    ...pick(r, ['total', 'pue', 'wue', 'nonIt', 'cooling', 'upsIn', 'ats', 'lvIn', 'grid', 'solar', 'battery', 'energy', 'water', 'evaporated', 'blowdown', 'carbon', 'reused', 'rejected']),
    ...Object.fromEntries(Object.entries(r.loss).map(([k, v]) => ['loss_' + k, v])),
    it_energy_mwh: 100 * r.work.util * 8760,
  },
  tables: { ZONES, WORKLOADS, TIERS, REJECTION, MIXES },
}
writeFileSync(new URL('../validation/js_results.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
console.log('Wrote validation/js_results.json')
