# Data Center Energy & Resource Flow – Dashboard

**How much power, water and carbon does a cooling decision lock in for an AI data center?**

[![Cover image showing the dashboard's executive summary, comparing air cooling with direct-to-chip liquid cooling](docs/images/cover.png)](https://sayalilamne.com/data-center-energy-dashboard/)

**[Open the live dashboard →](https://sayalilamne.com/data-center-energy-dashboard/)**

**A design screening tool for data center developers and sustainability teams**, built on an interactive model of a 100 MW AI data center in California. Choose a baseline design and a simulation, then compare how each one moves electricity, cooling water and heat through the campus, from the utility connection down to the chips and back out. A decision memo then sets out the recommended design and what delivering it would take.

**The short answer:** for AI training in San Jose, moving from air cooling to direct-to-chip liquid cooling cuts facility power by 25 MW (18%) and cooling water by 39%, and makes 20 MW of heat available for reuse. Adding a dry cooler removes a further 94% of the water, for 1.6 MW more power.

> An illustrative steady-state model built on published industry ranges, for learning and portfolio use. It is not measured data or a site design.

**Contents:** [Business problem](#1-business-problem) · [Use case](#2-use-case) · [Methodology](#3-methodology) · [Data sources](#4-data-sources) · [Technical architecture](#5-technical-architecture) · [Results](#6-results) · [Validation](#7-validation) · [Limitations](#8-limitations) · [Live demo](#9-live-demo) · [Roadmap](#10-future-roadmap)

## 1. Business problem

US data centers used about 176 TWh in 2023, 4.4% of the country's electricity, and Lawrence Berkeley National Laboratory projects 6.7% to 12% by 2028. AI training sites are the fastest-growing part of that load.

Cooling is the largest load after the servers and the main use of water. The cooling design is chosen early, before a site is built, and then fixes the facility's power, water and carbon for years. A team choosing it needs to answer three questions:

- **Which cooling design?** How much power and water does each option use for the same computing?
- **Where?** How much does climate change the answer?
- **What trade-off?** When saving water costs power, or reusing heat needs a buyer, which matters more for this site?

## 2. Use case

| Who | Question they bring | Where to look |
|---|---|---|
| Design or engineering lead | Which cooling strategy and heat rejection method fit this workload? | Executive summary, energy and water trade-off chart |
| Sustainability lead | What do water use, carbon and heat reuse look like for each design? | Water, carbon and heat reuse charts |
| Site selection and energy team | How do climate zone and power mix change the result? | Inputs bar, carbon chart |
| Program manager | Where does the power go, and which part of the system drives the difference? | Flowchart, results table |
| Decision maker | Which design should we build, and what would it take to deliver? | Recommendation & delivery: decision memo, options, owners and timelines |

The **Overview** page states the problem, the target and the solution in one screen. **Recommendation & delivery** turns the results into a one-page decision memo: the options, the recommendation, what to watch, and who owns each workstream.

## 3. Methodology

The model starts from 100 MW of IT load and works outwards: it adds the cooling and building load, works back through each electrical stage to the utility, then follows all of that electricity out as heat.

```mermaid
flowchart LR
  A[100 MW IT load] --> B[Cooling and<br/>building load]
  A --> C[Electrical losses,<br/>stage by stage]
  B --> D[Total facility power<br/>and PUE]
  C --> D
  D --> E[Annual energy<br/>and carbon]
  D --> F[Heat: reused<br/>or rejected]
  F --> G[Water: WUE and<br/>annual gallons]
```

1. **Cooling and building load.** `IT × [(PUE floor − 1 + strategy offset) × climate × heat rejection + standby loss]`. The PUE floor comes from the workload; the climate and heat rejection factors scale it.
2. **Electrical losses.** Working back from the servers: rack PDU 1%, UPS 2% × reliability factor, low-voltage switchgear 0.2%, transformer 0.5%.
3. **PUE.** Total facility power ÷ IT power.
4. **Heat.** Every megawatt that enters leaves as heat. Reused heat is the chosen share of the heat captured by liquid; the rest is rejected outdoors.
5. **Water.** WUE = heat rejection base × climate × strategy factor, scaled by the share of heat rejected. Annual water = WUE × annual IT energy.
6. **Energy and carbon.** Total power × utilization × 8,760 hours. Carbon = grid share of that energy × 0.225 kg CO₂/kWh.

The full equations, a worked example and the differences from the workbook are in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).

## 4. Data sources

The engineering reference is [workbook/DataCenter_Flow_Model.xlsx](workbook/DataCenter_Flow_Model.xlsx). Every result in it is a live formula, and every input has a source on its Assumptions and References sheets.

| Input | Value | Basis | Source |
|---|---|---|---|
| IT load | 100 MW | Design choice | |
| Grid carbon intensity | 0.225 kg CO₂/kWh | Published | US EPA eGRID2022, California (CAMX) subregion, 497.4 lb/MWh |
| Electrical losses | 0.5%, 0.2%, 2%, 1% | Representative | Reference utility-to-rack power-flow diagram |
| PUE floor and utilization by workload | 1.10 to 1.25; 55% to 92% | Representative | ASHRAE TC 9.9; LBNL data center benchmarking |
| Climate multipliers, 6 California zones | 0.85 to 1.30 | Representative | California Energy Commission Building Climate Zones |
| Heat rejection | WUE base 0.8 (tower), 0.05 (dry cooler) | Representative | The Green Grid WUE paper; ASHRAE TC 9.9 |
| Reliability tiers | Standby 1.0% to 2.2%; UPS factor 1.05 to 1.18 | Representative | Uptime Institute Tier Standard: Topology |
| Cooling strategy PUE and WUE | Air 1.40, rear-door 1.25, direct-to-chip 1.15, immersion 1.06 | Representative | Industry ranges; see the comparison table on the dashboard |
| Heat reuse, processor mix, heat end-use split | 25% default; GPU 55%, TPU 15%… | Illustrative | My assumptions, flagged as such in the app |

## 5. Technical architecture

The model runs entirely in the browser. There is no server, and nothing a visitor enters leaves their device.

```
src/lib/model.js        Scenario model and reference tables, with no user interface code
src/lib/flow.js         Flowchart layout: boxes, lines and the value each line carries
src/components/         Navigation, inputs, charts, flowchart, and the Overview and Recommendation pages
src/App.jsx             Pages and routing
tests/                  Model and flowchart tests (Node test runner)
validation/             Cross-check against the Excel workbook (Python, pytest)
scripts/                Exports the model's results for the cross-check
workbook/               Engineering reference model in Excel
docs/                   Methodology and README images
```

**Built with** React 18 and Vite, with hand-built SVG charts and no charting library. Python, openpyxl and pytest are used for validation. GitHub Actions runs every test on each push to `main` and publishes to GitHub Pages only if they pass.

## 6. Results

All four cooling strategies under the base conditions: AI training in San Jose, 99.99% reliability, evaporative tower, 30% solar and 15% battery.

| Strategy | Total power | PUE | WUE (L/kWh) | Electricity (GWh/yr) | Water (M gal/yr) | Carbon (kt CO₂/yr) | Heat reused |
|---|---:|---:|---:|---:|---:|---:|---:|
| Air | 140.0 MW | 1.40 | 1.19 | 1,128 | 253 | 140 | 0% |
| Rear-door heat exchanger | 125.0 MW | 1.25 | 0.92 | 1,007 | 196 | 125 | 8% |
| Direct-to-chip liquid | 114.6 MW | 1.15 | 0.72 | 923 | 153 | 114 | 17% |
| Immersion | 107.3 MW | 1.07 | 0.24 | 865 | 51 | 107 | 31% |

![Simulation results comparing air cooling (crimson) with direct-to-chip cooling (blue): total power, where the extra power goes, water, heat reuse, carbon and the energy and water trade-off](docs/images/results.png)

**What the model shows:**

- **Cooling drives the difference.** Moving from air to direct-to-chip cuts cooling power from 35.5 MW to 10.3 MW. Electrical losses barely change.
- **Heat rejection matters most for water.** With direct-to-chip, swapping the evaporative tower for a dry cooler cuts water from 153 to 10 million gallons a year, and raises PUE only from 1.15 to 1.16.
- **Climate matters.** The same design in Palm Springs instead of San Jose uses about 45% more water per kWh (WUE 1.05 against 0.72).
- **Workload matters.** A mixed cloud workload has a PUE of 1.28 against 1.15 for AI training, because of its higher PUE floor.

**Recommendation** (from the decision memo on the dashboard): design around direct-to-chip liquid cooling with an adiabatic dry cooler, and line up a buyer for the heat. Against air cooling, that uses 23.8 MW less power and 96% less water (253 → 10 million gallons a year). Immersion saves a further 7 MW but is less mature to operate, so pilot it in one hall first. Every number on the Overview and Recommendation pages is computed from the model, so they cannot drift from the results.

![Flowchart tracing power from the utility to the processors, cooling water through the plant, and heat back out to reuse or rejection](docs/images/flowchart.png)

## 7. Validation

| Layer | What it does |
|---|---|
| Known answers from the workbook | In the base case, the model matches the Excel workbook on 21 results (total power, PUE, WUE, each electrical loss, power mix, annual energy, carbon, water, evaporation and blowdown) to within one part in a million |
| Physical invariants | 12,528 input combinations, every dropdown at the ends and middle of its sliders. Power, heat, supply and water must each balance; PUE must stay between 1 and 2; nothing may be negative |
| Direction of each input | More liquid cooling lowers PUE; reusing heat lowers WUE; a dry cooler saves water and costs power; hotter climates and higher reliability tiers add power |
| Flowchart | Every line joins real boxes, and the boxes balance: what flows into each one flows out, in 132 scenarios |
| Workbook cross-check (Python) | 31 checks. The workbook has no error values or missing results, its reference tables match the dashboard's exactly, and the documented heat accounting difference holds |

In total, 11 JavaScript tests and 31 Python checks run on every push. To confirm the tests have teeth, I planted bugs, such as a 0.6% transformer loss instead of 0.5%. Each planted bug failed several tests.

**What the tests cannot prove.** They confirm the code matches the workbook and obeys physics. They cannot confirm the representative input values. That is why each input is labelled published, representative or illustrative, above and in the workbook.

**One intended difference.** The workbook counts 97% of IT power as server heat and reports 28.3 MW recoverable. The dashboard balances all electricity against heat and reports 20.0 MW reused. A test pins this difference so that it stays documented. See [Dashboard and workbook](docs/METHODOLOGY.md#dashboard-and-workbook).

## 8. Limitations

- **Annual averages.** Hourly weather, load and grid carbon are not modeled, and PUE is calculated at full design load. Real sites are slightly less efficient at part load.
- **Solar and battery are energy shares, not equipment.** 30% of 923 GWh would need more than 100 MW of solar panels, so most of it would be contracted off-site. Battery power is assumed to be charged from solar, with no round-trip losses.
- **One technology in the workbook.** The workbook models direct-to-chip cooling. The other three strategies are calibrated to land on their representative values under the base conditions.
- **Illustrative splits.** Heat reuse limits, the processor mix and the split between heat uses are assumptions, and reused heat assumes there is a buyer for it.
- **No design checks.** The model does not check whether a workload's rack density suits the cooling strategy.
- **Out of scope.** Costs, construction time and embodied carbon.

## 9. Live demo

**[sayalilamne.com/data-center-energy-dashboard](https://sayalilamne.com/data-center-energy-dashboard/)**

A two-minute tour:

1. Start on **Overview** for the problem, the target and the solution, then open **Dashboard** and select **Try an example**. It compares air cooling (baseline) with direct-to-chip cooling (simulation).
2. On the **Simulation** tab, change **Heat rejection** to **Adiabatic dry cooler**. Its water drops from 153 to about 10 million gallons a year.
3. Change **Climate zone** to **Palm Springs**, then back.
4. In the **Flowchart**, highlight **Heat** and select any box for what it does and how the two scenarios compare.
5. Open **Recommendation & delivery** for the decision memo: the options, the recommendation, and who owns each workstream.

To run it on your computer (Node 22 recommended):

```bash
npm ci
npm run dev        # http://localhost:5173/data-center-energy-dashboard/
npm test           # model and flowchart tests
```

To repeat the workbook cross-check (Python 3.9 or later):

```bash
pip install -r validation/requirements.txt
npm run validate
```

## 10. Future roadmap

1. Hourly simulation with typical-year weather and CAISO hourly grid carbon
2. Part-load PUE curves, so annual energy reflects real utilization
3. Cost of each design: build cost, energy and water bills, and a payback view
4. Rack density checks for each cooling strategy
5. Other US regions and grids

---

© Sayali Lamne. Code is shared for review. Please ask before reusing the model.
