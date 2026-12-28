import type {
  AnnualFigures,
  ChargePayload,
  DirectorChangePayload,
  EvidenceRow,
  Filing,
  FilingPack,
  FilingTag,
  Finding,
  FindingCode,
  FindingKind,
  Report,
  YearEvent,
} from './types';
import {
  addDays,
  daysBetween,
  formatCompactRupees,
  formatDate,
  formatIndianNumber,
  formatRupees,
  fyLabel,
  fyStartFromDate,
  isAocForm,
  isMgtForm,
  median,
  netMarginPct,
  parseFyLabelStart,
  unitScale,
} from './format';
import { buildStoryModel } from './story';

/* ------------------------------------------------------------------ */
/*  Internal shapes                                                    */
/* ------------------------------------------------------------------ */

const FIGURE_KEYS = [
  'revenueFromOperations',
  'otherIncome',
  'totalIncome',
  'totalExpenses',
  'profitBeforeTax',
  'taxExpense',
  'netProfit',
  'financeCosts',
] as const;

type FigureKey = (typeof FIGURE_KEYS)[number];
type FiguresInRupees = Record<FigureKey, number | null>;

interface AdjustedComparatives extends FiguresInRupees {
  periodEnd: string;
  fyStart: number;
}

interface AdjustedFinancials {
  /** Values converted to rupees using the stated unit; may still carry a unit-label correction. */
  top: FiguresInRupees;
  comps: AdjustedComparatives | null;
}

interface WorkingFiling {
  filing: Filing;
  order: number;
  /** The year this filing belongs to in the timeline (by effective date for events). */
  fyStart: number;
  /** Year derived strictly from periodEnd, when there is one. */
  periodFyStart: number | null;
  labelCorrected: boolean;
  financials: AdjustedFinancials | null;
  unitCorrected: boolean;
  unitCorrectionFactor: number;
  netProfitCorrected: boolean;
  /** Raw net profit before the arithmetic recomputation, in the filing's stated unit (post explicit unit conversion). */
  reportedNetProfitBeforeCorrection: number | null;
}

const FIGURE_LABELS: Record<FigureKey, string> = {
  revenueFromOperations: 'revenue',
  otherIncome: 'other income',
  totalIncome: 'total income',
  totalExpenses: 'total expenses',
  profitBeforeTax: 'profit before tax',
  taxExpense: 'tax expense',
  netProfit: 'net profit',
  financeCosts: 'finance costs',
};

function getAnnualFigure(annual: AnnualFigures, key: FigureKey): number | null {
  switch (key) {
    case 'revenueFromOperations':
      return annual.revenue;
    case 'otherIncome':
      return annual.otherIncome;
    case 'totalIncome':
      return annual.totalIncome;
    case 'totalExpenses':
      return annual.totalExpenses;
    case 'profitBeforeTax':
      return annual.profitBeforeTax;
    case 'taxExpense':
      return annual.taxExpense;
    case 'netProfit':
      return annual.netProfit;
    case 'financeCosts':
      return annual.financeCosts;
  }
}

function setAnnualFigure(annual: AnnualFigures, key: FigureKey, value: number | null): void {
  switch (key) {
    case 'revenueFromOperations':
      annual.revenue = value;
      break;
    case 'otherIncome':
      annual.otherIncome = value;
      break;
    case 'totalIncome':
      annual.totalIncome = value;
      break;
    case 'totalExpenses':
      annual.totalExpenses = value;
      break;
    case 'profitBeforeTax':
      annual.profitBeforeTax = value;
      break;
    case 'taxExpense':
      annual.taxExpense = value;
      break;
    case 'netProfit':
      annual.netProfit = value;
      break;
    case 'financeCosts':
      annual.financeCosts = value;
      break;
  }
}

const FINDING_PRIORITY: Record<FindingCode, number> = {
  DUPLICATE_FILING: 10,
  CONFLICTING_FILINGS: 15,
  UNIT_MISLABEL: 20,
  PERIOD_LABEL_MISMATCH: 30,
  MULTIPLE_FINANCIAL_STATEMENTS: 40,
  ARITHMETIC_ERROR: 50,
  RESTATEMENT: 60,
  MISSING_FINANCIAL_YEAR: 70,
  DIRECTOR_DATE_CONFLICT: 80,
  NO_FINANCIAL_STATEMENTS: 90,
  LATE_FILING: 100,
};

