// Scenario model. Formulas and reference tables mirror workbook/DataCenter_Flow_Model.xlsx
// (Inputs, Electricity Flow, Water Flow, Heat Recovery sheets). The workbook models one cooling
// delivery technology, direct-to-chip; the other three strategies are added here as an offset on
// the workbook's PUE floor and a multiplier on its WUE, set so each strategy lands on the
// comparison table at the base conditions (San Jose, AI training, 99.99%, evaporative).
//
// Heat accounting is electricity-to-heat: every MW that enters leaves as heat, so
// total electricity = heat reused + heat rejected.

export const IT_MW = 100
const HOURS = 8760
const LITERS_PER_GALLON = 3.78541
const GRID_CO2 = 0.225 // kg CO2 per kWh: EPA eGRID2022, CAMX (California) subregion, 497.4 lb/MWh
const XFMR_LOSS = 0.005
const LVSW_LOSS = 0.002
const UPS_LOSS = 0.02
const RPDU_LOSS = 0.01
const COOLING_SHARE = 0.85
export const CHIPS = { GPU: 0.55, TPU: 0.15, CPU: 0.12, ASIC: 0.08, MPU: 0.06, Fans: 0.04 }
export const REUSE_SPLIT = { ten: 0.3, hot: 0.25, abs: 0.2, tes: 0.15, ind: 0.1 }

export const STRATEGIES = {
  air: {
    name: 'Air (CRAH + economizer)', short: 'Air cooling',
    floorAdd: 0.2804, wueMult: 1.36, capture: [0, 0, 0], reuse: [0, 10, 0],
    table: { capture: '0%', pue: '~1.40', wue: '0.4–1.2', grade: '~30–40 °C', density: '10–40 kW', reuse: 'Low' },
    ref: { pue: 1.4, wue: [0.4, 1.2] },
    coldNode: 'Liquid capture at rack', fluid: 'Rack coolant loop',
  },
  rdhx: {
    name: 'Rear-door heat exchanger', short: 'Rear-door cooling',
    floorAdd: 0.115, wueMult: 1.15, capture: [60, 80, 70], reuse: [0, 25, 15],
    table: { capture: '60–80%', pue: '~1.25', wue: '0.3–0.9', grade: '~35–45 °C', density: '40–80 kW', reuse: 'Moderate' },
    ref: { pue: 1.25, wue: [0.3, 0.9] },
    coldNode: 'Rear-door coils', fluid: 'Door water loop',
  },
  d2c: {
    name: 'Direct-to-chip liquid', short: 'Direct-to-chip cooling',
    floorAdd: 0, wueMult: 1, capture: [70, 85, 80], reuse: [0, 50, 25],
    table: { capture: '70–85%', pue: '~1.15', wue: '0.2–0.7', grade: '~45–65 °C', density: '80–130 kW', reuse: 'Good' },
    ref: { pue: 1.15, wue: [0.2, 0.7] },
    coldNode: 'Cold plates', fluid: 'Secondary coolant',
  },
  imm: {
    name: 'Immersion (1/2-phase)', short: 'Immersion cooling',
    floorAdd: -0.08, wueMult: 0.4, capture: [90, 100, 95], reuse: [0, 60, 35],
    table: { capture: '90–100%', pue: '~1.06', wue: '~0–0.3', grade: '~45–60 °C', density: '100–250 kW', reuse: 'Highest' },
    ref: { pue: 1.06, wue: [0, 0.3] },
    coldNode: 'Immersion tanks', fluid: 'Dielectric fluid',
  },
}

export const ZONES = {
  cz3: { name: 'CZ3 · Oakland', wue: 0.85, cool: 0.85, freeHours: 6500 },
  cz4: { name: 'CZ4 · San Jose', wue: 0.9, cool: 0.9, freeHours: 6000 },
  cz11: { name: 'CZ11 · Red Bluff', wue: 1.05, cool: 1.1, freeHours: 4500 },
  cz12: { name: 'CZ12 · Sacramento', wue: 1, cool: 1.05, freeHours: 4800 },
  cz13: { name: 'CZ13 · Fresno', wue: 1.1, cool: 1.15, freeHours: 4300 },
  cz15: { name: 'CZ15 · Palm Springs', wue: 1.3, cool: 1.3, freeHours: 2500 },
}

export const WORKLOADS = {
  train: { name: 'AI training', rack: 80, util: 0.92, coolMult: 1.15, floor: 1.1 },
  infer: { name: 'AI inference', rack: 45, util: 0.75, coolMult: 1, floor: 1.15 },
  hpc: { name: 'High-performance computing', rack: 60, util: 0.85, coolMult: 1.08, floor: 1.12 },
  cloud: { name: 'Mixed cloud', rack: 15, util: 0.55, coolMult: 0.9, floor: 1.25 },
}

