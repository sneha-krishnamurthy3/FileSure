# Filing pack data dictionary

A **filing pack** is a single JSON object with a company record and a list of filings. The demo file is [`public/data/filings.json`](../public/data/filings.json); five more examples live in [`public/samples/`](../public/samples).

The validator accepts extra or missing optional fields. Invalid JSON or a structurally wrong pack is rejected before analysis; missing or contradictory *values inside a valid filing* are handled as findings, not as errors.

## Top level

| Field | Type | Required | Notes |
|---|---|---|---|
| `company` | object | yes | See below. |
| `filings` | array | yes | May be empty (the page then shows the empty state). |
| `meta` | object | no | `schemaVersion`, `title`, `generatedAt`, `disclaimer`; descriptive only. |

## `company`

| Field | Type | Required | Used for |
|---|---|---|---|
| `name` | string, non-blank | yes | Page title, company record, download context |
| `cin` | string | no | Company record, hero meta |
| `llpin` | string | no | Company record, hero meta |
| `status` | string | no | Status pill, company record |
| `incorporatedOn` | `YYYY-MM-DD` | no | Company record, hero meta |
| `industry` | string | no | Company record, hero meta |
| `registeredOffice` | string | no | Company record |
| `authorisedCapital` | number (₹) | no | Company record |
| `paidUpCapital` | number (₹) | no | Company record |
| `directors` | array of `{ name, din, designation?, appointedOn? }` | no | Current board shown on the company record |

## `filings[]`

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string, non-blank | yes | Internal record ID (e.g. `FIL-016`). Not an MCA identifier. |
| `srn` | string, non-blank | yes | Used for duplicate/conflict checks and evidence. |
| `form` | string, non-blank | yes | `AOC-4` (financials), `MGT-7` / `MGT-7A` (annual return), `DIR-12`, `CHG-1`, `CHG-4`, `ADT-1`, `DPT-3`, etc. Prefix matching is case-insensitive. |
| `filedAt` | `YYYY-MM-DD` | yes | Date filed; must be a real calendar date. |
| `periodLabel` | string | no | As-filed label, e.g. `FY 2023-24`. Compared with `periodEnd`; mismatch is flagged and corrected. |
| `periodEnd` | `YYYY-MM-DD` | required when `financials` is present | Canonical source of the financial year: 1 Apr – 31 Mar. |
| `agmDate` | `YYYY-MM-DD` | no | Used to compute the AOC-4 / MGT-7 deadline: AGM + 30 days for AOC-4, + 60 days for MGT-7 / MGT-7A. |
| `status` | string | no | Display only. |
| `normalFee` | number ≥ 0 (₹) | no | Shown in filing trail. |
| `additionalFee` | number ≥ 0 (₹) | no | Shown in filing trail and late-filing finding. |
| `summary` | string | no | Plain-language description shown in the filing trail. |
| `financials` | object | no | See below; only `AOC-4` records with financials enter the money story. |
| `annualReturn` | `{ directors: [{ name, din, designation?, appointedOn? }] }` | no | Used for director date checks. |
| `directorChange` | object | no | See below. |
| `charge` | object | no | See below. |

### `financials`

All money fields are numbers in the unit named by `unit`. `null` means **not reported** and is never treated as zero. Every figure except `unit` is optional.

| Field | Meaning |
|---|---|
| `unit` | `INR`, `INR_THOUSAND` (×1,000) or `INR_LAKH` (×100,000) |
| `revenueFromOperations` | Revenue from the main business |
| `otherIncome` | Other income |
| `totalIncome` | Revenue + other income |
| `totalExpenses` | Total expenses |
| `profitBeforeTax` | Profit before tax (PBT) |
| `taxExpense` | Tax expense |
| `netProfit` | Net profit after tax |
| `financeCosts` | Finance costs (used as context in the story) |
| `comparatives` | `null` or an object with the same eight money fields plus `periodEnd`: the prior-year figures restated in this filing |

### `directorChange`

| Field | Values |
|---|---|
| `directorName` | string |
| `din` | string |
| `changeType` | `appointment`, `cessation` or `other` |
| `effectiveDate` | `YYYY-MM-DD` |
| `designation` | optional string |

Appointment dates on `DIR-12` are compared with `appointedOn` in `MGT-7` / `MGT-7A` for the same DIN. Disagreement is a **flagged** finding; the page does not pick a date.

### `charge`

