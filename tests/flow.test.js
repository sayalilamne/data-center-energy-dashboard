// Tests for the flowchart in src/lib/flow.js: every line connects real boxes, carries a sensible value,
// and the boxes balance (what flows in matches what flows out).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STRATEGIES, ZONES, REJECTION, SITE_DEFAULTS, compute, withStrategy } from '../src/lib/model.js'
import { EDGES, NODES, KINDS, edgeGeometry } from '../src/lib/flow.js'

const scenarios = []
for (const k in STRATEGIES) for (const zone in ZONES) for (const rejection in REJECTION)
  for (const reuse of new Set(STRATEGIES[k].reuse)) scenarios.push(compute({ ...withStrategy(SITE_DEFAULTS, k), zone, rejection, reuse }))

const PSEUDO = new Set(['chips', 'losses']) // collector lines that start from a group of boxes
const sum = (r, pred) => EDGES.filter(pred).reduce((a, e) => a + e.val(r), 0)
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${what}: ${a} vs ${b}`)

test('every line joins two boxes that exist and has a known type', () => {
  const ids = new Set()
  for (const e of EDGES) {
    assert.ok(NODES[e.from] || PSEUDO.has(e.from), `unknown source ${e.from}`)
    assert.ok(NODES[e.to], `unknown target ${e.to}`)
    assert.ok(KINDS[e.kind], `unknown type ${e.kind}`)
    assert.ok(!ids.has(e.id), `duplicate line ${e.id}`)
    ids.add(e.id)
  }
})

test('every line carries a finite, non-negative value and draws a valid path', () => {
  for (const r of scenarios) for (const e of EDGES) {
    const g = edgeGeometry(e, r)
    assert.ok(Number.isFinite(g.v) && g.v >= -1e-9, `${e.id} = ${g.v} for ${r.strategy.short}`)
    assert.ok(Number.isFinite(g.w) && g.w >= 0 && !/NaN|Infinity/.test(g.d), `${e.id} path`)
  }
})

test('every box with a value shows text for every scenario', () => {
  for (const r of scenarios) for (const [id, n] of Object.entries(NODES)) {
    const val = n[4]
    if (val) assert.equal(typeof val(r), r.liquid === 0 && id === 'cold' ? 'object' : 'string', `${id} for ${r.strategy.short}`)
  }
})

test('the boxes balance for every scenario', () => {
  for (const r of scenarios) {
    near(sum(r, (e) => e.to === 'bus'), r.total, 'sources into the main bus = total facility power')
    near(sum(r, (e) => e.from === 'ats'), r.ats, 'transfer switch outputs = its input')
    near(sum(r, (e) => e.from === 'itb'), r.upsIn, 'IT power path splits across UPS A and B')
    near(sum(r, (e) => e.to === 'psu'), r.it, 'rack PDUs deliver the IT load')
    near(sum(r, (e) => e.from === 'mobo'), r.it, 'processors and fans use the IT load')
    near(sum(r, (e) => e.from === 'chips'), r.it, 'all IT power becomes heat, to liquid or to air')
    near(sum(r, (e) => e.to === 'room' && e.kind === 'heat' && e.from !== 'losses'), r.losses + r.lighting, 'loss taps = electrical losses + lighting')
    near(sum(r, (e) => e.to === 'recov'), r.reused, 'heat into recovery = heat reused')
    near(sum(r, (e) => e.from === 'recov'), r.reused, 'heat end uses = heat reused')
    near(sum(r, (e) => e.to === 'outside'), r.rejected, 'heat rejected outdoors')
    near(sum(r, (e) => e.from === 'tower' && e.kind === 'supply' && !e.loop), r.water, 'evaporated + blowdown = water drawn')
  }
})
