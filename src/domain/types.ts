/* ------------------------------------------------------------------ */
/*  Raw filing pack — the shape of the JSON we accept and download.    */
/* ------------------------------------------------------------------ */

export type MoneyUnit = 'INR' | 'INR_THOUSAND' | 'INR_LAKH';

export interface FinancialFigures {
  revenueFromOperations?: number | null;
  otherIncome?: number | null;
  totalIncome?: number | null;
  totalExpenses?: number | null;
  profitBeforeTax?: number | null;
  taxExpense?: number | null;
  netProfit?: number | null;
  financeCosts?: number | null;
}

export interface ComparativeFigures extends FinancialFigures {
  periodEnd: string;
}

export interface FinancialsPayload extends FinancialFigures {
  unit: MoneyUnit;
  comparatives?: ComparativeFigures | null;
}

export interface ReturnDirector {
  name: string;
  din: string;
  designation?: string;
  appointedOn?: string | null;
}

export interface AnnualReturnPayload {
  directors: ReturnDirector[];
}

export interface DirectorChangePayload {
  directorName: string;
  din: string;
  changeType: 'appointment' | 'cessation' | 'other';
  effectiveDate: string;
  designation?: string;
}

export interface ChargePayload {
  chargeId: string;
  holderName: string;
  amount: number | null;
  chargeType: 'creation' | 'modification' | 'satisfaction';
  effectiveDate: string;
}

export interface Filing {
  id: string;
  srn: string;
  form: string;
  filedAt: string;
  periodLabel?: string;
  periodEnd?: string;
  agmDate?: string;
  status?: string;
  normalFee?: number;
  additionalFee?: number;
  summary?: string;
  financials?: FinancialsPayload | null;
  annualReturn?: AnnualReturnPayload | null;
  directorChange?: DirectorChangePayload | null;
  charge?: ChargePayload | null;
}

export interface Company {
  name: string;
  cin?: string;
  llpin?: string;
  status?: string;
  incorporatedOn?: string;
  industry?: string;
  registeredOffice?: string;
  authorisedCapital?: number | null;
  paidUpCapital?: number | null;
  directors?: ReturnDirector[];
}

export interface FilingPack {
  meta?: {
    schemaVersion?: string;
    title?: string;
    generatedAt?: string;
    disclaimer?: string;
  };
  company: Company;
  filings: Filing[];
}

/* ------------------------------------------------------------------ */
/*  Findings — every data-quality decision the page can explain.       */
/* ------------------------------------------------------------------ */

export type FindingKind = 'adjusted' | 'flagged' | 'compliance';

export type FindingCode =
  | 'DUPLICATE_FILING'
  | 'CONFLICTING_FILINGS'
  | 'UNIT_MISLABEL'
  | 'PERIOD_LABEL_MISMATCH'
  | 'MULTIPLE_FINANCIAL_STATEMENTS'
  | 'ARITHMETIC_ERROR'
  | 'RESTATEMENT'
  | 'MISSING_FINANCIAL_YEAR'
  | 'NO_FINANCIAL_STATEMENTS'
  | 'DIRECTOR_DATE_CONFLICT'
  | 'LATE_FILING';

export type Impact = 'high' | 'medium' | 'low';

export interface EvidenceRow {
  label: string;
  value: string;
}

export interface Finding {
  code: FindingCode;
  kind: FindingKind;
  impact: Impact;
  /** Financial year in which the reader should place this finding. */
  fyStart: number | null;
  title: string;
  whatWeFound: string;
  whatWeDid: string;
  whyItMatters: string;
  evidence: EvidenceRow[];
  filingIds: string[];
}

/* ------------------------------------------------------------------ */
/*  Normalised financials, story model and final report.               */
/* ------------------------------------------------------------------ */

export interface AnnualFigures {
  fyStart: number;
  fyLabel: string;
  filingId: string;
  filedAt: string;
  revenue: number | null;
  netProfit: number | null;
  profitBeforeTax: number | null;
  taxExpense: number | null;
  financeCosts: number | null;
  totalIncome: number | null;
  totalExpenses: number | null;
  otherIncome: number | null;
  netMarginPct: number | null;
  /** True when a later AOC-4 comparative changed this year's figures. */
  restated: boolean;
  restatedByFilingId: string | null;
  originalRevenue: number | null;
  originalNetProfit: number | null;
  netProfitCorrected: boolean;
  unitCorrected: boolean;
  labelCorrected: boolean;
}

export interface SeriesPoint {
  fyStart: number;
  fyLabel: string;
  shortLabel: string;
  value: number | null;
  restated: boolean;
  corrected: boolean;
}

export type YearEventKind = 'director' | 'charge' | 'filing' | 'gap';

export interface YearEvent {
  date: string;
  kind: YearEventKind;
  title: string;
  detail?: string;
  flag?: string;
  filingId?: string;
}

export interface YearStory {
  fyStart: number;
  fyLabel: string;
  shortLabel: string;
  hasFinancials: boolean;
  figures: AnnualFigures | null;
  headline: string;
  narrative: string;
  events: YearEvent[];
  findingCodes: FindingCode[];
  isRestated: boolean;
  unitCorrected: boolean;
  netProfitCorrected: boolean;
  labelCorrected: boolean;
  isMissing: boolean;
}

export type Tone = 'positive' | 'negative' | 'neutral';

export interface Kpi {
  id: string;
  label: string;
  value: string;
  detail: string;
  tone: Tone;
  featured?: boolean;
}

export interface OverallChange {
  fromFyStart: number;
  toFyStart: number;
  fromLabel: string;
  toLabel: string;
  spanYears: number;
  revenuePct: number | null;
  profitPct: number | null;
  marginChangePp: number | null;
  revenueCagrPct: number | null;
  profitCagrPct: number | null;
}

export interface GapRow {
  label: string;
  pct: number;
  display: string;
  tone: 'revenue' | 'profit';
}

export interface GapStory {
  title: string;
  body: string;
  baseLabel: string;
  rows: GapRow[];
}

export interface StoryModel {
  headline: string;
  summary: string;
  kpis: Kpi[];
  first: AnnualFigures | null;
  latest: AnnualFigures | null;
  overall: OverallChange | null;
  gap: GapStory | null;
  years: YearStory[];
  revenueSeries: SeriesPoint[];
  profitSeries: SeriesPoint[];
  missingYears: number[];
  hasFinancials: boolean;
}

export interface FilingTag {
  label: string;
  tone: 'neutral' | 'warn' | 'info' | 'good';
}

export interface FilingRow {
  filing: Filing;
  tags: FilingTag[];
}

export interface Report {
  pack: FilingPack;
  findings: Finding[];
  financialYears: AnnualFigures[];
  story: StoryModel;
  filings: FilingRow[];
  rawCount: number;
  usedCount: number;
  duplicateCount: number;
  findingCounts: Record<FindingKind, number>;
}

/* ------------------------------------------------------------------ */
/*  Friendly input errors.                                             */
/* ------------------------------------------------------------------ */

export interface InputProblem {
  path: string;
  message: string;
}

export interface LoadedError {
  title: string;
  message: string;
  details?: string;
  problems?: InputProblem[];
}