/* ------------------------------------------------------------------ */
/*  Small utilities                                                    */
/* ------------------------------------------------------------------ */

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function addTag(map: Map<string, FilingTag[]>, filingId: string, label: string, tone: FilingTag['tone']): void {
  const list = map.get(filingId) ?? [];
  if (!list.some((tag) => tag.label === label)) list.push({ label, tone });
  map.set(filingId, list);
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function factorPlain(factor: number): string {
  return factor >= 1 ? factor.toLocaleString('en-US') : (1 / factor).toLocaleString('en-US');
}

function factorSymbol(factor: number): string {
  return factor >= 1 ? `×${factorPlain(factor)}` : `÷${factorPlain(factor)}`;
}

function correctionVerb(factor: number): string {
  return factor >= 1 ? `multiplied by ${factorPlain(factor)}` : `divided by ${factorPlain(factor)}`;
}

function extractFigures(raw: Partial<Record<FigureKey, number | null>>, factor: number): FiguresInRupees {
  const out = {} as FiguresInRupees;
  for (const key of FIGURE_KEYS) {
    const value = raw[key];
    out[key] = typeof value === 'number' && Number.isFinite(value) ? value * factor : null;
  }
  return out;
}

function explicitFinancials(filing: Filing): AdjustedFinancials | null {
  const payload = filing.financials;
  if (!payload || !filing.periodEnd) return null;
  const scale = unitScale(payload.unit);
  const top = extractFigures(payload, scale);
  let comps: AdjustedComparatives | null = null;
  if (payload.comparatives) {
    comps = {
      ...extractFigures(payload.comparatives, scale),
      periodEnd: payload.comparatives.periodEnd,
      fyStart: fyStartFromDate(payload.comparatives.periodEnd),
    };
  }
  return { top, comps };
}

function applyUnitFactor(financials: AdjustedFinancials, factor: number): void {
  for (const key of FIGURE_KEYS) {
    const value = financials.top[key];
    if (value !== null) financials.top[key] = value * factor;
    if (financials.comps) {
      const compValue = financials.comps[key];
      if (compValue !== null) financials.comps[key] = compValue * factor;
    }
  }
}

function fiscalYearForFiling(filing: Filing): number {
  if (filing.periodEnd) return fyStartFromDate(filing.periodEnd);
  if (filing.directorChange?.effectiveDate) return fyStartFromDate(filing.directorChange.effectiveDate);
  if (filing.charge?.effectiveDate) return fyStartFromDate(filing.charge.effectiveDate);
  return fyStartFromDate(filing.filedAt);
}

function sumWithinTolerance(a: number, b: number, tolerance = 2): boolean {
  return Math.abs(a - b) <= tolerance;
}

/* ------------------------------------------------------------------ */
/*  Main analysis                                                      */
/* ------------------------------------------------------------------ */

/**
 * Takes a validated filing pack and returns everything the page needs.
 *
 * Order matters:
 *   1. de-duplicate → 2. find the right year for each filing → 3. put money in rupees
 *   → 4. recompute arithmetic → 5. apply later restatements → 6. check gaps, directors, deadlines
 *   → 7. build the story from corrected figures.
 *
 * Every change is recorded as a Finding. Raw filings are never mutated.
 */
export function analyzePack(pack: FilingPack): Report {
  const findings: Finding[] = [];
  const tagsByFiling = new Map<string, FilingTag[]>();
  const rawById = new Map(pack.filings.map((filing) => [filing.id, filing]));

  /* ---------- 1. Exact duplicates ---------- */
  const canonical: Filing[] = [];
  const seenContent = new Map<string, Filing>();
  const duplicatesByCanonical = new Map<string, string[]>();

  for (const filing of pack.filings) {
    const content: Record<string, unknown> = { ...filing };
    delete content.id;
    delete content.srn;
    const key = stableStringify(content);
    const existing = seenContent.get(key);
    if (existing) {
      const list = duplicatesByCanonical.get(existing.id) ?? [];
      list.push(filing.id);
      duplicatesByCanonical.set(existing.id, list);
    } else {
      seenContent.set(key, filing);
      canonical.push(filing);
      duplicatesByCanonical.set(filing.id, []);
    }
  }

  /* ---------- 2. Working copies with years and stated-unit conversion ---------- */
  const working: WorkingFiling[] = canonical.map((filing, order) => {
    const periodFyStart = filing.periodEnd ? fyStartFromDate(filing.periodEnd) : null;
    const labelFyStart = filing.periodLabel ? parseFyLabelStart(filing.periodLabel) : null;
    const fyStart = periodFyStart ?? fiscalYearForFiling(filing);
    const labelCorrected = periodFyStart !== null && Boolean(filing.periodLabel) && labelFyStart !== periodFyStart;
    let financials: AdjustedFinancials | null = null;
    if (filing.financials) {
      financials = explicitFinancials(filing);
      // Schema validation requires periodEnd whenever financials is present.
      if (!financials && filing.periodEnd) financials = null;
    }
    return {
      filing,
      order,
      fyStart,
      periodFyStart,
      labelCorrected,
      financials,
      unitCorrected: false,
      unitCorrectionFactor: 1,
      netProfitCorrected: false,
      reportedNetProfitBeforeCorrection: null,
    };
  });
  /* ---------- 2a. Duplicate findings ---------- */
  for (const item of working) {
    const dropped = duplicatesByCanonical.get(item.filing.id) ?? [];
    if (dropped.length === 0) continue;
    const copies = dropped.length + 1;
    const droppedFilings = dropped.map((id) => rawById.get(id)).filter((f): f is Filing => Boolean(f));
    const sameSrn = droppedFilings.every((filing) => filing.srn.trim().toUpperCase() === item.filing.srn.trim().toUpperCase());
    for (const id of dropped) addTag(tagsByFiling, id, 'Duplicate — excluded', 'warn');

    findings.push({
      code: 'DUPLICATE_FILING',
      kind: 'adjusted',
      impact: 'low',
      fyStart: item.fyStart,
      title: copies === 2 ? 'The same filing appears twice' : `The same filing appears ${copies} times`,
      whatWeFound: `The pack contains ${copies} copies of the ${item.filing.form} for ${fyLabel(item.fyStart)} with identical content${
        sameSrn ? ` and the same SRN (${item.filing.srn})` : ''
      }. A second record with the same SRN is an ingestion repeat, not a second filing.`,
      whatWeDid: `Counted it once and kept the first copy (${item.filing.id}). ${dropped.join(', ')} ${
        dropped.length === 1 ? 'is' : 'are'
      } left out of the totals, so the year is not double-counted.`,
      whyItMatters: 'Counting the same filing twice would double-count the year’s figures and events, and make the filing trail look busier than it is.',
      evidence: [
        { label: 'Copies in the file', value: String(copies) },
        { label: 'SRN', value: sameSrn ? item.filing.srn : 'Different SRNs' },
        { label: 'Kept for analysis', value: item.filing.id },
        { label: 'Excluded as duplicates', value: dropped.join(', ') },
      ],
      filingIds: [item.filing.id, ...dropped],
    });
  }

  /* ---------- 2b. Same SRN, different content ---------- */
  const bySrn = new Map<string, WorkingFiling[]>();
  for (const item of working) {
    const key = item.filing.srn.trim().toUpperCase();
    const list = bySrn.get(key) ?? [];
    list.push(item);
    bySrn.set(key, list);
  }
  for (const [srn, group] of bySrn) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => a.order - b.order);
    for (const item of sorted) addTag(tagsByFiling, item.filing.id, 'SRN conflict', 'warn');
    findings.push({
      code: 'CONFLICTING_FILINGS',
      kind: 'flagged',
      impact: 'high',
      fyStart: sorted[0].fyStart,
      title: 'Two different filings share the same SRN',
      whatWeFound: `${sorted.length} records share SRN ${srn} but their contents differ. A valid SRN should point to one filing.`,
      whatWeDid: 'Kept both in the filing list and did not merge them. Each is shown as filed; check the originals before relying on either.',
      whyItMatters: 'If two records claim the same transaction number, at least one of them is wrong. Merging them silently could put the wrong figure into the story.',
      evidence: sorted.map((item) => ({
        label: item.filing.id,
        value: `${item.filing.form} · filed ${formatDate(item.filing.filedAt)}`,
      })),
      filingIds: sorted.map((item) => item.filing.id),
    });
  }

  /* ---------- 3. Period-label mismatches ---------- */
  for (const item of working) {
    if (!item.labelCorrected || item.periodFyStart === null) continue;
    const canonicalLabel = fyLabel(item.periodFyStart);
    addTag(tagsByFiling, item.filing.id, 'Period label corrected', 'info');
    findings.push({
      code: 'PERIOD_LABEL_MISMATCH',
      kind: 'adjusted',
      impact: 'low',
      fyStart: item.periodFyStart,
      title: 'The period label does not match the period-end date',
      whatWeFound: `The ${item.filing.form} is labelled “${item.filing.periodLabel}”, but its period ends on ${formatDate(
        item.filing.periodEnd,
      )}. That date belongs to ${canonicalLabel}.`,
      whatWeDid: `Placed the filing in ${canonicalLabel} using the period-end date, which is the auditable fact, and corrected the label in charts and totals. The raw filing keeps its original label.`,
      whyItMatters: 'A wrong label can move a whole year of numbers into the wrong column and make a normal year look like a sudden jump or fall.',
      evidence: [
        { label: 'Label as filed', value: item.filing.periodLabel ?? '—' },
        { label: 'Period ends', value: formatDate(item.filing.periodEnd) },
        { label: 'Used for analysis', value: canonicalLabel },
      ],
      filingIds: [item.filing.id],
    });
  }

  /* ---------- 4. Unit-label anomalies ---------- */
  const aocWorking = working.filter(
    (item): item is WorkingFiling & { financials: AdjustedFinancials } =>
      isAocForm(item.filing.form) && item.financials !== null,
  );

  for (const candidate of aocWorking) {
    const top = candidate.financials.top;
    const statedRevenue = top.revenueFromOperations;
    if (statedRevenue === null || statedRevenue <= 0) continue;

    const others = aocWorking.filter(
      (item) =>
        item !== candidate &&
        item.financials.top.revenueFromOperations !== null &&
        (item.financials.top.revenueFromOperations as number) > 0,
    );
    if (others.length === 0) continue;

    const nearest = [...others]
      .sort(
        (a, b) =>
          Math.abs(a.fyStart - candidate.fyStart) - Math.abs(b.fyStart - candidate.fyStart) || a.fyStart - b.fyStart,
      )
      .slice(0, 2);
    const neighbourValues = nearest.map((item) => item.financials.top.revenueFromOperations as number);
    const midpoint = median(neighbourValues);
    if (midpoint === null || midpoint <= 0) continue;

    const ratio = Math.max(statedRevenue / midpoint, midpoint / statedRevenue);
    if (ratio < 20) continue;

    const factors = statedRevenue < midpoint ? [1_000, 100_000] : [0.001, 0.00001];
    let chosen: number | null = null;
    for (const factor of factors) {
      const adjusted = statedRevenue * factor;
      const relative = adjusted / midpoint;
      if (relative >= 0.2 && relative <= 5) {
        chosen = factor;
        break;
      }
    }
    if (chosen === null) continue;

    const neighbourText = nearest
      .map((item) => `${fyLabel(item.fyStart)} ${formatCompactRupees(item.financials.top.revenueFromOperations)}`)
      .join(' · ');
    const statedUnit = candidate.filing.financials?.unit ?? 'INR';

    applyUnitFactor(candidate.financials, chosen);
    candidate.unitCorrected = true;
    candidate.unitCorrectionFactor = chosen;
    const correctedRevenue = top.revenueFromOperations as number;
    addTag(tagsByFiling, candidate.filing.id, 'Unit corrected', 'info');

    const directionCopy =
      chosen >= 1
        ? `Read as ${chosen === 1_000 ? 'thousands' : 'lakhs'} of rupees, it becomes ${formatCompactRupees(
            correctedRevenue,
          )} — in line with its neighbours.`
        : `Read at a smaller scale, it becomes ${formatCompactRupees(correctedRevenue)} — in line with its neighbours.`;

    findings.push({
      code: 'UNIT_MISLABEL',
      kind: 'adjusted',
      impact: 'high',
      fyStart: candidate.fyStart,
      title: 'The unit label and the numbers disagree',
      whatWeFound: `The ${candidate.filing.form} is labelled “${statedUnit}” (rupees), but its revenue is stated as ${formatRupees(
        statedRevenue,
      )} — about ${formatIndianNumber(Math.round(ratio), { maxFractionDigits: 0 })}× away from the ${formatCompactRupees(
        midpoint,
      )} midpoint of the nearest years with figures. ${directionCopy}`,
      whatWeDid: `Corrected the scale by ${factorSymbol(chosen)} (${correctionVerb(
        chosen,
      )}) before using this year. The comparative column inside the same filing was corrected the same way, so every figure and ratio keeps its proportion.`,
      whyItMatters:
        'Taken at face value, this single entry would show a collapse or a spike that never happened, and distort every multi-year comparison.',
      evidence: [
        { label: 'Label as filed', value: `${statedUnit} (rupees)` },
        { label: 'Revenue as stated', value: formatRupees(statedRevenue) },
        { label: 'Revenue after correction', value: `${formatRupees(correctedRevenue)} (${formatCompactRupees(correctedRevenue)})` },
        { label: 'Nearest years with figures', value: neighbourText },
        { label: 'Correction applied', value: `${factorSymbol(chosen)} (${correctionVerb(chosen)})` },
      ],
      filingIds: [candidate.filing.id],
    });
  }

  /* ---------- 5. Arithmetic: net profit must equal PBT − tax ---------- */
  for (const item of aocWorking) {
    const top = item.financials.top;
    const pbt = top.profitBeforeTax;
    const tax = top.taxExpense;
    const reportedNet = top.netProfit;
    if (pbt === null || tax === null || reportedNet === null) continue;

    const expectedNet = pbt - tax;
    const difference = reportedNet - expectedNet;
    if (Math.abs(difference) <= 2) continue;

    const totalIncome = top.totalIncome;
    const totalExpenses = top.totalExpenses;
    const revenue = top.revenueFromOperations;
    const otherIncome = top.otherIncome;
    const incomeTies =
      totalIncome !== null &&
      revenue !== null &&
      otherIncome !== null &&
      sumWithinTolerance(totalIncome, revenue + otherIncome);
    const pbtTies = totalIncome !== null && totalExpenses !== null && sumWithinTolerance(pbt, totalIncome - totalExpenses);
    const linesAboveTie = incomeTies && pbtTies;

    item.reportedNetProfitBeforeCorrection = reportedNet;
    top.netProfit = expectedNet;
    item.netProfitCorrected = true;
    addTag(tagsByFiling, item.filing.id, 'Net profit corrected', 'info');

    const direction = difference > 0 ? 'overstated' : 'understated';
    findings.push({
      code: 'ARITHMETIC_ERROR',
      kind: 'adjusted',
      impact: 'medium',
      fyStart: item.fyStart,
      title: 'Net profit does not equal profit before tax minus tax',
      whatWeFound: `The ${fyLabel(item.fyStart)} ${item.filing.form} reports net profit of ${formatCompactRupees(
        reportedNet,
      )}, but profit before tax (${formatCompactRupees(pbt)}) minus tax expense (${formatCompactRupees(
        tax,
      )}) comes to ${formatCompactRupees(expectedNet)}. ${linesAboveTie ? 'The lines above it add up.' : 'The reported net profit is inconsistent with the tax line.'}`,
      whatWeDid: `Recomputed net profit as profit before tax minus tax expense: ${formatCompactRupees(
        expectedNet,
      )}. That corrected figure is used in charts and margins; the raw filing is unchanged.`,
      whyItMatters: `As filed, the figure ${direction} profit by ${formatCompactRupees(Math.abs(difference))}. Left uncorrected, it would make the year’s margin look ${
        difference > 0 ? 'stronger' : 'weaker'
      } than the accounts support.`,
      evidence: [
        { label: 'Net profit as filed', value: formatRupees(reportedNet) },
        { label: 'Profit before tax', value: formatRupees(pbt) },
        { label: 'Tax expense', value: formatRupees(tax) },
        { label: 'Recomputed: PBT − tax', value: formatRupees(expectedNet) },
        { label: 'Difference', value: `${difference > 0 ? 'Overstated' : 'Understated'} by ${formatRupees(Math.abs(difference))}` },
      ],
      filingIds: [item.filing.id],
    });
  }

  /* ---------- 6. Choose one AOC-4 per financial year ---------- */
  const aocByFy = new Map<number, (WorkingFiling & { financials: AdjustedFinancials })[]>();
  for (const item of aocWorking) {
    const list = aocByFy.get(item.fyStart) ?? [];
    list.push(item);
    aocByFy.set(item.fyStart, list);
  }

  const annualByFy = new Map<number, AnnualFigures>();

  for (const [fyStart, group] of [...aocByFy.entries()].sort((a, b) => a[0] - b[0])) {
    const sorted = [...group].sort(
      (a, b) => b.filing.filedAt.localeCompare(a.filing.filedAt) || a.order - b.order,
    );
    const selected = sorted[0];

    if (sorted.length > 1) {
      for (const superseded of sorted.slice(1)) {
        addTag(tagsByFiling, superseded.filing.id, 'Superseded by a later AOC-4', 'neutral');
      }
      findings.push({
        code: 'MULTIPLE_FINANCIAL_STATEMENTS',
        kind: 'adjusted',
        impact: 'medium',
        fyStart,
        title: `More than one AOC-4 covers ${fyLabel(fyStart)}`,
        whatWeFound: `${sorted.length} different AOC-4 filings cover ${fyLabel(fyStart)}. They are not exact copies, so one of them is a later or revised version.`,
        whatWeDid: `Used the latest filing, ${selected.filing.id}, filed ${formatDate(
          selected.filing.filedAt,
        )}, for the year’s figures. Earlier versions stay in the filing list.`,
        whyItMatters: 'Using the latest filing keeps the story aligned with the company’s final reported position for the year.',
        evidence: sorted.map((item) => ({
          label: `${item.filing.id} · filed ${formatDate(item.filing.filedAt)}`,
          value: `Revenue ${formatCompactRupees(item.financials.top.revenueFromOperations)}`,
        })),
        filingIds: sorted.map((item) => item.filing.id),
      });
    }

    const top = selected.financials.top;
    const revenue = top.revenueFromOperations;
    const netProfit = top.netProfit;
    const annual: AnnualFigures = {
      fyStart,
      fyLabel: fyLabel(fyStart),
      filingId: selected.filing.id,
      filedAt: selected.filing.filedAt,
      revenue,
      netProfit,
      profitBeforeTax: top.profitBeforeTax,
      taxExpense: top.taxExpense,
      financeCosts: top.financeCosts,
      totalIncome: top.totalIncome,
      totalExpenses: top.totalExpenses,
      otherIncome: top.otherIncome,
      netMarginPct: netMarginPct(revenue, netProfit),
      restated: false,
      restatedByFilingId: null,
      originalRevenue: revenue,
      originalNetProfit: netProfit,
      netProfitCorrected: selected.netProfitCorrected,
      unitCorrected: selected.unitCorrected,
      labelCorrected: selected.labelCorrected,
    };
    annualByFy.set(fyStart, annual);
  }

  /* ---------- 7. Later restatements of an earlier year ---------- */
  const restatementSources = [...aocWorking].sort(
    (a, b) => a.filing.filedAt.localeCompare(b.filing.filedAt) || a.order - b.order,
  );

  for (const item of restatementSources) {
    const comps = item.financials.comps;
    if (!comps) continue;
    const priorFy = comps.fyStart;
    if (priorFy === item.fyStart) continue;
    const annual = annualByFy.get(priorFy);
    if (!annual) continue;
    if (item.filing.filedAt <= annual.filedAt) continue;
    if (annual.filingId === item.filing.id) continue;

    const changed: FigureKey[] = [];
    for (const key of FIGURE_KEYS) {
      const newValue = comps[key];
      const currentValue = getAnnualFigure(annual, key);
      if (newValue !== null && currentValue !== null && Math.abs(newValue - currentValue) > 2) changed.push(key);
    }
    if (changed.length === 0) continue;

    const firstRevenue = annual.originalRevenue;
    const firstProfit = annual.originalNetProfit;

    for (const key of FIGURE_KEYS) {
      const newValue = comps[key];
      if (newValue !== null) setAnnualFigure(annual, key, newValue);
    }
    annual.netMarginPct = netMarginPct(annual.revenue, annual.netProfit);
    annual.restated = true;
    annual.restatedByFilingId = item.filing.id;

    const laterLabel = fyLabel(item.fyStart);
    const otherChanged = changed
      .filter((key) => key !== 'revenueFromOperations' && key !== 'netProfit')
      .map((key) => FIGURE_LABELS[key]);
    const revenueDelta =
      annual.revenue !== null && firstRevenue !== null ? annual.revenue - firstRevenue : null;
    const profitDelta =
      annual.netProfit !== null && firstProfit !== null ? annual.netProfit - firstProfit : null;

    addTag(tagsByFiling, item.filing.id, `Restates ${fyLabel(priorFy)}`, 'info');
    addTag(tagsByFiling, annual.filingId, `Restated in ${laterLabel}`, 'info');

    const evidence: EvidenceRow[] = [
      {
        label: `First reported (${fyLabel(priorFy)} AOC-4, ${annual.filingId})`,
        value: `Revenue ${formatCompactRupees(firstRevenue)} · Net profit ${formatCompactRupees(firstProfit)}`,
      },
      {
        label: `Restated comparative (${laterLabel} AOC-4, ${item.filing.id})`,
        value: `Revenue ${formatCompactRupees(annual.revenue)} · Net profit ${formatCompactRupees(annual.netProfit)}`,
      },
      {
        label: 'Change',
        value: `Revenue ${formatCompactRupees(revenueDelta)} · Net profit ${formatCompactRupees(profitDelta)}${
          otherChanged.length > 0 ? ` · also ${joinList(otherChanged)}` : ''
        }`,
      },
    ];

    findings.push({
      code: 'RESTATEMENT',
      kind: 'adjusted',
      impact: 'medium',
      fyStart: priorFy,
      title: `${fyLabel(priorFy)} was restated in a later filing`,
      whatWeFound: `The ${laterLabel} AOC-4 restates ${fyLabel(priorFy)}: revenue moves from ${formatCompactRupees(
        firstRevenue,
      )} to ${formatCompactRupees(annual.revenue)}, and net profit from ${formatCompactRupees(
        firstProfit,
      )} to ${formatCompactRupees(annual.netProfit)}. The latest filing is the company’s updated figure for that year.`,
      whatWeDid: `Used the restated comparative for ${fyLabel(priorFy)} in the charts and growth calculations, and marked the year “Restated”. The original filing’s figures stay visible in this evidence and in the raw filing list.`,
      whyItMatters:
        'A restatement changes the base you compare later years against. Keeping the old figure would flatter or penalise the wrong year.',
      evidence,
      filingIds: [item.filing.id, annual.filingId],
    });
  }

  /* ---------- 8. Missing financial years ---------- */
  const aocYears = [...annualByFy.keys()].sort((a, b) => a - b);
  const missingYearSet = new Set<number>();

  if (aocYears.length === 0) {
    const usedCount = canonical.length;
    findings.push({
      code: 'NO_FINANCIAL_STATEMENTS',
      kind: 'flagged',
      impact: 'high',
      fyStart: null,
      title: 'No AOC-4 financial statements in this pack',
      whatWeFound: `The pack has ${usedCount} filing${usedCount === 1 ? '' : 's'}, but none of them is an AOC-4 with financial figures.`,
      whatWeDid:
        'Built the filing timeline only. No revenue or profit chart is shown because there are no audited figures to base it on.',
      whyItMatters:
        'A money story needs financial statements. Reading numbers from other forms would be a guess dressed up as a fact.',
      evidence: [
        { label: 'Filings in pack', value: String(usedCount) },
        { label: 'AOC-4 with figures', value: '0' },
        { label: 'What is shown', value: 'Filing timeline only' },
      ],
      filingIds: [],
    });
  } else {
    for (let fy = aocYears[0]; fy <= aocYears[aocYears.length - 1]; fy += 1) {
      if (annualByFy.has(fy)) continue;
      missingYearSet.add(fy);
      const otherFilings = working.filter((item) => item.fyStart === fy && !isAocForm(item.filing.form));
      const otherText = otherFilings.length
        ? `${otherFilings.map((item) => `${item.filing.form} (${item.filing.id})`).join(', ')}`
        : 'None';
      findings.push({
        code: 'MISSING_FINANCIAL_YEAR',
        kind: 'flagged',
        impact: 'high',
        fyStart: fy,
        title: `No audited financial statements for ${fyLabel(fy)}`,
        whatWeFound: `There is no AOC-4 with financial figures for ${fyLabel(fy)} in the pack, even though filings exist before and after it.${
          otherFilings.length ? ' Other filings for the year are present, but they do not carry the profit-and-loss figures.' : ''
        }`,
        whatWeDid: `Left ${fyLabel(fy)} blank in the charts and growth calculations. We did not estimate or interpolate a figure.`,
        whyItMatters:
          'A missing year hides what happened between two numbers. Filling it in would make the trend look more complete than the record allows.',
        evidence: [
          { label: 'AOC-4 with figures', value: 'None' },
          { label: 'Previous AOC-4 on file', value: fyLabel(fy - 1) },
          { label: 'Next AOC-4 on file', value: fyLabel(fy + 1) },
          { label: 'Other filings in the year', value: otherText },
        ],
        filingIds: otherFilings.map((item) => item.filing.id),
      });
    }
  }

  /* ---------- 9. Director appointment dates that disagree ---------- */
  const appointmentsByDin = new Map<string, WorkingFiling[]>();
  for (const item of working) {
    if (item.filing.directorChange?.changeType !== 'appointment') continue;
    const key = item.filing.directorChange.din.trim().toUpperCase();
    const list = appointmentsByDin.get(key) ?? [];
    list.push(item);
    appointmentsByDin.set(key, list);
  }

  interface DirectorConflict {
    din: string;
    name: string;
    dir12: WorkingFiling;
    effectiveDate: string;
    mismatches: { working: WorkingFiling; date: string }[];
    matches: { working: WorkingFiling; date: string }[];
  }
  const conflicts = new Map<string, DirectorConflict>();

  for (const item of working) {
    const annualReturn = item.filing.annualReturn;
    if (!annualReturn) continue;
    for (const director of annualReturn.directors) {
      if (!director.appointedOn) continue;
      const key = director.din.trim().toUpperCase();
      const candidates = (appointmentsByDin.get(key) ?? []).filter(
        (app) => app.filing.directorChange!.effectiveDate <= item.filing.filedAt,
      );
      if (candidates.length === 0) continue;
      const dir12 = [...candidates].sort(
        (a, b) =>
          b.filing.directorChange!.effectiveDate.localeCompare(a.filing.directorChange!.effectiveDate) ||
          b.filing.filedAt.localeCompare(a.filing.filedAt),
      )[0];
      const effectiveDate = dir12.filing.directorChange!.effectiveDate;
      const entry = conflicts.get(key) ?? {
        din: director.din,
        name: director.name,
        dir12,
        effectiveDate,
        mismatches: [],
        matches: [],
      };
      if (director.appointedOn !== effectiveDate) {
        entry.mismatches.push({ working: item, date: director.appointedOn });
      } else {
        entry.matches.push({ working: item, date: director.appointedOn });
      }
      conflicts.set(key, entry);
    }
  }

  const directorConflictDins = new Set<string>();
  for (const [key, conflict] of conflicts) {
    if (conflict.mismatches.length === 0) continue;
    directorConflictDins.add(key);
    const dir12 = conflict.dir12;
    const mismatches = [...conflict.mismatches].sort((a, b) => a.working.fyStart - b.working.fyStart);
    const firstMismatch = mismatches[0];
    for (const mismatch of mismatches) addTag(tagsByFiling, mismatch.working.filing.id, 'Director date conflict', 'warn');

    const evidence: EvidenceRow[] = [
      {
        label: `DIR-12 (${dir12.filing.id}, filed ${formatDate(dir12.filing.filedAt)})`,
        value: `Appointment effective ${formatDate(conflict.effectiveDate)}`,
      },
      ...mismatches.map((mismatch) => ({
        label: `${mismatch.working.filing.form} (${mismatch.working.filing.id}, ${fyLabel(mismatch.working.fyStart)})`,
        value: `Lists ${formatDate(mismatch.date)} as the appointment date`,
      })),
    ];
    const laterMatch = [...conflict.matches].sort((a, b) => b.working.fyStart - a.working.fyStart)[0];
    if (laterMatch) {
      evidence.push({
        label: `Later ${laterMatch.working.filing.form} (${laterMatch.working.filing.id}, ${fyLabel(laterMatch.working.fyStart)})`,
        value: `Agrees with DIR-12: ${formatDate(laterMatch.date)}`,
      });
    }

    findings.push({
      code: 'DIRECTOR_DATE_CONFLICT',
      kind: 'flagged',
      impact: 'medium',
      fyStart: firstMismatch.working.fyStart,
      title: `Two filings give different appointment dates for ${conflict.name}`,
      whatWeFound: `A DIR-12 says ${conflict.name} was appointed with effect from ${formatDate(
        conflict.effectiveDate,
      )}. The ${firstMismatch.working.filing.form} for ${fyLabel(firstMismatch.working.fyStart)} lists ${formatDate(
        firstMismatch.date,
      )} as the appointment date.${
        laterMatch ? ` A later ${laterMatch.working.filing.form} agrees with the DIR-12.` : ''
      }`,
      whatWeDid:
        'Did not choose a date. The timeline marks the appointment as a date conflict to verify, and no tenure is calculated from it.',
      whyItMatters:
        'A director’s appointment date matters for compliance records and sign-offs. When two official filings disagree, the reader should see the conflict instead of a confident guess.',
      evidence,
      filingIds: [dir12.filing.id, ...mismatches.map((mismatch) => mismatch.working.filing.id)],
    });
  }

  /* ---------- 10. Late annual filings ---------- */
  for (const item of working) {
    const filing = item.filing;
    const aoc = isAocForm(filing.form);
    const mgt = isMgtForm(filing.form);
    if ((!aoc && !mgt) || !filing.agmDate) continue;
    const allowedDays = aoc ? 30 : 60;
    const dueDate = addDays(filing.agmDate, allowedDays);
    const daysLate = daysBetween(dueDate, filing.filedAt);
    if (daysLate <= 0) continue;

    const extraFee = filing.additionalFee ?? 0;
    addTag(tagsByFiling, filing.id, `Late by ${daysLate} days`, 'warn');
    findings.push({
      code: 'LATE_FILING',
      kind: 'compliance',
      impact: daysLate > 90 ? 'high' : 'medium',
      fyStart: item.fyStart,
      title: `The ${fyLabel(item.fyStart)} ${filing.form} was filed ${daysLate} days late`,
      whatWeFound: `The AGM was held on ${formatDate(filing.agmDate)}. ${filing.form} was due ${formatDate(
        dueDate,
      )} (${allowedDays} days later) and was filed on ${formatDate(filing.filedAt)} — ${daysLate} days late.${
        extraFee > 0 ? ` The filing records an additional fee of ${formatRupees(extraFee)}.` : ''
      }`,
      whatWeDid:
        'Kept the filing in the story and marked it late. A late filing does not change the figures, but it is a compliance signal worth knowing.',
      whyItMatters:
        'Late annual filings can bring additional fees and awkward questions during a loan, investment or acquisition check.',
      evidence: [
        { label: 'AGM date', value: formatDate(filing.agmDate) },
        { label: 'Due date', value: formatDate(dueDate) },
        { label: 'Filed on', value: formatDate(filing.filedAt) },
        { label: 'Days late', value: String(daysLate) },
        { label: 'Additional fee', value: extraFee > 0 ? formatRupees(extraFee) : 'None recorded' },
      ],
      filingIds: [filing.id],
    });
  }

  /* ---------- 11. Order findings: year first, then type ---------- */
  findings.sort((a, b) => {
    const aYear = a.fyStart ?? Number.MAX_SAFE_INTEGER;
    const bYear = b.fyStart ?? Number.MAX_SAFE_INTEGER;
    return aYear - bYear || FINDING_PRIORITY[a.code] - FINDING_PRIORITY[b.code];
  });

  /* ---------- 12. Timeline events ---------- */
  const eventsByFy = new Map<number, YearEvent[]>();
  const pushEvent = (fyStart: number, event: YearEvent): void => {
    const list = eventsByFy.get(fyStart) ?? [];
    list.push(event);
    eventsByFy.set(fyStart, list);
  };

  for (const item of working) {
    const filing = item.filing;

    if (filing.directorChange) {
      const change: DirectorChangePayload = filing.directorChange;
      let title: string;
      if (change.changeType === 'appointment') {
        title = `${change.directorName} appointed${change.designation ? ` as ${change.designation}` : ''}`;
      } else if (change.changeType === 'cessation') {
        title = `${change.directorName} ceased to be a director${change.designation ? ` (${change.designation})` : ''}`;
      } else {
        title = `${change.directorName}: director record updated`;
      }
      const hasConflict =
        change.changeType === 'appointment' && directorConflictDins.has(change.din.trim().toUpperCase());
      pushEvent(item.fyStart, {
        date: change.effectiveDate,
        kind: 'director',
        title,
        detail: `Effective ${formatDate(change.effectiveDate)} · DIR-12 filed ${formatDate(filing.filedAt)}`,
        flag: hasConflict ? 'Date conflict flagged — needs verification' : undefined,
        filingId: filing.id,
      });
    }

    if (filing.charge) {
      const charge: ChargePayload = filing.charge;
      let title: string;
      let detail: string;
      const amount = charge.amount === null ? 'Amount not stated' : formatCompactRupees(charge.amount);
      if (charge.chargeType === 'creation') {
        title = `Charge created in favour of ${charge.holderName}`;
        detail = `${amount} · effective ${formatDate(charge.effectiveDate)} · CHG-1 filed ${formatDate(filing.filedAt)}`;
      } else if (charge.chargeType === 'modification') {
        title = `Charge modified — ${charge.holderName}`;
        detail = `${amount} · effective ${formatDate(charge.effectiveDate)} · filed ${formatDate(filing.filedAt)}`;
      } else {
        title = `Charge satisfied — ${charge.holderName}`;
        detail = `${amount} released · effective ${formatDate(charge.effectiveDate)} · CHG-4 filed ${formatDate(filing.filedAt)}`;
      }
      pushEvent(item.fyStart, {
        date: charge.effectiveDate,
        kind: 'charge',
        title,
        detail,
        filingId: filing.id,
      });
    }
  }

  for (const fy of missingYearSet) {
    pushEvent(fy, {
      date: `${fy}-04-01`,
      kind: 'gap',
      title: `No audited financial statements for ${fyLabel(fy)}`,
      detail: 'Revenue and profit are left blank. We have not estimated them.',
    });
  }

  /* ---------- 13. Story ---------- */
  const story = buildStoryModel({ eventsByFy, annualByFy, findings });

  /* ---------- 14. Filing list, counts and report ---------- */
  const filingRows = [...pack.filings]
    .sort((a, b) => b.filedAt.localeCompare(a.filedAt) || a.id.localeCompare(b.id))
    .map((filing) => ({ filing, tags: tagsByFiling.get(filing.id) ?? [] }));

  const findingCounts: Record<FindingKind, number> = { adjusted: 0, flagged: 0, compliance: 0 };
  for (const finding of findings) findingCounts[finding.kind] += 1;

  return {
    pack,
    findings,
    financialYears: [...annualByFy.values()].sort((a, b) => a.fyStart - b.fyStart),
    story,
    filings: filingRows,
    rawCount: pack.filings.length,
    usedCount: canonical.length,
    duplicateCount: pack.filings.length - canonical.length,
    findingCounts,
  };
}