| Field | Values |
|---|---|
| `chargeId` | string |
| `holderName` | string |
| `amount` | number (₹) or `null` |
| `chargeType` | `creation`, `modification` or `satisfaction` |
| `effectiveDate` | `YYYY-MM-DD` |

Charges and director changes become timeline events in the financial year containing their effective date.

## Rules the engine applies

### Financial year

- Indian financial year runs **1 April – 31 March**. A date in Jan–Mar belongs to the year that started the previous April (e.g. `2025-03-31` → FY 2024-25).
- For financial statements, `periodEnd` is authoritative. If `periodLabel` disagrees (or cannot be parsed), that is a `PERIOD_LABEL_MISMATCH` finding and the label is corrected for analysis.
- Timeline placement for events without a `periodEnd`: director changes use `effectiveDate`; charges use `effectiveDate`; other filings use `filedAt`.

### Money and units

- First, stated units are converted to rupees (`INR_THOUSAND` ×1,000, `INR_LAKH` ×100,000).
- Then each AOC-4 year is checked against up to two nearest AOC-4 years with revenue. If revenue is more than 20× away from the midpoint, candidate scale factors (×1,000 or ×100,000, or the inverse) are tested. If a factor puts revenue within 0.2×–5× of the midpoint, the filing is flagged `UNIT_MISLABEL` and all of its figures **and its comparative column** are rescaled. The finding says it was inferred from scale.
- Net profit is recomputed when `profitBeforeTax − taxExpense` differs from reported `netProfit` by more than ₹2. A later comparative that already agrees with the recomputed figure is not counted as a restatement.

### Restatement

- A later AOC-4 filing that carries a comparative for an earlier year is compared with the earlier year's authoritative figures (after duplicate removal, unit correction and arithmetic correction).
- If any field differs by more than ₹2, the later comparative becomes the headline figure for that earlier year, which is marked **Restated**. The first-reported and restated values are both kept in evidence.
- Rule order matters: arithmetic corrections are applied before comparisons, so the FY 2022-23 error corrected to ₹5.32 crore is not mistaken for a restatement when FY 2023-24 uses ₹5.32 crore as its comparative.

### Duplicates and conflicts

- **Exact duplicate:** two or more records with identical business content (everything except `id` and `srn`). The first copy is kept; the others are tagged `Duplicate — excluded` in the filing trail and counted once.
- **Same SRN, different content:** flagged `CONFLICTING_FILINGS`; both records stay visible and are not merged.
- **Different AOC-4s for the same canonical year:** the latest `filedAt` is used; earlier ones are tagged as superseded.

### Missing years

- Missing years are interior gaps between the earliest and latest AOC-4 years that carry figures. They become a `MISSING_FINANCIAL_YEAR` finding, a blank column in charts, a dashed year card, and a row in the data table. Nothing is interpolated.
- If a pack has filings but no AOC-4 with figures, one `NO_FINANCIAL_STATEMENTS` finding is raised and the money section explains why there is no chart.
- Annual filings outside the AOC-4 range (earlier or later years) still appear in the timeline for their events, without a missing-year finding.

### Deadlines

- AOC-4: due 30 days after `agmDate`.
- MGT-7 / MGT-7A: due 60 days after `agmDate`.
- If `filedAt` is later than the due date, a `LATE_FILING` compliance finding is raised with days late and any additional fee. Late filing does not change figures.

### What is not checked

Not every possible corporate-law issue is modelled. In particular: paid-up vs authorised capital, charge amounts/status reconciliation, auditor appointment validity, and statutory fee schedules are not independently verified. See “Limits” in the README.

## Sample packs

| File | Company | Filings | Purpose |
|---|---|---:|---|
| `public/data/filings.json` | Kaveri Cold Chain Private Limited | 21 raw (20 used) | Demo with eight planted findings |
| `public/samples/clean.json` | Malabar Spice Trading Private Limited | 11 | Four tidy years; zero findings |
| `public/samples/empty.json` | Sundaram Logistics Private Limited | 0 | Empty state |
| `public/samples/wrong.json` | Broken Shape Components Private Limited | 2 (invalid) | Field-level validation errors |
| `public/samples/malformed.json` | Syntax Error Textiles Private Limited | — | Broken JSON (trailing comma) |
| `public/samples/large.json` | Shri Venkateshwara Sundaram Precision Engineering and Cold Logistics Private Limited | 99 | 24 years, long names, batched rendering |

`npm run generate` rebuilds all of these from [`scripts/generate-data.mjs`](../scripts/generate-data.mjs).
