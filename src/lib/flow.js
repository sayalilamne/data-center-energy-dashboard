// Flow chart geometry and content. Laid out after the reference power-flow diagram (five levels,
// electricity and cooling water run down, heat runs back up). Not a Sankey: every box has a fixed
// place, and only line thickness changes. Coordinates are in a 1500 × 1460 space.
import { CHIPS, REUSE_SPLIT } from './model.js'

export const W = 1500
export const H = 1460

export const LEVELS = [
  ['Utility level', 14, 290], ['Campus infrastructure', 290, 705], ['Facility level', 705, 1095],
  ['Data hall', 1095, 1247], ['Server', 1247, 1446],
]

export const KINDS = {
  power: { name: 'Electricity', color: '#f4a582' },
  supply: { name: 'Cooling supply + water', color: '#92c5de' },
  ret: { name: 'Return water', color: '#4393c3' },
  heat: { name: 'Heat', color: '#d6604d' },
  reject: { name: 'Heat rejected', color: '#b2182b' },
  reuse: { name: 'Heat recovered', color: '#e0ac2c' },
}

export const mw = (v) => (v < 0.005 ? '0' : v >= 9.95 ? v.toFixed(1) : v.toFixed(2)) + ' MW'
export const gal = (v) => (v >= 99.5 ? v.toFixed(0) : v.toFixed(1)) + 'M gal/yr'

// Illustrative thickness: grows steadily with the flow, with a floor so small flows stay visible.
const tMW = (v) => (v > 0.001 ? 2.4 + v * 0.18 : 0)
const tGal = (v) => (v > 0.001 ? 2.4 + v * 0.05 : 0)
const tLoop = (v) => (v > 0.001 ? 2.4 + v * 0.05 : 0)

const wet = (r) => r.liquid > 0
// TPUs are ASICs too, so the remaining custom chips are labelled 'Other ASIC'.
const CHIP_LABELS = { ASIC: 'Other ASIC', MPU: 'Other parts', Fans: 'Server fans' }

