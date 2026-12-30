# FileSure · Company Stories

**Filings in. A clear, honest company story out.**

A first-time visitor should understand what happened to a company in about a minute: the year-by-year story, how revenue and profit moved, and every problem hidden in the raw filings — including how it was handled.

**Live page:** https://sneha-krishnamurthy3.github.io/FileSure/  
(No sign-in. Works on a phone and a laptop. GitHub Pages serves the production build from the `gh-pages` branch; `main` holds the source and the walkthrough video.)

**Walkthrough video (6 min 34 s, 1080p):** [Watch the video](https://sneha-krishnamurthy3.github.io/FileSure/watch.html) · [Direct MP4](https://sneha-krishnamurthy3.github.io/FileSure/walkthrough.mp4)

**AI chat share links:** [Readable transcript](https://github.com/sneha-krishnamurthy3/FileSure/blob/main/ai-chats/2026-12-28-filesure-opencode-chat.md) · [Complete trace with every tool call](https://github.com/sneha-krishnamurthy3/FileSure/blob/main/ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md)

![Desktop hero](docs/screenshots/desktop-hero.png)

<p align="center">
  <img src="docs/screenshots/mobile-hero.png" width="320" alt="Company Stories on a 390px phone screen" />
</p>

---

## The 60-second version

- **The story first.** The hero states the whole story in two sentences — *“Revenue doubled in five years. Profit grew just 24%.”* — then four key figures, then the company record.
- **Year by year.** Every financial year gets a plain-English card: what happened, the numbers, and the director or charge events behind it. A year with no audited financials stays visible and blank.
- **The money.** Two custom SVG bar charts (revenue and net profit), a “growth gap” callout, and an accessible data table. Missing years are drawn as gaps, not zeros. Restated and corrected figures are labelled.
- **The problems we found.** Eight planted issues in the demo are detected by code, not hardcoded cards. Each finding shows the evidence, what was done, and why it matters:
  - **Adjusted (5):** duplicate filing, unit mislabel, wrong period label, prior-year restatement, net-profit arithmetic error.
  - **Flagged for review (2):** missing financial year, conflicting director appointment date.
  - **Compliance note (1):** a late AOC-4 with an additional fee.
- **The filing trail.** Every raw record, including the duplicate that was excluded, with expandable payloads. The download button returns the **original JSON, untouched**.
- **It accepts other packs.** Load your own JSON (processed only in the browser), or try five built-in test packs from the dialog: clean, empty, wrong shape, malformed JSON, and a 24-year / 99-filing long pack.

### Try the edge cases directly

Open **Load JSON** in the header, or use a direct link:

| URL | What it shows |
|---|---|
| `/` | Demo: Kaveri Cold Chain, 21 raw filings, 8 findings |
| `/?pack=clean` | Clean company (4 years, 11 filings) → zero findings |
| `/?pack=empty` | Valid pack with a company but no filings → empty state |
| `/?pack=wrong` | Valid JSON, wrong structure → field-by-field errors |
| `/?pack=malformed` | Broken JSON → line/column message and technical details |
| `/?pack=large` | 24 years, 99 filings, very long names → batched lists, collapsed early years |

You can also upload any file from those samples, an empty file, or a file larger than 5 MB from the dialog; each has a friendly state.

---

## What the demo company contains

**Kaveri Cold Chain Private Limited** is a made-up company (Coimbatore, cold storage and refrigerated logistics). The story: revenue roughly doubles, profit does not keep up, and the net margin narrows from 9.3% to 5.7%.

| Year | Revenue | Net profit | Net margin | What the reader sees |
|---|---:|---:|---:|---|
| FY 2019-20 | ₹42.6 cr | ₹3.95 cr | 9.3% | Starting point; working-capital charge created |
| FY 2020-21 | ₹36.9 cr | ₹2.41 cr | 6.5% | Covid-year dip; **units mislabelled** (×1,000 corrected) |
| FY 2021-22 | — | — | — | **No AOC-4 on file**; left blank, not estimated; charge satisfied, director ceased |
| FY 2022-23 | ₹61.8 cr | ₹5.32 cr | 8.6% | **Net profit recomputed** from PBT − tax; **filed 40 days late** |
| FY 2023-24 | ₹77.85 cr | ₹5.49 cr | 7.1% | **Restated** by FY25 filing; **duplicate AOC-4 removed**; **director date conflict**; term-loan charge |
| FY 2024-25 | ₹86.1 cr | ₹4.91 cr | 5.7% | **Period label corrected** (label said 2023-24, period ended 31 Mar 2025) |

The complete truth table — filing IDs, raw evidence and expected handling — is in [`docs/known-issues.md`](docs/known-issues.md). The tests assert all eight findings, and a clean fixture must produce zero.

> Every built-in company, CIN, SRN and figure is synthetic. Nothing here is financial, legal or tax advice, and the page does not verify MCA records.

---

## How it works

```text
public/data/filings.json  (raw pack, downloaded untouched)
        │
        ▼
parseJsonText → validatePack           friendly errors for empty / wrong / invalid input
        │
        ▼
analyzePack
  1. remove exact duplicates           → DUPLICATE_FILING
  2. same SRN with different content   → CONFLICTING_FILINGS
  3. canonical financial year by date  → PERIOD_LABEL_MISMATCH
  4. convert stated units, find scale  → UNIT_MISLABEL
  5. recompute net profit from PBT−tax → ARITHMETIC_ERROR
  6. choose one AOC-4 per year         → MULTIPLE_FINANCIAL_STATEMENTS
  7. apply later restated comparatives → RESTATEMENT
  8. find gaps between AOC-4 years     → MISSING_FINANCIAL_YEAR
  9. compare DIR-12 dates with returns → DIRECTOR_DATE_CONFLICT
 10. check AGM + 30/60-day deadlines   → LATE_FILING
        │
        ▼
buildStoryModel: corrected annual series → headline, summary, KPIs, growth gap, year cards
        │
        ▼
React sections (hero, timeline, charts, findings, filing trail)
```

**Why this shape**

- **Static SPA (Vite + React + TypeScript, strict).** No backend, no database, no secrets, no sign-in. It deploys anywhere, including a GitHub Pages project URL (`base: './'`). Files loaded by the reader never leave the browser.
- **A pure, tested domain layer.** `src/domain/` has no React or DOM code. Rules are independent functions that return typed findings with evidence. Add a filing pack and the UI renders it; no finding IDs or demo company text are hardcoded in components.
- **Corrections only when the filings let us recompute.** If figures can be recomputed (units, arithmetic, restatement, label), we adjust and disclose. If they conflict (director dates) or are absent (missing year), we flag and leave a gap. Nothing is silently changed or filled in.
- **The download is always raw.** `rawText` is held as loaded and served back as a Blob. Uploaded files are downloaded with their original file name.
- **Charts draw at measured pixel size.** No stretched viewBox text, no chart library. Axis tick steps are chosen in a small pure module (`src/domain/axis.ts`) and unit-tested. Negative profit, loss years, gaps and 24-year series are handled.
- **Mobile is a first-class layout.** Cards, charts and findings reflow; tables become cards; tap targets are at least 38–50px; the year rail scrolls horizontally and keeps the selected year in view; there is no horizontal page overflow at 360px.

**Repository map**

```text
ai-chats/                  verbatim OpenCode chat exports (readable + full trace)
docs/
  data-dictionary.md       pack format and rules for dates, units, deadlines
  known-issues.md          the eight planted problems and expected ground truth
  build-log.md             process + real AI mistakes and fixes
  decisions.md             product/engineering decisions and trade-offs
  evidence/                before/after screenshot for the chart-axis fix
  screenshots/             desktop and mobile reference screenshots
public/
  data/filings.json        demo pack
  samples/                 clean, empty, wrong, malformed, large packs
scripts/
  generate-data.mjs        reproducible synthetic data generator (including planted issues)
  export-chat.mjs          verbatim OpenCode session → Markdown
  qa.mjs                   Playwright browser QA (edge packs, upload/download, responsive)
  a11y-check.mjs           axe-core scan
src/
  domain/                  validation, normalisation, rules, story, formatting, axis ticks
  components/              page sections, charts, states, upload dialog
  App.tsx                  load / error / empty / ready states, download, URL sync
tests/                     44 Vitest tests across demo, clean, edge cases, validation, axis
```

---

## Run it locally

Requires Node 20+ (built and tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 44 unit tests
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm run generate   # rebuild synthetic data and samples
```

Optional local checks (system Chrome required; set `CHROME_PATH` if Chrome is elsewhere):

```bash
npm run qa:browser   # Playwright end-to-end checks against the dev/preview server
npm run qa:a11y      # axe-core scan of main views and the dialog
npm run export:chat  # regenerate ai-chats/ from this OpenCode session
```

`qa:browser` and `qa:a11y` use the system Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe` by default; set `CHROME_PATH` if yours is elsewhere. `qa:browser` reads `BASE_URL` (default `http://127.0.0.1:5173/`). `export:chat` uses the OpenCode executable under `%APPDATA%/npm`; set `OPENCODE_BIN` if needed.

**Verification performed**

- 44 Vitest tests: demo findings and corrected values, exact finding count, clean pack zero findings, large pack, single-year pack, loss-making year, no-financials pack, malformed/wrong-shape/empty validation, formatting and axis ticks.
- Browser QA: desktop 1440px, mobile 390px and small 360px — filters, chart-to-timeline selection, show-more lists, data table, all five sample packs, dialog Escape, empty/oversized upload, download byte-for-byte equality. All checks pass.
- axe-core (WCAG 2 A/AA + best-practice tags) across nine views (desktop, mobile, clean, empty, wrong, malformed, large, dialog desktop/mobile): **0 violations**.
- Lighthouse against the live GitHub Pages URL: **Performance 98 · Accessibility 100 · Best Practices 96 · SEO 100** (LCP 1.9 s, CLS 0, TBT 0 ms on that run; performance varies with network).
- Manual visual review at each breakpoint. Five issues were found this way and fixed (axis labels, selected year chip, broken checklist layout, clean-pack footnote, misleading wrong-type message); they are recorded in the build log.

---

## AI usage and steering

**Tool used:** OpenCode (agent `build`, model `opencode-go/deepseek-v4.1-flash`) in this project directory. No other AI chat tools were used, and there were no earlier chats for this task.

**How the work was directed**

1. **Plan before code.** The first prompt asked for a complete plan tied to the assessment weights, and explicitly asked not to start building yet. That produced the product shape, dataset design, architecture, AI protocol and 3-hour schedule.
2. **Repo details, then execution.** The second prompt gave the empty public GitHub repository and confirmed no earlier chats.
3. **Small reversible steps.** Data schema → generator → rules and tests → UI → visual QA → accessibility → export. Each step was verified before the next one.
4. **Independent checks, not trust.** Unit tests, a browser QA script, axe-core and screenshots were used to challenge the first output. Where the first output was wrong, the fix went into the source or a guard test — never into hiding the problem.

**Where to read the chats**

- [`ai-chats/2026-12-28-filesure-opencode-chat.md`](ai-chats/2026-12-28-filesure-opencode-chat.md) — readable in-order transcript: every user message and assistant reply verbatim, plus a one-line note of tools used in each turn.
- [`ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md`](ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md) — the complete trace with every tool call, input and result. Hidden model reasoning is not shown in the chat interface and is omitted from both files. A note at the top of each file explains the conversion; `scripts/export-chat.mjs` generates both from OpenCode's raw `session export`.

**A real AI mistake, and how it was fixed**

The first chart build showed the profit axis as **0, 2, 3, 5, 6**. The ticks were really 0, 1.5, 3, 4.5, 6, but the formatting code rounded them to zero decimals. It was caught in the first desktop screenshot review — not by a unit test — because a profit axis that goes 3 → 5 → 6 is visibly wrong to a reader.

Fix: moved tick selection into `src/domain/axis.ts`, choose the number of intervals (from 4, 5, 3, 6, 8) that gives a clean step in the displayed unit, and derive decimal places from the exact step. The axis now reads 0, 1.5, 3, 4.5, 6, and seven regression tests in `tests/axis.test.ts` guard it. Before/after evidence: [`docs/evidence/axis-ticks-before.png`](docs/evidence/axis-ticks-before.png) · [`docs/evidence/axis-ticks-after.png`](docs/evidence/axis-ticks-after.png).

Three more real issues caught during QA are listed in [`docs/build-log.md`](docs/build-log.md): the selected year chip was off-screen on phones, inline field names broke into vertical letters in the error-state checklist, and the clean-pack hero claimed figures were “corrected and restated” when nothing had been changed.

---

## Limits and what I would do next

- **No MCA verification.** This is a reader for a supplied JSON pack, not a lookup or filing-verification service. SRNs and documents are not checked against the registry.
- **Synthetic truth.** The eight findings are planted deliberately; real filing packs will contain messier, more varied problems. The rule set is a considered starting point, not an exhaustive audit.
- **Detection is heuristic where it must be.** A unit mislabel is inferred from scale against neighbouring years, so it is described as evidence to review, not as a legal finding.
- **Upload limits.** Uploads are capped at 5 MB and parsed/rendered on the main thread (no web worker). Lists render in batches and early year cards collapse, which keeps the 99-filing sample smooth, but an arbitrarily large pack would need virtualization.
- **Next.** PDF/document links from real filings, editable assumptions for the reader, a saved/shareable story link, server-side validation at scale, and more rule coverage (paid-up vs authorised capital, charge status, related-party patterns).

---

## Disclaimer

Built as an independent take-home concept for FileSure. FileSure is a product of FileSure India Private Limited; this is not an official FileSure page. All company names, CINs, SRNs, figures and events in the built-in demo and samples are invented. Nothing on the page is financial, legal or tax advice.
