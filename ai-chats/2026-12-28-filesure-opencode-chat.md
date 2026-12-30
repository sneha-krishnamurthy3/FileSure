# AI chat transcript — FileSure take-home (OpenCode)

- **Session:** `ses_d44689c9effeOg6XL0Oe26uwZZ`
- **Title:** FileSure take-home project plan
- **Agent / model:** build · `opencode-go/deepseek-v4.1-flash`
- **Turns in this session:** 3 user messages · 202 assistant messages · 280 tool calls
- **Exported:** 30 Dec 2026, 8:12:14 pm IST
- **Source:** OpenCode raw session export (`opencode session export`), converted to Markdown by `scripts/export-chat.mjs`

> **How to read this export.** Every user message and every assistant reply from the OpenCode session is reproduced verbatim below, in order. Each assistant turn also notes how many tools it used. Tool inputs, tool outputs and hidden model reasoning are not part of the conversation text shown in the chat interface; the complete trace with every tool call and result is in `2026-12-28-filesure-opencode-chat-with-tools.md` in this folder. OpenCode does not provide public share links, so these Markdown files are the chat record. No message has been edited or rewritten.

---

## User · 28 Dec 2026, 2:20:19 pm IST

A company’s story
Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.

There is one task. It takes about 3 hours. Send everything from the Send your work tab by Thursday, 31 December at 11:59 pm India time.

The task: tell a company’s story
Companies file forms every year, and the raw list is hard to read. Build a page that turns one made-up company’s filings into a story a business owner understands in a minute. It should:

Show what happened to the company, year by year
Show how revenue and profit changed
Find the problems hidden in the data, and tell the reader how you handled them
Make it work as well on a phone as on a laptop
Download the filings (JSON)

Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

How clear and pleasant it is to use, the first time, with no instructions
Layout, typography, spacing and colour
How it looks and works on a phone as well as on a laptop
What it shows when the input is empty, wrong, or very long
What to send
Live link to the page. It must open for anyone, without signing in.
Code repository. A public GitHub link, with all your code pushed.
Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.
Without the AI chats and the video, the project is not reviewed.

The video: show us your project, as you would in a live interview
Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.

We’d like to hear the story of your project:

What you built. Open the page and use it, the way a customer would.
How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.
The decisions you made. What did you choose, and why? What did you decide against?
How you steered the AI. What did you ask for, and where did you have to change its direction?
What the AI got wrong. Show us a real example.
How you fixed it. How did you notice, and what did you do?
Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.

If you read from a script, we can’t take your project forward, because we can’t tell what you understand.

The next round: live, with your AI tools
If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.

What we look at
Does it work? We know every problem we put in the data. We’ll check which ones you found.
Is it well designed? Would a first-time visitor understand it and enjoy it?
How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
Do you understand what you built? Can you explain it simply?


The above is the instruction given by a company for me to complete this project. Within three hours and I need your help to complete this project and also before start building, giive me a complete plan which is good, and more importantly, it should have that much of a potential too make me get hired, and make sure it satisfy all the points that is given in the instruction.

---

## Assistant · 28 Dec 2026, 2:20:19 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 2:20:27 pm IST