// id: x, y, width, label, value(r), description, used(r)
export const NODES = {
  solar: [200, 60, 128, 'Solar', (r) => mw(r.solar), 'Solar share of annual electricity, shown as an average. At this scale most of it would be contracted off-site; the chart joins it to the bus for simplicity.'],
  ess: [345, 60, 128, 'Battery storage', (r) => mw(r.battery), 'Battery share of annual electricity, shown as an average. Assumed to be charged from solar; round-trip losses are not modeled.'],
  grid: [490, 60, 128, 'Utility grid', (r) => mw(r.grid), 'Power from the California grid over high-voltage transmission.'],
  gen: [635, 60, 128, 'Generator', () => 'Standby · 0 MW', 'Backup only. It is sized by the reliability tier and does not run in this model.'],
  pvinv: [200, 138, 128, 'PV inverter', null, 'Converts solar DC power to AC.'],
  pcs: [345, 138, 128, 'Power conversion', null, 'Converts battery DC power to AC.'],
  hv: [490, 138, 128, 'HV transmission', null, 'High-voltage connection from the utility.'],
  genbrk: [635, 138, 128, 'Generator breaker', null, 'Open in normal operation.'],
  bus: [417, 225, 566, 'Main medium-voltage bus', (r) => mw(r.total), 'All sources combine here. This is the total facility power used for PUE.'],
  mvsw: [417, 345, 176, 'MV switchgear', null, 'Protects and switches the medium-voltage supply.'],
  xfmr: [417, 420, 176, 'Utility transformer', null, 'Steps medium voltage down to 480 V. 0.5% is lost as heat.'],
  lvsw: [417, 495, 176, 'LV switchgear', null, 'Low-voltage distribution. 0.2% is lost as heat.'],
  ats: [417, 570, 176, 'Automatic transfer switch', (r) => mw(r.ats), 'Switches between sources, then feeds IT, cooling and building loads.'],
  itb: [285, 660, 160, 'IT power path', (r) => mw(r.upsIn), 'The critical path to the servers.'],
  aux: [510, 660, 160, 'Lighting + building', (r) => mw(r.lighting), 'Lighting and auxiliary building loads. All of it becomes heat.'],
  upsA: [215, 750, 128, 'UPS A', null, 'Uninterruptible power supply. Losses scale with the reliability tier.'],
  upsB: [355, 750, 128, 'UPS B', null, 'Second UPS path, for redundancy.'],
  panA: [215, 826, 128, 'Distribution A', null, 'Distribution panels and switchboards.'],
  panB: [355, 826, 128, 'Distribution B', null, 'Distribution panels and switchboards.'],
  pduA: [215, 902, 128, 'PDU A', null, 'Power distribution units.'],
  pduB: [355, 902, 128, 'PDU B', null, 'Power distribution units.'],
  rpduA: [215, 1000, 128, 'Rack PDU A', null, 'Rack power distribution. 1% is lost as heat.'],
  rpduB: [355, 1000, 128, 'Rack PDU B', null, 'Rack power distribution. 1% is lost as heat.'],
  psu: [285, 1132, 176, 'Server power supply', (r) => mw(r.it), 'The 100 MW of IT load. Storage, network cards and memory are included in this figure.'],
  mobo: [285, 1205, 176, 'Motherboard', null, 'Delivers power to every processor.'],
  ...Object.fromEntries(Object.keys(CHIPS).map((k, i) => ['chip' + k, [160 + i * 94, 1325, 84, CHIP_LABELS[k] ?? k, () => mw(CHIPS[k] * 100),
    'Share of IT power is an illustrative AI-training mix. Every MW used here becomes heat.']])),
  water: [860, 60, 168, 'Water source', (r) => gal(r.water), 'Makeup water for heat rejection, per year.'],
  pump: [860, 495, 160, 'On-site pump', null, 'Delivers makeup water to the cooling plant.'],
  plant: [860, 660, 170, 'Cooling plant (HVAC)', (r) => mw(r.cooling), 'Electricity used by chillers, pumps and fans. It also ends up as heat.'],
  tower: [860, 750, 170, (r) => r.rej.name, null, 'Releases heat outdoors. The evaporative tower uses water; the dry cooler uses far less water but more power.'],
  chiller: [860, 826, 170, 'Chiller', null, 'Trims the supply temperature when free cooling is not enough.'],
  loop: [860, 902, 170, 'Facility water loop', null, 'Carries cooling to the racks and heat back to the plant.', wet],
  hx: [860, 978, 170, 'Heat exchanger', null, 'Separates the facility loop from the rack loop. Reusable heat is taken off here.', wet],
  cdu: [860, 1054, 170, 'Coolant distribution unit', null, 'Pumps coolant to the racks.', wet],
  fluid: [860, 1132, 170, (r) => r.strategy.fluid, null, 'The closed loop that reaches the rack.', wet],
  cold: [860, 1205, 170, (r) => r.strategy.coldNode, (r) => (wet(r) ? mw(r.liquid) + ' captured' : null), 'Where heat moves from the IT equipment into liquid.', wet],
  crah: [1205, 826, 330, 'Computer room air handlers', (r) => mw(r.air + r.losses + r.lighting), 'Air-side cooling. Removes the heat that liquid does not capture, plus electrical losses and lighting heat.'],
  hall: [1125, 930, 170, 'Server hall', (r) => mw(r.air), 'Heat from IT equipment that reaches the room air, including networking and storage.'],
  room: [1310, 930, 170, 'Support rooms', (r) => mw(r.losses + r.lighting), 'Electrical rooms, offices, control and battery rooms. They take the heat from electrical losses and lighting.'],
  outside: [1310, 750, 190, 'Rejected outdoors', (r) => mw(r.rejected), 'All heat that is not reused leaves the campus here.'],
  evap: [1225, 560, 150, 'Evaporated', (r) => gal(r.evaporated), 'Water that leaves as vapour.'],
  blow: [1225, 632, 150, 'Blowdown', (r) => gal(r.blowdown), 'Mineral-rich water drained from the loop.'],
  recov: [1221, 180, 190, 'Recovered heat', (r) => mw(r.reused), 'Heat taken from the liquid loop at a useful temperature.', (r) => r.reused > 0],
  ten: [1010, 60, 102, 'Thermal network', (r) => mw(r.reused * REUSE_SPLIT.ten), 'District heating for nearby buildings. The split is illustrative.', (r) => r.reused > 0],
  hot: [1117, 60, 102, 'Campus hot water', (r) => mw(r.reused * REUSE_SPLIT.hot), 'Preheats hot water. The split is illustrative.', (r) => r.reused > 0],
  abs: [1224, 60, 102, 'Absorption chiller', (r) => mw(r.reused * REUSE_SPLIT.abs), 'Uses heat to make cooling. The split is illustrative.', (r) => r.reused > 0],
  tes: [1331, 60, 102, 'Thermal storage', (r) => mw(r.reused * REUSE_SPLIT.tes), 'Stores heat for later. The split is illustrative.', (r) => r.reused > 0],
  ind: [1438, 60, 102, 'Industrial process', (r) => mw(r.reused * REUSE_SPLIT.ind), 'Low-temperature process heat. The split is illustrative.', (r) => r.reused > 0],
}
export const NODE_H = 46
const nx = (id) => NODES[id][0]
const top = (id) => NODES[id][1] - NODE_H / 2
const bot = (id) => NODES[id][1] + NODE_H / 2
const left = (id) => NODES[id][0] - NODES[id][2] / 2
const right = (id) => NODES[id][0] + NODES[id][2] / 2

