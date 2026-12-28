# Build log

A short, honest record of how the project was built, what was checked, and where the first output was wrong.

**Tool:** OpenCode (agent `build`, model `opencode-go/deepseek-v4.1-flash`). No other AI tools were used.  
**Human prompts in the session:** two — (1) the FileSure brief plus a request for a complete plan before building; (2) the empty GitHub repository link and confirmation that there were no earlier chats.  
**Verbatim chats:** [`ai-chats/2026-12-28-filesure-opencode-chat.md`](../ai-chats/2026-12-28-filesure-opencode-chat.md) (readable) and [`ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md`](../ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md) (complete tool trace).

The work was deliberately staged: plan → data and truth table → rules with tests → UI → browser QA → accessibility → docs and export. Checks were run after each stage instead of accepting the first output.

---

## 1. Plan before code

- The first reply produced a plan tied to the five assessment areas (AI steering 35, architecture 20, functionality 20, presentation 15, design 10), a synthetic company concept, eight planted issue types, a client-side pipeline, a 3-hour schedule and a submission checklist.
- No code was written in that turn. The workspace was empty; that was checked first.
- The plan's two strategic requirements that shaped the build: **data quality is a first-class section**, and **JSON upload is needed so empty/wrong/long inputs are real states rather than claims**.

## 2. Data and engine

- Designed **Kaveri Cold Chain Private Limited** (FY 2019-20 → FY 2024-25) with coherent figures for the intended story: revenue doubles, profit grows by about a quarter, margin narrows.
- Wrote `scripts/generate-data.mjs` to emit the raw pack and separate test packs. The generator includes comments marking the eight planted problems; the generated JSON contains no labels.
- Built the domain pipeline in `src/domain/` and tests alongside it.
- **Ordering decision made explicit in code and tests:** de-duplicate → canonical year → stated units and scale correction → arithmetic correction → restatement detection. This matters because:
  - the FY21 unit correction must also scale the FY20 comparative *inside the same filing*, or FY20 would be falsely flagged as restated;
  - FY23 net profit must be recomputed to ₹5.32 cr before FY24's comparative is compared, or the arithmetic fix would be double-counted as a restatement.
- First test run: **30 passed, 7 failed**. Most failures were copy or test assumptions, not broken analysis:
  - Headlines said “in 5 years” / “in 3 years”; the copy was changed to spell out small numbers (“in five years”, “in three years”) and the tests were updated.
  - One validation test assumed the AOC-4 was at `filings[0]`; the fixture is sorted by filed date, so the test was corrected to look up the actual index rather than hardcode 0. (A real assertion in that turn: the app reports `filings[2].periodEnd`, which matches the index in the file.)
  - A malformed-JSON test expected the snippet on the line with `filedAt`, but the parser correctly points at the trailing-comma error line. The test was corrected to assert the actual caret line.
- After fixes: **37 passing** at that stage.

## 3. UI build

- Built the page as small components on top of the pure report object: hero, year timeline, SVG column charts, growth-gap card, findings, filing trail, modal, empty/error/loading states.
- Wrote custom CSS (no UI framework) with locally bundled Fraunces and Manrope fonts.
- Three test packs were added beyond the brief's minimum so “empty, wrong, very long” could be exercised visibly: empty, wrong-shape, malformed JSON, plus a 24-year / 99-filing long pack.
- Build and type-check passed; first browser launch had no console errors and no horizontal overflow at 1440px or 390px.

## 4. Real mistakes caught during QA

These are the actual failures from this build, not reconstructed examples.

### 4.1 Profit chart axis read 0, 2, 3, 5, 6

(Also one of five issues found during screenshot review — see 4.2–4.6.)

- **How it was noticed:** the first desktop screenshot of the money section showed the net-profit axis labelled `0, 2, 3, 5, 6`. The ticks were really 0, 1.5, 3, 4.5, 6; the axis formatting code dropped all decimals whenever the step was at least 1 in the displayed unit, so 1.5 rounded to 2 and 4.5 rounded to 5.
- **Why it mattered:** a reader would see uneven gridlines on a financial chart and lose trust in every other number. An automated pass would not have caught this; it came from looking at the screenshot.
- **Fix:** moved axis selection into `src/domain/axis.ts`. The chart now chooses a tick count from 4, 5, 3, 6 or 8 that gives a clean step in the displayed unit, and computes decimal places from the exact step.
- **Guard:** added `tests/axis.test.ts` (7 tests) covering the 0–6 crore regression, 0–100 crore, 0–5 crore, 0–2.5 crore, lakh units, negative domains and a flat domain. All 44 tests pass.
- **Evidence:** [`docs/evidence/axis-ticks-before.png`](evidence/axis-ticks-before.png) → [`docs/evidence/axis-ticks-after.png`](evidence/axis-ticks-after.png).

### 4.2 The selected year chip was off-screen on phones