*Tool activity: 1 call (webfetch ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 2:21:21 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 2:21:27 pm IST

## The plan

**One-line goal:** a first-time visitor should understand this company’s story in 60 seconds, trust the numbers because every data fix is shown, and be able to download or try their own filing JSON.

**What I checked before planning:** the workspace is empty, so no starter dataset was provided. Node 24, npm and git are installed; GitHub CLI and Vercel CLI are not. If FileSure sent a dataset separately, send it before we start. Otherwise we build a clearly labelled synthetic company.

Today is 28 December; the deadline is 31 December, 11:59 pm IST. Aim to submit by the 30th so there is time for upload or link problems.

---

## 1. What makes this a hiring submission

The brief weights **AI steering at 35 points** — more than any other category. So the project is designed around evidence, not just a nice page.

| Scoring area | How we win it |
|---|---|
| **AI steering — 35** | Staged prompts with acceptance criteria, verification after each stage, verbatim chat exports, a build log recording a real AI mistake and fix, and a video where you explain decisions naturally. |
| **System architecture — 20** | A real browser-side analysis pipeline: validate → normalise → detect problems → build story → render. Pure functions, unit tests, no hardcoded issue cards. |
| **Functionality — 20** | Works on the demo JSON, handles empty/malformed/wrong/very long input, downloads the original filings, charts gaps and losses honestly. |
| **Presentation — 15** | A plain-English 60-second summary at the top, year-by-year narrative, a “what we found and how we handled it” section, and a clear video walkthrough. |
| **Design — 10** | Editorial, annual-report-meets-fintech look; mobile-first; accessible contrast and controls; no clutter. |

**Five strategic bets**

1. **A real analysis engine, not a mockup.** Raw filings contain deliberate inconsistencies. Code detects them; the page never knows their IDs in advance.
2. **Data quality is a first-class section, not a footnote.** This directly reflects FileSure’s business: trust in official records.
3. **JSON upload/replace is included.** Without an input, “empty, wrong, or very long” cannot genuinely be demonstrated. The file stays in the browser and is never uploaded anywhere.
4. **The first screen answers the question.** Large takeaway, three or four numbers, download button. Detail comes after.
5. **The AI process is visible and honest.** Chats exported verbatim, decisions logged, one real AI miss shown and fixed.

---

## 2. The product

### The demo company

**Kaveri Cold Chain Private Limited** *(illustrative)* — a Coimbatore-based cold-storage and refrigerated-transport company, incorporated in 2016. We show FY2020–FY2025 with roughly 35–45 filings: financial statements, annual returns, director changes, charge documents and fee details.

The story arc: **revenue grows steadily, but profit does not keep up.** There is a weak year, a recovery, a capex-and-loan year, and margin pressure. The exact numbers are generated together so the narrative is coherent.

### Page structure

1. **Header** — FileSure-style wordmark, “Demo company” badge, “Load JSON” and “Download filings (JSON)”.
2. **Hero** — company identity, status, incorporation date and registered office. Then the auto-generated **60-second story**, supported by four numbers: latest revenue, latest net profit, net margin, and revenue growth over the available period.
3. **Money** — two or three clean charts: revenue over time, profit over time, and a narrative “growth gap” chart indexed to the first year. No misleading dual axis. Missing years are gaps, not zero. Every chart has a readable table alternative.
4. **Year by year** — one block per financial year with a headline, revenue/profit/margin, and relevant events: director changes, charge created/satisfied, late filing, data issue affecting that year. Selecting a year highlights it in the charts.
5. **What we found in the filings** — the trust section. Summary counts, then cards grouped into **Adjusted**, **Flagged for review**, and **Compliance note**. Each card shows evidence (filing IDs, raw vs corrected values), what we did, and why it matters to the story.
6. **Filings** — chronological list with form, period, filed date, fees and expandable raw details. Long lists collapse with “Show more”.
7. **Footer** — clear disclaimer: synthetic company, illustrative data, not financial or legal advice.

### Input and edge cases

- **Default:** demo JSON loads automatically; URL works with no instructions.
- **Empty:** valid file with no filings → friendly empty state, what a usable file needs, “Restore demo”.
- **Malformed JSON:** show the parse error in plain language, not a stack trace.
- **Wrong structure:** field-level message from the validator, e.g. “`filings[3].form` is missing”, plus “Restore demo”.
- **Very long:** long names wrap; long lists are clamped/expandable; filings render in batches; file-size limit is clearly enforced so the tab never freezes.
- **Partial data:** missing fields inside an otherwise valid filing are treated as a data-quality issue, not a crash. A single-year file gets “not enough history for a trend”, not a fake CAGR.
- **Privacy:** parsing and analysis happen entirely in the browser.

### Design direction

An **annual report made readable**: warm paper background, deep ink/evergreen text, one saffron/amber accent, serif display headings and a highly legible sans for numbers and body copy. Indian currency formatting throughout — ₹ crore/lakh, with tabular figures. Strong hierarchy, generous spacing, restrained motion, reduced-motion support. I will match FileSure’s public brand cues where they help, while keeping this clearly a distinct “story” product.

Mobile is not a squeezed desktop: tables become cards, year selection uses scrollable chips, charts use touch targets, and every control is at least 44px tall. Test widths: 360, 390, 768, 1024, 1440.

---

## 3. The filing data and planted problems

Raw data lives in `public/data/filings.json`; the expected answers live separately in tests. The download button returns the **original raw JSON**, untouched, so the user can verify us.

Each filing has an internal ID, SRN, form name, period label, period end, filed date, due date, fees, status, and a payload. Company master data and directors are included too.

**Eight deliberate findings:**

| # | Problem hiding in the raw data | How the page handles it |
|---|---|---|
| 1 | **Exact duplicate filing** — same AOC-4 entered twice | Keep one, count once, disclose. Conflicting duplicates would be flagged, not silently merged. |
| 2 | **Unit mislabel** — one year’s figures are in thousands while marked as rupees | Detect using cross-filing values and scale, normalise to rupees, show raw vs corrected. |
| 3 | **Wrong period label** — heading says one FY, period-end date says another | Trust the period-end date, correct the label, record the mismatch. |
| 4 | **Restated prior year** — a later AOC-4 changes the earlier year’s comparative | Use the latest restated figure as the headline series, mark it, and show original vs restated with the source filing. |
| 5 | **Missing financial year** — no AOC-4 for one year | Show a gap in charts, do not interpolate, and state the exact period used for growth calculations. |
| 6 | **Arithmetic error** — reported net profit does not equal PBT minus tax, while the other lines reconcile | Recompute net profit, show both values, explain the adjustment. |
| 7 | **Director date conflict** — appointment date on DIR-12 disagrees with the annual return | Do not guess. Flag for verification and avoid tenure claims. |
| 8 | **Late filing with additional fee** | Not a correction; show it as a compliance note in the timeline and story. |

**Verification**
- Tests assert all eight are detected with correct evidence and corrected values.
- A clean fixture must produce **zero** findings.
- A unit-conversion test proves 1,000× outliers are caught.
- Story tests cover negative profit, flat growth, one year of data and zero issues.
- `docs/known-issues.md` lists each planted problem for reviewers; the UI never reads it.

---

## 4. Architecture

**Stack:** Vite + React + TypeScript, strict mode, static build. No backend, no database, no secrets, no login. This deploys free on GitHub Pages or Vercel and is reliable on any phone. Custom responsive SVG charts — no heavy chart library, no dual axes.

**Pipeline:**

`raw JSON → validate → normalise → detect issues → build story model → render`

- **Schema/validation** rejects a malformed file with clear messages.
- **Normaliser** canonicalises fiscal years and dates, converts units, de-duplicates, applies restatements and arithmetic corrections, and emits a log of every change.
- **Rules** are independent pure functions. Each returns a typed finding: category, severity, evidence, original value, adjusted value, treatment, and effect on the story.
- **Story builder** derives all headlines and yearly narrative from normalised metrics, so uploaded valid files also get a sensible story.
- **UI** renders generic data and findings. No issue IDs are hardcoded.

**Repository shape:**

```text
src/domain/        schema, normalise, rules, metrics, story, formatting
src/components/    page sections, charts, upload/state components
public/data/       filings.json
tests/             unit tests + fixtures for issues, clean, empty, malformed, long
ai-chats/          verbatim chat exports in Markdown
docs/              data-dictionary.md, known-issues.md, build-log.md, decisions.md
README.md
```

**Quality bar:** Vitest unit tests; manual browser checks on mobile and desktop sizes; keyboard navigation; semantic headings; visible focus; accessible chart alternatives; Lighthouse target 95+ where practical; no horizontal overflow at 360px. A React error boundary guarantees no blank screen.

**Decisions I would defend in interview:** static SPA over backend; synthetic over scraping real filings; custom SVG over a chart library; no dual-axis chart; never silently “fixing” data; one company done deeply rather than a multi-company dashboard.

---

## 5. AI steering plan

This is the highest-scoring category, so we treat it as part of the build.

**How we prompt**
1. Give context, audience, constraints, relevant files and acceptance criteria.
2. Ask for one bounded step at a time — data schema first, then tests, then engine, then UI. Never “build the whole thing”.
3. Require the AI to state assumptions and how it verified the result.
4. Verify with a test, script output, browser screenshot or Lighthouse score before accepting.
5. Redirect with evidence: paste the failing test, wrong number or awkward screenshot and ask for a diagnosis before a rewrite.
6. Ask for a fresh red-team review: “What data pattern would make this page wrong or misleading?”

**What we keep**
- **All chats** from OpenCode for this task, exported verbatim into `ai-chats/*.md` at milestones and at the end. I will check that your own messages appear in full. No AI rewriting of chat logs. If we use any ChatGPT/Claude conversation, it gets a share link and a Markdown export too.
- `docs/build-log.md`: time-stamped decisions, prompts that worked, and **real AI misses** as they happen.
- `docs/decisions.md`: five or six crisp choices and trade-offs for the video.

I will not invent an AI mistake afterwards. Our tests and truth table should surface real misses; when they do, the first useful one becomes the video example.

**Video preparation**
No AI-written script. A few handwritten bullets: open the live page and use it; trace one filing from raw JSON to issue card to story; explain the architecture simply; give two decisions and one rejected alternative; show the real AI error, how we noticed and fixed it. Six minutes target, ten maximum, camera on, no reading. We will do one 10-minute explain-it-back conversation first so you can own every decision.

---

## 6. Three-hour schedule

| Time | Work | Done when |
|---|---|---|
| **0:00–0:12** | Confirm dataset, scaffold repo, design tokens, start build log | App runs locally; git initialised |
| **0:12–0:40** | Generate raw filings, truth table, data dictionary | Numbers tell the intended story; eight issues are genuinely present |
| **0:40–1:10** | Schema, normaliser, rules, story builder, tests | All issue tests pass; clean fixture gives zero findings |
| **1:10–1:58** | Build the page: hero, timeline, charts, findings, filings, download, upload and states; responsive styling | Works at 390px and 1440px; upload/download work |
| **1:58–2:18** | QA: empty/malformed/wrong/long/one-year fixtures, accessibility, screenshots, Lighthouse, fix bugs | No crashes, overflow or misleading output |
| **2:18–2:32** | Push public GitHub repo, deploy, verify live URL in incognito and on a phone | Live link opens for anyone without sign-in |
| **2:32–2:45** | Export all chats, verify full prompts, finish README and build log | `ai-chats/*.md` checked manually; final checklist green |
| **2:45–3:00** | Buffer; explain-it-back rehearsal | Ready to record |
| **+20 min** | Record and upload video | Unlisted link viewable by anyone |

**If time slips:** cut filters, extra animations and optional polish. Never cut: JSON upload states, issue handling, mobile layout, chat exports, working live link, video.

---

## 7. Final submission checklist

- [ ] Live URL opens in a private window with no sign-in, and on a phone on mobile data.
- [ ] Public GitHub repo contains all code, README, tests, docs and `ai-chats/`.
- [ ] Download button saves valid JSON identical to the source.
- [ ] Every planted problem appears in “What we found”; clean data shows none.
- [ ] Empty, malformed, wrong-shape, very long and single-year inputs behave gracefully.
- [ ] No horizontal scroll at 360px; charts and tables remain understandable.
- [ ] README has live link, video link, how to run/test, architecture, planted issues, AI usage and limitations.
- [ ] Every AI chat is exported as Markdown; own messages checked in full.
- [ ] Video is under 10 minutes, camera on, screen shared, not read from a script.
- [ ] No credentials, secrets or personal data in the repo.
- [ ] Submit well before 31 December, 11:59 pm IST.

---

## What I need from you to start

1. **Confirm there is no FileSure starter dataset.** The workspace is empty. If there is one, share it now; otherwise I proceed with Kaveri Cold Chain.
2. **Have a GitHub account ready** and tell me whether you prefer GitHub Pages or Vercel. You will need to sign in interactively at deployment time — don’t send me passwords.
3. **Tell me about any AI chats you already used for this task.** Every conversation counts; none should be missing from `ai-chats/`.
4. **Be available after the build** for the short walkthrough and to record the video. I can prepare everything else, but the video has to be you.

Say **go** and confirm the points above, and I’ll start with Phase 0.

---

## User · 28 Dec 2026, 3:20:11 pm IST

This is the github repo link https://github.com/sneha-krishnamurthy3/FileSure
There are no previous chats

---

## Assistant · 28 Dec 2026, 3:20:11 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:20:17 pm IST

*Tool activity: 2 calls (webfetch ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:20:23 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:27:55 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:28:00 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:28:24 pm IST

*Tool activity: 6 calls (write ×6). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:28:36 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:28:39 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:29:22 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:29:37 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:30:02 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:32:23 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:33:46 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:39:29 pm IST

*Tool activity: 6 calls (edit ×6). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:39:49 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:41:31 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:41:40 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:41:50 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:41:55 pm IST

*Tool activity: 5 calls (edit ×5). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:42:02 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:42:15 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:42:43 pm IST

*Tool activity: 2 calls (write ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:43:17 pm IST

*Tool activity: 3 calls (write ×3). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:43:52 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:44:04 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:44:18 pm IST

*Tool activity: 5 calls (edit ×5). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:44:29 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:44:37 pm IST

*Tool activity: 2 calls (edit ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:44:51 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:46:48 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:46:51 pm IST

*Tool activity: 3 calls (write ×3). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:47:11 pm IST

*Tool activity: 3 calls (write ×3). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:47:22 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:48:10 pm IST

*Tool activity: 6 calls (edit ×6). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:48:20 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:48:42 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:48:46 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:49:09 pm IST

*Tool activity: 4 calls (edit ×4). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:49:17 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:49:33 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:49:38 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:49:55 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:50:19 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:50:24 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:50:35 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:50:56 pm IST

*Tool activity: 4 calls (edit ×4). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:51:02 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:51:19 pm IST

*Tool activity: 3 calls (write ×3). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:51:57 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:53:59 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:54:08 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:07 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:17 pm IST

*Tool activity: 4 calls (edit ×3, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:32 pm IST

*Tool activity: 1 call (skill ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:35 pm IST

*Tool activity: 1 call (execute ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:40 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:55 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:56:59 pm IST

*Tool activity: 1 call (execute ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:06 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:11 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:18 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:26 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:43 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:46 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:51 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:57:56 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:58:15 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:58:21 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:58:26 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:58:48 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:58:54 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:07 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:12 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:19 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:30 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:43 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:48 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 3:59:53 pm IST

*Tool activity: 5 calls (edit ×5). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:00:11 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:00:35 pm IST

*Tool activity: 2 calls (write ×1, edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:01:06 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:01:23 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:01:53 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:02:31 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:02:39 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:02:48 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:02:56 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:03:07 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:03:30 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:03:43 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:03:49 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:03:57 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:05 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:14 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:24 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:32 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:39 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:04:57 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:05:08 pm IST

*Tool activity: 5 calls (edit ×5). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:05:22 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:05:33 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:05:41 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:05:50 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:00 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:09 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:16 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:24 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:33 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:06:42 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:07:01 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:07:12 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:07:23 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:08:06 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:08:14 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:08:25 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:08:39 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:09:12 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:09:22 pm IST

*Tool activity: 3 calls (edit ×2, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:09:37 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:09:44 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:10:13 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:11:01 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:11:10 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:11:20 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:11:30 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:11:55 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:12:32 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:12:41 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:12:50 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:13:04 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:13:18 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:13:27 pm IST

*Tool activity: 5 calls (write ×1, edit ×4). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:14:03 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:14:25 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:14:43 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:15:27 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:15:57 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:16:20 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:16:42 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:17:13 pm IST

*Tool activity: 1 call (write ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:17:27 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:17:36 pm IST

*Tool activity: 2 calls (shell ×1, edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:17:46 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:17:57 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:18:57 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:19:09 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:19:20 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:19:34 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:19:54 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:20:23 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:20:40 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:20:53 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:21:03 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:21:30 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:22:06 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:22:37 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:23:17 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:23:26 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:23:41 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:24:05 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:24:19 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:24:52 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:25:23 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:25:39 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:25:55 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:26:24 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:26:55 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:27:22 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:27:34 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:28:35 pm IST

*Tool activity: 3 calls (edit ×2, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:29:04 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:29:17 pm IST

*Tool activity: 2 calls (edit ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:29:28 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:29:57 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:30:29 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:31:55 pm IST

*Tool activity: 2 calls (edit ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:32:08 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:32:22 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:32:39 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:32:52 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 28 Dec 2026, 4:33:06 pm IST

Built and deployed. Here is where everything stands.

## Live project

- **Live page:** https://sneha-krishnamurthy3.github.io/FileSure/
- **Repository:** https://github.com/sneha-krishnamurthy3/FileSure
- **Source:** `main` branch · **Live build:** `gh-pages` branch (GitHub Pages)

No sign-in needed. It opens on desktop and mobile.

## What is built

- **Company story hero** — the whole story in two sentences: *“Revenue doubled in five years. Profit grew just 24%.”* Plus four KPIs and a company record card.
- **Year-by-year timeline** — six financial years, corporate events, and an honest blank card for the missing FY 2021-22.
- **Money section** — custom revenue and net-profit charts, a growth-gap comparison card, and an accessible data table. Missing years stay gaps.
- **Findings section** — all eight planted problems detected by code, each with evidence, what was done, and why it matters:
  - 5 adjusted
  - 2 flagged for review
  - 1 compliance note
- **Filing trail** — all 21 raw records including the excluded duplicate, expandable raw payloads, and a download button that returns the original JSON byte-for-byte.
- **Working edge states** — upload your own JSON, or use the built-in test packs:
  - `/?pack=clean` — zero findings
  - `/?pack=empty`
  - `/?pack=wrong`
  - `/?pack=malformed`
  - `/?pack=large` — 24 years, 99 filings, long names

## Verification

- **44 unit tests pass** across 5 test files.
- **Browser QA passes** against the live URL at 1440px, 390px and 360px — including all sample packs, chart/timeline selection, uploads, the 5 MB rejection, and byte-for-byte download checks.
- **axe-core:** 0 violations across 9 views.
- **Lighthouse on the live URL:** Performance 98 · Accessibility 100 · Best Practices 96 · SEO 100.
- Five real UI/content issues were caught during screenshot and QA review. The main one: the first profit chart axis showed **0, 2, 3, 5, 6** because ticks of 1.5 and 4.5 were rounded. Fixed in `src/domain/axis.ts`, guarded by regression tests, with before/after screenshots in `docs/evidence/`.

## AI chats and docs

All AI chats are in the repo:

- `ai-chats/2026-12-28-filesure-opencode-chat.md` — **readable transcript**, 45 KB, both user messages in full plus every assistant reply.
- `ai-chats/2026-12-28-filesure-opencode-chat-with-tools.md` — **complete trace** including every tool call and result.
- `docs/build-log.md` — real mistakes, how they were found, how they were fixed.
- `docs/decisions.md` — decisions and trade-offs for the interview.
- `docs/known-issues.md` — answer key for the eight planted problems.

## What you still need to do

**The video is not recorded — it has to be you.** The project is not reviewed without it.

A few notes for recording (not a script — talk naturally):

- Open the live page and use it like a customer: hero → timeline → charts → findings → download.
- Trace one thread from raw filing to result, e.g. the FY 2020-21 unit mislabel or the FY 2022-23 net-profit error.
- Explain two decisions: static browser app with no backend; adjust only what can be recomputed, flag conflicts and missing years.
- Show the real AI mistake: the profit axis reading `0, 2, 3, 5, 6`. Use `docs/evidence/axis-ticks-before.png` and `axis-ticks-after.png`, and explain how it was caught and fixed.
- Show the clean and wrong-shape states briefly, plus mobile width.
- Camera on, screen shared, under 10 minutes (5–6 is ideal). Do not read from a script.

Then submit the live link, repo link, and video from the **Send your work** tab well before **31 December, 11:59 pm IST**. If you want the video link in the README too, add it before submitting.

---

## User · 30 Dec 2026, 8:05:37 pm IST

There is a video in the folder, make it public accessible and also give me the share chat link

---

## Assistant · 30 Dec 2026, 8:05:37 pm IST

*Tool activity: 2 calls (shell ×2). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:06:02 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:06:25 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:06:53 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:07:06 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:07:17 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:07:32 pm IST

*Tool activity: 1 call (execute ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:07:55 pm IST

*Tool activity: 2 calls (write ×1, shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:08:27 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:08:40 pm IST

*Tool activity: 1 call (edit ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:08:55 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:09:18 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:10:00 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:10:55 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:11:14 pm IST

*Tool activity: 1 call (shell ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:11:32 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---

## Assistant · 30 Dec 2026, 8:11:44 pm IST

*Tool activity: 1 call (read ×1). Full inputs and outputs are in the trace file.*

---