export const TIERS = {
  std: { name: 'Standard · 99.9%', standby: 0.01, ups: 1.05, config: 'N+1' },
  high: { name: 'High · 99.99%', standby: 0.015, ups: 1.1, config: '2N' },
  five: { name: 'Five nines · 99.999%', standby: 0.022, ups: 1.18, config: '2N+1' },
}

export const REJECTION = {
  evap: { name: 'Evaporative tower', wue: 0.8, pue: 1, evaporated: 0.8 },
  dry: { name: 'Adiabatic dry cooler', wue: 0.05, pue: 1.18, evaporated: 0.95 },
}

export const MIXES = {
  grid: { name: 'Mostly grid', solar: 15, battery: 5 },
  annual: { name: 'Annual renewable matching', solar: 30, battery: 15 },
  cfe: { name: '24/7 carbon-free', solar: 45, battery: 30 },
}

export const SITE_DEFAULTS = {
  strategy: null, zone: 'cz4', workload: 'train', tier: 'high', rejection: 'evap',
  solar: 30, battery: 15, capture: 0, reuse: 0,
}

export function withStrategy(scenario, strategy) {
  const s = STRATEGIES[strategy]
  return { ...scenario, strategy, capture: s.capture[2], reuse: s.reuse[2] }
}

export const mixKey = (s) =>
  Object.keys(MIXES).find((k) => MIXES[k].solar === s.solar && MIXES[k].battery === s.battery) ?? 'custom'

// Share of heat rejected in the base case (direct-to-chip, San Jose, AI training, 99.99%, evaporative):
// 20 MW reused of 114.5832 MW total (workbook 'Electricity Flow'!C37). Reused heat does not need
// evaporating, so WUE scales with this share and equals the workbook's value exactly in the base case.
const BASE_REJECTED_SHARE = 1 - 20 / 114.5832488

export function compute(s) {
  if (!s.strategy) return null
  const st = STRATEGIES[s.strategy]
  const zone = ZONES[s.zone], work = WORKLOADS[s.workload], tier = TIERS[s.tier], rej = REJECTION[s.rejection]

  const overhead = (add) => IT_MW * ((work.floor - 1 + add) * zone.cool * rej.pue + tier.standby)
  const nonIt = overhead(st.floorAdd)
  // Lighting and building loads do not depend on the cooling strategy.
  const lighting = Math.min(overhead(0) * (1 - Math.min(0.98, COOLING_SHARE * work.coolMult)), nonIt * 0.5)
  const cooling = nonIt - lighting

  const rpduIn = IT_MW / (1 - RPDU_LOSS)
  const upsIn = rpduIn / (1 - UPS_LOSS * tier.ups)
  const ats = upsIn + nonIt
  const lvIn = ats / (1 - LVSW_LOSS)
  const total = lvIn / (1 - XFMR_LOSS)
  const loss = { xfmr: total - lvIn, lvsw: lvIn - ats, ups: upsIn - rpduIn, rpdu: rpduIn - IT_MW }
  const losses = loss.xfmr + loss.lvsw + loss.ups + loss.rpdu

  const liquid = (IT_MW * s.capture) / 100
  const air = IT_MW - liquid
  const reused = ((s.strategy === 'air' ? air : liquid) * s.reuse) / 100
  const rejected = total - reused

  const wue = rej.wue * zone.wue * st.wueMult * (rejected / total / BASE_REJECTED_SHARE)
  const itMWh = IT_MW * work.util * HOURS
  const water = (wue * itMWh * 1000) / LITERS_PER_GALLON / 1e6 // million gal / yr
  const energy = (total * work.util * HOURS) / 1000 // GWh / yr
  const gridShare = (100 - s.solar - s.battery) / 100
  const carbon = energy * gridShare * GRID_CO2 // thousand t CO2 / yr

  return {
    scenario: s, strategy: st, zone, work, tier, rej,
    total, pue: total / IT_MW, it: IT_MW, nonIt, cooling, lighting, rpduIn, upsIn, ats, lvIn, loss, losses,
    grid: total * gridShare, solar: (total * s.solar) / 100, battery: (total * s.battery) / 100, gridShare,
    liquid, air, reused, rejected, reusedShare: reused / total,
    wue, water, evaporated: water * rej.evaporated, blowdown: water * (1 - rej.evaporated),
    energy, carbon,
  }
}
