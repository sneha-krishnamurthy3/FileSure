import { describe, expect, it } from 'vitest';
import { analyzePack } from '../src/domain/analyze';
import type { FilingPack } from '../src/domain/types';
import { loadValid } from './helpers';

function aocPack(pack: FilingPack, fyStart: number) {
  return {
    ...pack,
    filings: pack.filings.filter((filing) => filing.form === 'AOC-4' && filing.periodEnd === `${fyStart + 1}-03-31`),
  };
}

describe('long pack — 24 years, 99 filings, very long names', () => {
  const pack = loadValid('public/samples/large.json');
  const report = analyzePack(pack);

  it('stays clean across 24 years of continuous data', () => {
    expect(report.findings).toEqual([]);
    expect(report.rawCount).toBe(99);
    expect(report.usedCount).toBe(99);
    expect(report.story.years).toHaveLength(24);
    expect(report.story.years[0].fyLabel).toBe('FY 2001-02');
    expect(report.story.years[23].fyLabel).toBe('FY 2024-25');
    expect(report.story.revenueSeries).toHaveLength(24);
    expect(report.story.revenueSeries.every((point) => point.value !== null && point.value > 0)).toBe(true);
    expect(report.story.missingYears).toEqual([]);
    expect(report.story.overall?.spanYears).toBe(23);
    expect(report.story.headline).toContain('in 23 years');
    expect(report.story.headline).toContain('fold');
    expect(report.story.gap?.rows).toHaveLength(2);
    expect(report.pack.company.name.length).toBeGreaterThan(70);
    expect(Number.isFinite(report.story.overall?.revenueCagrPct ?? NaN)).toBe(true);
  });

  it('keeps all timeline events and every filing row available', () => {
    expect(report.filings).toHaveLength(99);
    const chargeEvents = report.story.years.flatMap((year) => year.events).filter((event) => event.kind === 'charge');
    expect(chargeEvents).toHaveLength(3);
    expect(report.story.years.every((year) => year.hasFinancials)).toBe(true);
  });
});

describe('single-year pack', () => {
  const clean = loadValid('public/samples/clean.json');
  const oneYear = aocPack(clean, 2024);
  const aoc = oneYear.filings[0];
  if (aoc.financials) delete aoc.financials.comparatives;
  const report = analyzePack(oneYear);

  it('does not invent a trend or a CAGR from one year', () => {
    expect(report.findings).toEqual([]);
    expect(report.financialYears).toHaveLength(1);
    expect(report.story.hasFinancials).toBe(true);
    expect(report.story.overall).toBeNull();
    expect(report.story.gap).toBeNull();
    expect(report.story.years).toHaveLength(1);
    expect(report.story.headline).toBe('One year of numbers: ₹50.1 cr revenue, 13.8% net margin');
    expect(report.story.summary).toContain('only year with audited financials');
    expect(report.story.summary).toContain('no trend to calculate yet');
    expect(report.story.kpis[0].detail).toBe('First year on file');
    expect(report.story.kpis[3].value).toBe('—');
    expect(report.story.kpis[3].detail).toBe('Needs two years of figures');
    expect(report.story.years[0].headline).toContain('The starting point');
    expect(report.story.years[0].narrative).toContain('only year with audited financials');
  });
});

describe('loss-making year', () => {
  const pack = loadValid('public/samples/clean.json');
  const lossPack: FilingPack = JSON.parse(JSON.stringify(pack)) as FilingPack;
  const latest = lossPack.filings.find((filing) => filing.form === 'AOC-4' && filing.periodEnd === '2025-03-31');
  if (!latest?.financials) throw new Error('missing fixture filing');
  // Turn FY 2024-25 into a loss while keeping every arithmetic identity true.
  latest.financials.totalExpenses = (latest.financials.totalIncome ?? 0) + 12_500_000;
  latest.financials.profitBeforeTax = -12_500_000;
  latest.financials.taxExpense = 0;
  latest.financials.netProfit = -12_500_000;
  const report = analyzePack(lossPack);

  it('describes a swing to loss without NaN or false findings', () => {
    const { story } = report;
    expect(report.findings).toEqual([]);
    expect(story.latest?.netProfit).toBe(-12_500_000);
    expect(story.latest?.netMarginPct).toBeCloseTo(-2.495, 2);
    expect(story.headline).toBe('Revenue grew 76% in three years. Profit swung to a loss.');
    expect(story.summary).toContain('swung to a net loss of ₹1.25 crore');
    expect(story.kpis[1]).toMatchObject({
      id: 'profit',
      label: 'Net loss · FY 2024-25',
      value: '₹1.25 cr',
      tone: 'negative',
    });
    expect(story.gap?.title).toBe('Revenue grew, profit went backwards');
    expect(story.profitSeries[3].value).toBe(-12_500_000);
    expect(story.years[3].headline).toBe('Revenue grew 21.6%, but the year ended in a loss');
    expect(story.years[3].narrative).toContain('Net profit swung to a loss of ₹1.25 crore.');
    expect(serialiased(report)).not.toMatch(/NaN|Infinity|undefined/);
  });
});

describe('filings but no financial statements', () => {
  const clean = loadValid('public/samples/clean.json');
  const pack: FilingPack = {
    ...clean,
    filings: clean.filings.filter((filing) => filing.form === 'MGT-7A'),
  };
  const report = analyzePack(pack);

  it('shows a clear no-financials state and one flagged finding', () => {
    expect(report.findings.map((item) => item.code)).toEqual(['NO_FINANCIAL_STATEMENTS']);
    expect(report.story.hasFinancials).toBe(false);
    expect(report.story.kpis).toEqual([]);
    expect(report.story.revenueSeries).toEqual([]);
    expect(report.story.headline).toBe('No financial statements in this pack');
    expect(report.story.years.every((year) => !year.hasFinancials)).toBe(true);
  });
});

function serialiased(value: unknown): string {
  return JSON.stringify(value);
}
