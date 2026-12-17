# Energy & Resource Flow Dashboard

**How does the choice of cooling change the power, water and heat of a 100 MW AI data center?**

This interactive dashboard compares two cooling designs side by side, from the utility connection to the chip and back out as heat.

**[Open the live dashboard →](https://sayalilamne.com/data-center-energy-dashboard/)**

![Executive summary comparing direct-to-chip cooling with an air-cooled baseline](docs/images/summary.png)

## Example result

Air cooling compared with direct-to-chip liquid cooling, for AI training in San Jose with 100 MW of IT load:

| | Air cooling | Direct-to-chip | Change |
|---|---:|---:|---:|
| Facility power | 140.0 MW | 114.6 MW | −18% |
| PUE (power use effectiveness) | 1.40 | 1.15 | −18% |
| WUE (water use effectiveness) | 1.19 L/kWh | 0.72 L/kWh | −39% |
| Electricity per year | 1,128 GWh | 923 GWh | −18% |
| Cooling water per year | 253 M gal | 153 M gal | −39% |
| Carbon from grid power per year | 140 kt CO₂ | 114 kt CO₂ | −18% |
| Heat reused | 0% | 17% | +17 points |

These are modeled results, not measurements. The direct-to-chip case assumes that 25% of the captured heat finds a use nearby.

## What you can do

- **Set two scenarios.** Choose the cooling strategy, climate zone, workload, reliability, heat rejection and power mix for each one.
- **See the trade-offs.** Six key metrics and six charts update as you change the inputs.
- **Trace the flows.** Follow electricity, cooling water and heat through each stage, then select any box to see what it does.

![Charts comparing power, water, heat reuse and carbon](docs/images/results.png)

![Flowchart of electricity, water and heat through the facility](docs/images/flowchart.png)

## How the model works

The model follows one rule: **every megawatt of electricity that enters leaves as heat**, either reused or rejected outdoors.

1. Start with 100 MW at the servers.
2. Work back through each electrical stage to find the power the site must draw.
3. Add cooling power, based on workload, climate, reliability and heat rejection method.
4. Track where the heat goes, and the water needed to reject it.

See the [methodology](docs/METHODOLOGY.md) for equations, assumptions and limitations. The [Excel workbook](workbook/DataCenter_Flow_Model.xlsx) holds the direct-to-chip case with live formulas and sources.

## Run it locally

Built with React and Vite. The charts are hand-built SVG, and the moving flow is drawn on canvas, with no chart library.

```bash
npm install
npm run dev
```

| Path | What it holds |
|---|---|
| `src/lib/model.js` | Reference tables and calculations |
| `src/lib/flow.js` | Flowchart layout and descriptions |
| `src/components/` | Inputs, summary, charts and flowchart |
| `docs/` | Methodology and screenshots |
| `workbook/` | Excel model |

Every push to `main` deploys to GitHub Pages.

## Author

Sayali Lamne · [sayalilamne.com](https://sayalilamne.com/)