// from, to, kind, value(r), thickness(v), points, options
export const EDGES = []
const E = (from, to, kind, val, pts, o = {}) =>
  EDGES.push({ id: from + '>' + to + kind + (o.k ?? ''), from, to, kind, val, pts, fmt: mw, t: tMW, arrow: true, ...o })
const down = (a, b, kind, val, o = {}) => E(a, b, kind, val, [[nx(b) + (o.dx ?? 0), bot(a)], [nx(b) + (o.dx ?? 0), top(b)]], o)

// Electricity
for (const [a, b, v] of [['solar', 'pvinv', 'solar'], ['ess', 'pcs', 'battery'], ['grid', 'hv', 'grid']]) {
  down(a, b, 'power', (r) => r[v])
  E(b, 'bus', 'power', (r) => r[v], [[nx(b), bot(b)], [nx(b), top('bus')]])
}
down('gen', 'genbrk', 'power', () => 0, { standby: true })
E('genbrk', 'bus', 'power', () => 0, [[nx('genbrk'), bot('genbrk')], [nx('genbrk'), top('bus')]], { standby: true })
down('bus', 'mvsw', 'power', (r) => r.total)
down('mvsw', 'xfmr', 'power', (r) => r.total)
down('xfmr', 'lvsw', 'power', (r) => r.lvIn)
down('lvsw', 'ats', 'power', (r) => r.ats)
E('ats', 'itb', 'power', (r) => r.upsIn, [[385, bot('ats')], [385, 614], [285, 614], [285, top('itb')]])
E('ats', 'aux', 'power', (r) => r.lighting, [[450, bot('ats')], [450, 614], [510, 614], [510, top('aux')]])
E('ats', 'plant', 'power', (r) => r.cooling, [[right('ats'), 570], [738, 570], [738, 660], [left('plant'), 660]])
for (const p of ['A', 'B']) {
  const x = nx('ups' + p)
  E('itb', 'ups' + p, 'power', (r) => r.upsIn / 2, [[285 + (p === 'A' ? -24 : 24), bot('itb')], [285 + (p === 'A' ? -24 : 24), 704], [x, 704], [x, top('ups' + p)]], { r: 8 })
  down('ups' + p, 'pan' + p, 'power', (r) => r.rpduIn / 2)
  down('pan' + p, 'pdu' + p, 'power', (r) => r.rpduIn / 2)
  down('pdu' + p, 'rpdu' + p, 'power', (r) => r.rpduIn / 2)
  E('rpdu' + p, 'psu', 'power', (r) => r.it / 2, [[x, bot('rpdu' + p)], [x, 1064], [285 + (p === 'A' ? -30 : 30), 1064], [285 + (p === 'A' ? -30 : 30), top('psu')]], { r: 14 })
}
down('psu', 'mobo', 'power', (r) => r.it)
for (const k in CHIPS) {
  const c = 'chip' + k
  E('mobo', c, 'power', () => CHIPS[k] * 100, [[285, bot('mobo')], [285, 1262], [nx(c), 1262], [nx(c), top(c)]], { r: 10 })
}

