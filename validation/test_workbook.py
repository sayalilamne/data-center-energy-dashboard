"""Cross-checks the dashboard model (src/lib/model.js) against the Excel workbook.

The workbook is the engineering reference: every number is a live formula with a source on its
Assumptions sheet. The dashboard re-implements it in JavaScript and adds three more cooling strategies.
These tests read the workbook's calculated values directly and confirm that:

1. the workbook itself is healthy (no error values, every formula has a result, every name resolves);
2. its reference tables match the dashboard's tables exactly;
3. in the base case the two give the same results;
4. the documented difference in heat accounting is still what the docs say it is.

Run:  npm run validate   (exports the JavaScript results, then runs pytest)
"""
import json
from pathlib import Path

import pytest
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "workbook" / "DataCenter_Flow_Model.xlsx"
JS = json.loads((Path(__file__).parent / "js_results.json").read_text())
REL = 1e-6


@pytest.fixture(scope="module")
def formulas():
    return load_workbook(BOOK)


@pytest.fixture(scope="module")
def values():
    return load_workbook(BOOK, data_only=True)


def cell(values, ref):
    sheet, addr = ref.rsplit("!", 1)
    return values[sheet.strip("'")][addr].value


def close(a, b, rel=REL):
    return abs(a - b) <= rel * max(1.0, abs(a), abs(b))


# ---------------------------------------------------------------- 1. workbook health
def test_every_formula_has_a_calculated_value_and_no_errors(formulas, values):
    missing, errors = [], []
    for ws in formulas.worksheets:
        for row in ws.iter_rows():
            for c in row:
                v = values[ws.title][c.coordinate].value
                if isinstance(c.value, str) and c.value.startswith("="):
                    if v is None:
                        missing.append(f"{ws.title}!{c.coordinate}")
                if isinstance(v, str) and v.startswith("#"):
                    errors.append(f"{ws.title}!{c.coordinate} = {v}")
    assert not missing, f"formulas without a calculated value: {missing[:10]}"
    assert not errors, f"error values: {errors[:10]}"


def test_every_named_range_points_to_a_value(formulas, values):
    broken = []
    for name, d in formulas.defined_names.items():
        for sheet, addr in d.destinations:
            if values[sheet][addr.replace("$", "")].value is None:
                broken.append(name)
    assert not broken, f"named ranges pointing at empty cells: {broken}"


def test_power_mix_adds_to_100_percent(values):
    assert close(cell(values, "Inputs!C24"), 1.0)


# ---------------------------------------------------------------- 2. reference tables
def rows(values, first, last, cols):
    ws = values["Inputs"]
    return [[ws[f"{c}{r}"].value for c in cols] for r in range(first, last + 1)]


def test_climate_zone_table_matches(values):
    book = rows(values, 36, 41, "DEF")  # free-cooling hours, WUE multiplier, cooling multiplier
    js = [[z["freeHours"], z["wue"], z["cool"]] for z in JS["tables"]["ZONES"].values()]
    assert book == js


def test_workload_table_matches(values):
    book = rows(values, 45, 48, "BCDE")  # rack density, utilization, cooling multiplier, PUE floor
    js = [[w["rack"], w["util"], w["coolMult"], w["floor"]] for w in JS["tables"]["WORKLOADS"].values()]
    assert book == js


def test_reliability_tier_table_matches(values):
    book = rows(values, 52, 54, "BCD")  # standby loss, UPS configuration, UPS overhead factor
    js = [[t["standby"], t["config"], t["ups"]] for t in JS["tables"]["TIERS"].values()]
    assert book == js


def test_heat_rejection_table_matches(values):
    book = rows(values, 64, 65, "BC")  # WUE base, PUE factor
    js = [[m["wue"], m["pue"]] for m in JS["tables"]["REJECTION"].values()]
    assert book == js


def test_power_mix_table_matches(values):
    book = [[round(s * 100), round(b * 100)] for s, b in rows(values, 58, 60, "CD")]
    js = [[m["solar"], m["battery"]] for m in JS["tables"]["MIXES"].values()]
    assert book == js


# ---------------------------------------------------------------- 3. base-case results
BASE_CASE = [
    ("total", "'Electricity Flow'!C37", 1),
    ("pue", "'Electricity Flow'!C38", 1),
    ("wue", "'Electricity Flow'!C7", 1),
    ("nonIt", "'Electricity Flow'!C12", 1),
    ("cooling", "'Cooling Flow'!C6", 1),
    ("upsIn", "'Electricity Flow'!C28", 1),
    ("ats", "'Electricity Flow'!C32", 1),
    ("lvIn", "'Electricity Flow'!C33", 1),
    ("loss_rpdu", "'Electricity Flow'!C24", 1),
    ("loss_ups", "'Electricity Flow'!C29", 1),
    ("loss_lvsw", "'Electricity Flow'!C34", 1),
    ("loss_xfmr", "'Electricity Flow'!C36", 1),
    ("grid", "'Electricity Flow'!C41", 1),
    ("solar", "'Electricity Flow'!C42", 1),
    ("battery", "'Electricity Flow'!C43", 1),
    ("energy", "'Electricity Flow'!C48", 1e-3),  # MWh in the workbook, GWh in the dashboard
    ("it_energy_mwh", "'Electricity Flow'!C49", 1),
    ("water", "'Water Flow'!C11", 1e-6),  # gallons in the workbook, million gallons in the dashboard
    ("evaporated", "'Water Flow'!C15", 1e-6),
    ("blowdown", "'Water Flow'!C16", 1e-6),
]


def test_base_case_inputs_are_the_workbook_inputs(values):
    s = JS["scenario"]
    assert (s["zone"], s["workload"], s["tier"], s["rejection"], s["strategy"]) == ("cz4", "train", "high", "evap", "d2c")
    assert cell(values, "Inputs!C11") == "CZ4 San Jose"
    assert cell(values, "Inputs!C12") == "AI Training"
    assert cell(values, "Inputs!C13") == "High (99.99%)"
    assert cell(values, "Inputs!C15") == "Closed-loop Evaporative Cooling"
    assert cell(values, "Inputs!C16") == "Direct-to-Chip Liquid Cooling"
    assert (round(cell(values, "Inputs!C21") * 100), round(cell(values, "Inputs!C22") * 100)) == (s["solar"], s["battery"])


@pytest.mark.parametrize("key,ref,scale", BASE_CASE, ids=[b[0] for b in BASE_CASE])
def test_base_case_matches(values, key, ref, scale):
    book, js = cell(values, ref) * scale, JS["results"][key]
    assert close(book, js), f"{key}: workbook {book} vs dashboard {js}"


def test_carbon_matches(values):
    intensity = cell(values, "'Electricity Flow'!C52")  # kg CO2 per kWh of facility electricity
    book = cell(values, "'Electricity Flow'!C48") * intensity / 1000  # thousand tonnes
    assert close(book, JS["results"]["carbon"])


# ---------------------------------------------------------------- 4. documented differences
def test_heat_accounting_difference_is_as_documented(values):
    """docs/METHODOLOGY.md: the workbook counts 97% of IT power as server heat and reports 28.3 MW
    recoverable; the dashboard balances all electricity against heat and reports 20.0 MW reused."""
    assert close(cell(values, "'Heat Recovery'!C6"), 97.0)
    assert round(cell(values, "'Heat Recovery'!C16"), 1) == 28.3
    assert round(JS["results"]["reused"], 1) == 20.0
    assert close(JS["results"]["reused"] + JS["results"]["rejected"], JS["results"]["total"])
