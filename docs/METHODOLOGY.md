# Methodology

This is a steady-state model of a 100 MW AI data center in California. It is built for comparing designs, not for sizing equipment. The dashboard runs it from [`src/lib/model.js`](../src/lib/model.js).

## Scope

| Fixed | Adjustable |
|---|---|
| 100 MW of IT load | Cooling strategy |
| California, on the CAISO grid | Climate zone and workload |
| Electrical path from utility to chip | Reliability tier and heat rejection method |
| | Solar and battery share |
| | Heat captured by liquid and heat reused |

## Equations

**Cooling, lighting and building power**

`Non-IT power = IT × [(PUE floor − 1 + strategy offset) × climate × heat rejection + standby loss]`

**Total power.** The model starts at the servers and divides by the efficiency of each stage on the way back to the utility.

| Stage | Loss |
|---|---:|
| Rack power distribution | 1.0% |
| UPS | 2.0% × reliability factor (1.05 to 1.18) |
| Low-voltage switchgear | 0.2% |
| Utility transformer | 0.5% |

**Key metrics**

| Metric | Equation |
|---|---|
| PUE | Total facility power ÷ IT power |
| WUE | Heat rejection base × climate × strategy factor × share of heat rejected, relative to the base case |
| Annual electricity | Total power × utilization × 8,760 hours |
| Annual water | WUE × annual IT energy |
| Carbon | Grid share of electricity × 0.225 kg CO₂ per kWh (EPA eGRID2022, California CAMX subregion: 497.4 lb/MWh) |
| Heat rejected | Total power − heat reused |

## Worked example: direct-to-chip in San Jose

AI training, 99.99% reliability, evaporative tower.

1. Non-IT power: `100 × [(1.10 − 1) × 0.9 × 1.0 + 0.015]` = 10.5 MW
2. Electrical losses: 4.1 MW
3. Total: `100 + 10.5 + 4.1` = 114.6 MW, so PUE is 1.15
4. Heat: 80 MW captured by liquid, 25% reused = 20 MW reused and 94.6 MW rejected

## Cooling strategies

The workbook models direct-to-chip cooling. The other three strategies adjust it so that each one lands close to a representative value under the base conditions.

| Strategy | Liquid capture | Representative PUE | Typical WUE (L/kWh) |
|---|---:|---:|---:|
| Air | 0% | 1.40 | 0.4 to 1.2 |
| Rear-door heat exchanger | 60 to 80% | 1.25 | 0.3 to 0.9 |
| Direct-to-chip | 70 to 85% | 1.15 | 0.2 to 0.7 |
| Immersion | 90 to 100% | 1.06 | 0 to 0.3 |

Three results sit slightly outside these values. Immersion gives a PUE of 1.07, because the 99.99% reliability tier adds standby and UPS losses. Rear-door and direct-to-chip give WUEs of 0.92 and 0.72, each 0.02 above its typical range.

## Dashboard and workbook

Under the base conditions, the two agree on total power, PUE, WUE, annual electricity and annual water. They treat heat differently:

| | Dashboard | Workbook |
|---|---|---|
| Heat from servers | 100% of IT power | 97% of IT power |
| Heat that can be reused | A share of the heat captured by liquid | 25% of server heat, plus electrical losses |
| Base case result | 20.0 MW reused | 28.3 MW recoverable |

The dashboard uses the stricter version: it counts only heat captured by the cooling system and balances exactly against the electricity used.

## Limitations

- Results are annual averages. Hourly weather, load and grid carbon are not modeled.
- PUE is calculated at full design load and applied to the whole year. Real sites run slightly less efficiently at part load, so annual energy is a little optimistic.
- The strategy adjustments, heat reuse limits, processor mix (GPU 55%, TPU 15%, CPU 12%, other ASICs 8%, other parts 6%, fans 4%) and split between heat uses are illustrative assumptions.
- Solar and battery are shares of annual electricity, not equipment sizes. 30% of 923 GWh a year would need more than 100 MW of solar panels, so at this scale most of it would be contracted off-site rather than built on the campus.
- Battery power counts as carbon-free, which assumes it is charged from solar. Round-trip losses are not counted, and the battery share is an annual average rather than a dispatch profile.
- The model does not check whether a workload's rack density suits the chosen cooling strategy.
- Line thickness in the flowchart is illustrative.
- Costs, construction time and embodied carbon are outside the scope.

## Sources

- ASHRAE TC 9.9: Thermal Guidelines for Data Processing Environments, 5th edition (2021); Liquid Cooling Guidelines for Datacom Equipment Centers, 2nd edition (2014)
- Lawrence Berkeley National Laboratory: United States Data Center Energy Usage Report (2016), the source of the overhead split; 2024 update (Shehabi et al., LBNL-2001637) for context
- The Green Grid: WP#49, PUE: A Comprehensive Examination of the Metric (2012); WP#35, Water Usage Effectiveness (2011)
- Uptime Institute: Tier Standard: Topology
- US EPA: eGRID2022, CAMX subregion CO₂ output rate of 497.4 lb/MWh (released January 2024)
- California Energy Commission: Building Climate Zones
- RenewIT Project (EU FP7, project 608679): renewable energy and heat reuse in data centres (2016)

The workbook lists the source for each input on its Assumptions and References sheets.