- **How it was noticed:** the 390px screenshot of the year-by-year section showed the rail starting at FY20 while the selected chip was FY25, clipped off the right edge. The page defaulted to the latest year, so the active selection was invisible on first load.
- **Fix:** `YearSection` now scrolls the year rail horizontally to centre the selected chip. It scrolls the rail element only, not the page, so changing a year from a chart click does not jump the viewport vertically.
- **Guard:** browser QA checks that the selected chip's rectangle is inside the rail at 1440px, 390px and 360px.

### 4.3 Error-state checklist broke inline field names into vertical letters

- **How it was noticed:** the desktop screenshot of the “wrong shape” state showed `id`, `srn`, `form`, `filedAt` and `financials` stacked one or two characters wide in the help card. The list items used `display: flex`; each inline `<code>` element and text run became a separate flex item that shrank inside the narrow aside.
- **Fix:** changed the checklist item to a block with left padding and positioned the check icon absolutely. Inline code now flows inside the sentence.
- **Also added:** `white-space: nowrap` on inline code in that checklist so short field names do not split.

### 4.4 Clean pack claimed figures were corrected

- **How it was noticed:** when reviewing the clean sample screenshot (Malabar Spice, zero findings), the hero footnote still read “Figures use our corrected and restated numbers — see what changed.” That copy was conditionally shown whenever an overall comparison existed, not when adjustments existed.
- **Fix:** the footnote now branches on `findingCounts.adjusted` and total findings: corrected/restated wording only when something was adjusted; “No figures were changed — see what we flagged” when there are only flags; “No data problems found in the filings” when there are none.

### 4.5 Accessibility scan found two issues

- **How it was noticed:** `scripts/a11y-check.mjs` (axe-core, WCAG 2 A/AA + best-practice tags) on nine views.
  - Finding numbers (`01`, `02`…) had a 1.64:1 contrast ratio against the card background. They were `aria-hidden`, but still visible text. **Fix:** darkened to 3.81:1 on the card background.
  - The hidden upload `<input type="file">` had no accessible name. **Fix:** added `aria-label="Choose a JSON filing pack"`.
- **After the fixes:** 0 violations on demo desktop/mobile, clean, empty, wrong, malformed, large, and the dialog on desktop and mobile.

### 4.6 A wrong-type value was described as a missing field

- **How it was noticed:** reading the desktop screenshot of the “wrong shape” state, the field `filings[1].financials.revenueFromOperations` was described as “Required field is missing.” even though the sample supplies the string `"many"` there. The message helper treated every Zod `invalid_type` issue as missing because it checked an `input` property that was not present on the issue object.
- **Why it mattered:** an error message that tells someone to add a field that is already there sends them in circles. The right message is “Expected number, received string.”
- **Fix:** only `received undefined` is now treated as a missing field; other type errors keep Zod's own explanation. `tests/validation.test.ts` now asserts the exact message for a string in a number field as well as the missing-field message.

### 4.7 Layout and colour checks after visual review

- Muted text was darkened from `#68766f` to `#58665f` after checking contrast against the paper background (4.19:1 → 5.00:1), and the footer fine print opacity was raised.
- Footer was anchored to the bottom of short states (empty/error) using a flex column layout, while longer pages keep their spacing via section bottom padding.
- A stale helper block that rendered a pointless “Margin movement” metric for unit-corrected years was removed during self-review before any screenshot was accepted.

## 5. Verification summary

| Check | Result |
|---|---|
| `npm run typecheck` (`tsc --noEmit`) | Pass |
| `npm test` | **44 tests / 5 files pass** |
| `npm run build` | Pass (static output in `dist/`) |
| `npm run qa:browser` | All checks pass — 3 viewports (1440 / 390 / 360), five test packs, filters, charts, show-more, table, dialog Escape, uploads (valid, zero-byte, >5 MB), downloads byte-for-byte |
| `node scripts/a11y-check.mjs` | 0 violations across 9 views (run locally and against the live URL) |
| Lighthouse (live URL) | Performance 98 · Accessibility 100 · Best Practices 96 · SEO 100 (LCP 1.9 s, CLS 0, TBT 0 ms on that run) |
| Manual screenshots | Desktop + mobile, demo + clean + empty + wrong + malformed + large + dialog + open filing row reviewed |

## 6. Honest notes

- The export files in `ai-chats/` are generated from OpenCode's raw session JSON by `scripts/export-chat.mjs`. The readable file lists every user message and assistant text reply verbatim and notes tools per turn; the `-with-tools` file has every tool input and result. Hidden model reasoning is not part of the visible chat and is omitted from both.
- The exports are snapshotted near the end of the build, before the final chat summary. Every substantive step — planning, data, code, QA, fixes, docs — is included.
- No known failing test, console error, layout overflow or axe violation is being suppressed at the time of writing.
- The walkthrough video is recorded by the candidate after the build; it is not generated by AI.