// Heat from equipment (thin lines): electrical losses and lighting collect and warm the support rooms
const COL = 700
const lossTap = (n, val, y = NODES[n][1], k = '') =>
  E(n, 'room', 'heat', val, [[right(n), y], [COL, y]], { k: 'tap' + k, arrow: true, note: 'Lost as heat' })
lossTap('xfmr', (r) => r.loss.xfmr)
lossTap('lvsw', (r) => r.loss.lvsw)
lossTap('aux', (r) => r.lighting)
lossTap('upsB', (r) => r.loss.ups)
lossTap('rpduB', (r) => r.loss.rpdu)
E('losses', 'room', 'heat', (r) => r.losses + r.lighting, [[COL, 420], [COL, 1434], [1340, 1434], [1340, bot('room')]], { label: 'Electrical losses + lighting → Support rooms' })

// Heat from the chips
const HY = 1388
for (const k in CHIPS) {
  const c = 'chip' + k
  E(c, 'cold', 'heat', () => CHIPS[k] * 100, [[nx(c), bot(c)], [nx(c), HY - 6]], { k: 'stub', arrow: false, label: NODES[c][3] + ' → heat' })
}
E('chips', 'cold', 'heat', (r) => r.liquid, [[130, HY], [860, HY], [860, bot('cold')]], { label: 'Servers → liquid loop' })
E('chips', 'hall', 'heat', (r) => r.air, (r) => {
  const y = r.liquid > 0 ? HY + (tMW(r.liquid) + tMW(r.air)) / 2 + 1 : HY
  return [[130, y], [1155, y], [1155, bot('hall')]]
}, { label: 'Servers → room air' })

// Liquid loop: supply down on the left, heat up in the middle, return up on the right
const chain = ['tower', 'chiller', 'loop', 'hx', 'cdu', 'fluid', 'cold']
chain.slice(1).forEach((b, i) => {
  const a = chain[i]
  const v = i < 1 ? (r) => r.rejected - r.cooling : i === 1 || i === 2 ? (r) => (r.liquid > 0 ? r.liquid - r.reused : 0) : (r) => r.liquid
  const flow = i < 1 ? (r) => 100 + r.losses + r.lighting : (r) => r.liquid
  E(a, b, 'supply', flow, [[810, bot(a)], [810, top(b)]], { t: tLoop, fmt: () => 'Cool supply', loop: true })
  E(b, a, 'heat', v, [[860, top(b)], [860, bot(a)]])
  E(b, a, 'ret', flow, [[910, top(b)], [910, bot(a)]], { t: tLoop, fmt: () => 'Warm return', loop: true })
})

// Water
E('water', 'pump', 'supply', (r) => r.water, [[860, bot('water')], [860, top('pump')]], { t: tGal, fmt: gal })
E('pump', 'plant', 'supply', (r) => r.water, [[860, bot('pump')], [860, top('plant')]], { t: tGal, fmt: gal })
E('plant', 'tower', 'supply', (r) => r.water, [[835, bot('plant')], [835, top('tower')]], { t: tGal, fmt: gal })
E('plant', 'tower', 'heat', (r) => r.cooling, [[890, bot('plant')], [890, top('tower')]], { k: 'h' })
E('tower', 'evap', 'supply', (r) => r.evaporated, [[right('tower'), 734], [1055, 734], [1055, 560], [left('evap'), 560]], { t: tGal, fmt: gal })
E('tower', 'blow', 'supply', (r) => r.blowdown, [[1055, 700], [1055, 632], [left('blow'), 632]], { t: tGal, fmt: gal, r: 8 })

