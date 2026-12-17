# Energy & Resource Flow Dashboard

Compare two cooling designs for a 100 MW AI data center in California and see how each one changes
the power, water and heat moving through the facility.

**Live demo:** https://sayalilamne.com/data-center-energy-dashboard/

## What it does

- **Inputs:** set a baseline and a simulation with dropdowns and sliders.
- **Executive summary:** PUE, WUE, electricity, water, carbon and heat reuse, with charts that compare both scenarios.
- **Flow chart:** electricity, cooling water and heat from the utility connection to the chip and back out. View the baseline, the simulation, or both overlaid. Line thickness is illustrative.
- **Reference:** cooling strategy comparison, method, limitations and sources.

This is an illustrative steady-state model, not measured data or a site design.

## Code

| File | Purpose |
|---|---|
| `src/lib/model.js` | Inputs, reference tables and all calculations |
| `src/lib/flow.js` | Flow chart boxes, lines and text |
| `src/components/` | Inputs bar, summary charts and flow chart |
| `workbook/DataCenter_Flow_Model.xlsx` | Source workbook for the direct-to-chip case |

```bash
npm install
npm run dev
```

Pushing to `main` deploys to GitHub Pages.
