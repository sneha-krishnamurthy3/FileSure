# Planted problems and expected ground truth

The demo pack [`public/data/filings.json`](../public/data/filings.json) is synthetic and deliberately contains **eight** problems. None of them is labelled inside the JSON. This file is the answer key for reviewers; the page never reads it — the rules in `src/domain/analyze.ts` detect everything from the filing data.

**Expected total on the demo:** 8 findings — 5 Adjusted, 2 Flagged for review, 1 Compliance note — in the order below (chronological by financial year, then rule type).

| # | Code | FY | Kind | Key filing(s) | What is hidden in the raw pack | What the page does | Ground truth used in the story |
|---:|---|---|---|---|---|---|---|
| 1 | `UNIT_MISLABEL` | FY 2020-21 | Adjusted | `FIL-006` (AOC-4) | `unit` is `"INR"`, but revenue is entered as `369000` (₹3.69 lakh) and the whole filing is actually in thousands. Neighbours are ₹42.6 cr (FY20) and ₹61.8 cr (FY23). | Detects the implausible scale, applies **×1,000** to all money fields **and the FY20 comparative in the same filing**, and discloses the inference. | FY21 revenue **₹36.9 cr**, net profit **₹2.41 cr**, margin **6.5%**. No false restatement of FY20. |
| 2 | `MISSING_FINANCIAL_YEAR` | FY 2021-22 | Flagged | no AOC-4; `FIL-008` CHG-4, `FIL-009` DIR-12, `FIL-010` MGT-7A exist | No AOC-4 with figures exists for FY 2021-22, although filings exist before and after. | Leaves the year blank in charts, table, KPIs and growth calculations. Adds a dashed year card, a gap event and a finding. | FY22 has **no** revenue/profit values; chart column is `null`; FY23 has no year-on-year comparison. |
| 3 | `ARITHMETIC_ERROR` | FY 2022-23 | Adjusted | `FIL-014` (AOC-4) | Reported `netProfit` is `51,800,000` (₹5.18 cr). PBT `71,200,000` − tax `18,000,000` = `53,200,000`. Revenue + other income − expenses = PBT, so the lines above tie. | Recomputes net profit from PBT − tax and discloses both figures. This happens **before** restatement checks, so the FY24 comparative (₹5.32 cr) matches. | FY23 net profit **₹5.32 cr**, margin **8.6%** (not 8.4%); raw filing remains ₹5.18 cr. |
| 4 | `LATE_FILING` | FY 2022-23 | Compliance | `FIL-014` (AOC-4) | AGM 29 Sep 2023; AOC-4 due 29 Oct 2023; filed 8 Dec 2023 = **40 days late**; `additionalFee` is ₹4,000. | Keeps the filing, tags it late in the trail, and explains the deadline as a compliance signal. | Late by **40 days**, additional fee **₹4,000**. No other filing in the pack is late. |
| 5 | `DUPLICATE_FILING` | FY 2023-24 | Adjusted | `FIL-016` kept, `FIL-017` excluded | Two records with identical content and the same SRN `AA2410220`, differing only in internal `id`. | Keeps the first, counts the year once, tags `FIL-017` “Duplicate — excluded”, and keeps it visible in the raw trail and raw JSON. | **21** raw records → **20** used; **1** duplicate excluded; AOC-4 counted once. |
| 6 | `RESTATEMENT` | FY 2023-24 | Adjusted | `FIL-020` (FY25 AOC-4) restating `FIL-016` (FY24 AOC-4) | FY25 comparative: revenue ₹77.85 cr vs originally reported ₹78.4 cr; net profit ₹5.49 cr vs ₹5.62 cr (also total income, total expenses, PBT and tax differ). | Uses the restated FY24 comparative in the headline series, marks FY24 “Restated”, and shows first-reported vs restated values. Original raw filing is unchanged. | FY24 **revenue ₹77.85 cr**, **net profit ₹5.49 cr**, **margin 7.1%**; originals kept in evidence (₹78.4 cr, ₹5.62 cr). |
| 7 | `DIRECTOR_DATE_CONFLICT` | FY 2023-24 | Flagged | `FIL-011` DIR-12, `FIL-018` MGT-7; `FIL-013` and `FIL-021` agree with DIR-12 | DIR-12 says Meera Raghavan appointed effective **15 Jun 2023**. MGT-7 for FY 2023-24 lists **1 Apr 2022**. MGT-7A FY23 and MGT-7 FY25 agree with the DIR-12. | Does **not** choose a date. Flags the conflict, tags the conflicting return, marks the appointment timeline event “verify”, and avoids any tenure calculation. | One conflict finding; evidence includes DIR-12, the conflicting FY24 return, and the later agreeing return. |
| 8 | `PERIOD_LABEL_MISMATCH` | FY 2024-25 | Adjusted | `FIL-020` (AOC-4) | `periodLabel` says `"FY 2023-24"`, but `periodEnd` is `2025-03-31` and the filing is for FY 2024-25. | Places the filing in FY 2024-25 by period-end date and corrects the display label; the raw filing keeps its label. | FY25 remains a separate year; FY25 revenue **₹86.1 cr**, net profit **₹4.91 cr**, margin **5.7%**. |

## Expected story numbers after handling

| Metric | Value |
|---|---|
| Headline | “Revenue doubled in five years. Profit grew just 24%.” |
| First / latest AOC-4 year | FY 2019-20 → FY 2024-25 (5-year span; interior FY 2021-22 missing) |
| Revenue FY20 → FY25 | ₹42.6 cr → ₹86.1 cr = **+102.11%** (CAGR **15.11%**) |
| Net profit FY20 → FY25 | ₹3.95 cr → ₹4.91 cr = **+24.30%** (CAGR **4.45%**) |
| Net margin FY20 → FY25 | 9.27% → 5.70% = **−3.57 pp** |
| Growth gap | Revenue +102% vs net profit +24% since FY20 |
| Chart series | 6 columns; FY22 is `null`; FY24 carries `restated: true`; FY25 carries `labelCorrected: true`; FY21 carries `unitCorrected: true`; FY23 carries `netProfitCorrected: true` |

## Expected clean-pack behaviour

[`public/samples/clean.json`](../public/samples/clean.json) (Malabar Spice Trading, 11 filings, FY22–FY25) must produce **0 findings** and the story headline “Revenue grew 76% in three years. Profit more than doubled.” The long pack (`public/samples/large.json`, 99 filings, 24 years) must also produce **0 findings**.

## Automated coverage

| Test file | What it locks down |
|---|---|
| `tests/demo.test.ts` | Exact eight codes in order; counts 5/2/1; per-finding evidence; duplicate/unit/period/restatement/arithmetic/director/late handling; story numbers; KPI and gap text; year headlines and narratives; chart series; conflicting-SRN fallback |
| `tests/clean.test.ts` | Zero false positives; four-year story; KPIs; year cards; charge event |
| `tests/edge.test.ts` | 24-year long pack clean; single-year pack has no fake trend/CAGR; loss-making year; filings without financials |
| `tests/validation.test.ts` | Empty file, malformed JSON line/column, wrong-shape field paths, impossible dates, missing `periodEnd`, negative fee, valid clean text, empty pack |
| `tests/axis.test.ts` | Regression for the chart axis bug (0–6 axis shows 0, 1.5, 3, 4.5, 6), other ranges, negative domain, flat domain |