// Air side
E('chiller', 'crah', 'supply', (r) => r.air + r.losses + r.lighting, [[right('chiller'), 812], [left('crah'), 812]], { t: tLoop, fmt: () => 'Cool supply', loop: true })
E('crah', 'chiller', 'heat', (r) => r.air + r.losses + r.lighting - (r.liquid > 0 ? 0 : r.reused), [[left('crah'), 834], [right('chiller'), 834]])
E('crah', 'hall', 'supply', (r) => r.air, [[1090, bot('crah')], [1090, top('hall')]], { t: tLoop, fmt: () => 'Cool air', loop: true })
E('hall', 'crah', 'heat', (r) => r.air, [[1150, top('hall')], [1150, bot('crah')]])
E('crah', 'room', 'supply', (r) => r.losses + r.lighting, [[1280, bot('crah')], [1280, top('room')]], { t: tLoop, fmt: () => 'Cool air', loop: true })
E('room', 'crah', 'heat', (r) => r.losses + r.lighting, [[1340, top('room')], [1340, bot('crah')]])

// Heat outcomes
E('tower', 'outside', 'reject', (r) => r.rejected, [[right('tower'), 760], [left('outside'), 760]])
E('hx', 'recov', 'reuse', (r) => (r.liquid > 0 ? r.reused : 0), [[right('hx'), 978], [988, 978], [988, 180], [left('recov'), 180]])
E('crah', 'recov', 'reuse', (r) => (r.liquid > 0 ? 0 : r.reused), [[1042, 803], [1042, 788], [988, 788], [988, 180], [left('recov'), 180]], { r: 6, k: 'air' })
for (const k in REUSE_SPLIT) {
  E('recov', k, 'reuse', (r) => r.reused * REUSE_SPLIT[k], [[1221, top('recov')], [1221, 122], [nx(k), 122], [nx(k), bot(k)]], { r: 10 })
}

export const nodeLabel = (id, r) => {
  const l = NODES[id]?.[3]
  return typeof l === 'function' ? (r ? l(r) : id === 'tower' ? 'Heat rejection' : id === 'fluid' ? 'Rack loop' : 'Liquid capture') : l
}

// Polyline with rounded corners. `trim` shortens the end so the arrowhead tip lands on the box.
export function pathOf(pts, radius = 22, trim = 0) {
  const p = pts.filter((q, i) => i === 0 || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 0.5).map((q) => [...q])
  const n = p.length
  const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l] }
  const [ex, ey] = dir(p[n - 2], p[n - 1])
  const tip = p[n - 1]
  if (trim) p[n - 1] = [tip[0] - ex * trim, tip[1] - ey * trim]
  let d = `M${p[0][0]},${p[0][1]}`
  for (let i = 1; i < n - 1; i++) {
    const [ax, ay, la] = dir(p[i], p[i - 1]), [bx, by, lb] = dir(p[i], p[i + 1])
    const r = Math.min(radius, la / 2, lb / 2)
    d += `L${p[i][0] + ax * r},${p[i][1] + ay * r}Q${p[i][0]},${p[i][1]} ${p[i][0] + bx * r},${p[i][1] + by * r}`
  }
  return { d: d + `L${p[n - 1][0]},${p[n - 1][1]}`, tip, dir: [ex, ey] }
}

export function edgeGeometry(e, r) {
  const v = r ? e.val(r) : 0
  const w = e.t(v)
  const pts = typeof e.pts === 'function' ? e.pts(r ?? { liquid: 1, air: 0 }) : e.pts
  const head = e.arrow ? Math.min(15, 6 + w * 0.5) : 0
  const g = pathOf(pts, Math.max(e.r ?? 22, Math.min(w * 0.6, 22)), head ? head - 1 : 0)
  const half = w / 2 + 3 + w * 0.12
  const [dx, dy] = g.dir, [x, y] = g.tip
  const arrow = head ? `M${x},${y}L${x - dx * head - dy * half},${y - dy * head + dx * half}L${x - dx * head + dy * half},${y - dy * head - dx * half}Z` : null
  return { v, w, d: g.d, arrow, y0: pts[0][1] }
}
