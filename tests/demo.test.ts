import { describe, expect, it } from 'vitest';
import { analyzePack } from '../src/domain/analyze';
import type { FilingPack, Finding } from '../src/domain/types';
import { clone, loadValid } from './helpers';

const DEMO = 'public/data/filings.json';

function demoReport() {
  return analyzePack(loadValid(DEMO));
}

function finding(report: ReturnType<typeof demoReport>, code: Finding['code']): Finding {
  const matches = report.findings.filter((item) => item.code === code);
  expect(matches, `expected exactly one ${code}`).toHaveLength(1);
  return matches[0];
}

function filingTags(report: ReturnType<typeof demoReport>, id: string): string[] {
  return report.filings.find((row) => row.filing.id === id)?.tags.map((tag) => tag.label) ?? [];
}

describe('Kaveri Cold Chain demo pack', () => {
  it('finds exactly the eight planted problems, in chronological order', () => {
    const report = demoReport();
    expect(report.findings.map((item) => item.code)).toEqual([
      'UNIT_MISLABEL', // FY 2020-21
      'MISSING_FINANCIAL_YEAR', // FY 2021-22
      'ARITHMETIC_ERROR', // FY 2022-23
      'LATE_FILING', // FY 2022-23
      'DUPLICATE_FILING', // FY 2023-24
      'RESTATEMENT', // FY 2023-24
      'DIRECTOR_DATE_CONFLICT', // FY 2023-24
      'PERIOD_LABEL_MISMATCH', // FY 2024-25
    ]);
    expect(report.findingCounts).toEqual({ adjusted: 5, flagged: 2, compliance: 1 });
    expect(report.findings.map((item) => item.fyStart)).toEqual([2020, 2021, 2022, 2022, 2023, 2023, 2023, 2024]);
    for (const item of report.findings) {
      expect(item.title.length).toBeGreaterThan(10);
      expect(item.whatWeFound.length).toBeGreaterThan(20);
      expect(item.whatWeDid.length).toBeGreaterThan(20);
      expect(item.whyItMatters.length).toBeGreaterThan(20);
      expect(item.evidence.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('links every finding to real filings and never mutates the raw pack', () => {
    const pack = loadValid(DEMO);
    const before = JSON.stringify(pack);
    const report = analyzePack(pack);
    const ids = new Set(pack.filings.map((filing) => filing.id));
    for (const item of report.findings) {
      for (const id of item.filingIds) expect(ids.has(id), `${item.code} → ${id}`).toBe(true);
    }
    expect(JSON.stringify(pack)).toBe(before);
    expect(report.findings.every((item) => item.filingIds.length > 0)).toBe(true);
  });

  it('separates raw, duplicated and used filing counts', () => {
    const report = demoReport();
    expect(report.rawCount).toBe(21);
    expect(report.usedCount).toBe(20);
    expect(report.duplicateCount).toBe(1);
    expect(report.filings).toHaveLength(21);
    expect(report.filings[0].filing.filedAt >= report.filings[report.filings.length - 1].filing.filedAt).toBe(true);
  });

  it('removes the repeated AOC-4 and says so', () => {
    const report = demoReport();
    const item = finding(report, 'DUPLICATE_FILING');
    expect(item.kind).toBe('adjusted');
    expect(item.fyStart).toBe(2023);
    expect(item.title).toBe('The same filing appears twice');
    expect(item.whatWeFound).toContain('AA2410220');
    expect(item.evidence).toContainEqual({ label: 'Kept for analysis', value: 'FIL-016' });
    expect(item.evidence).toContainEqual({ label: 'Excluded as duplicates', value: 'FIL-017' });
    expect(filingTags(report, 'FIL-017')).toContain('Duplicate — excluded');
    expect(filingTags(report, 'FIL-016')).not.toContain('Duplicate — excluded');
  });

  it('rescales the mislabelled FY 2020-21 figures by 1,000 and keeps ratios intact', () => {
    const report = demoReport();
    const item = finding(report, 'UNIT_MISLABEL');
    expect(item.kind).toBe('adjusted');
    expect(item.fyStart).toBe(2020);
    expect(item.impact).toBe('high');
    expect(item.whatWeDid).toContain('×1,000');
    expect(item.evidence).toContainEqual({ label: 'Revenue as stated', value: '₹3,69,000' });
    expect(item.evidence).toContainEqual({
      label: 'Revenue after correction',
      value: '₹36,90,00,000 (₹36.9 cr)',
    });
    expect(filingTags(report, 'FIL-006')).toContain('Unit corrected');

    const fy21 = report.financialYears.find((year) => year.fyStart === 2020);
    expect(fy21?.revenue).toBe(369_000_000);
    expect(fy21?.netProfit).toBe(24_100_000);
    expect(fy21?.unitCorrected).toBe(true);
    // The comparative inside the same filing was scaled too, so it must NOT be
    // mistaken for a restatement of FY 2019-20.
    expect(fy21?.netMarginPct).toBeCloseTo(6.5312, 3);
    expect(report.findings.filter((f) => f.code === 'RESTATEMENT')).toHaveLength(1);
  });

  it('places the mislabelled FY 2024-25 filing by its period-end date', () => {
    const report = demoReport();
    const item = finding(report, 'PERIOD_LABEL_MISMATCH');
    expect(item.kind).toBe('adjusted');
    expect(item.fyStart).toBe(2024);
    expect(item.whatWeFound).toContain('FY 2023-24');
    expect(item.whatWeFound).toContain('31 Mar 2025');
    expect(item.evidence).toContainEqual({ label: 'Used for analysis', value: 'FY 2024-25' });
    expect(filingTags(report, 'FIL-020')).toContain('Period label corrected');

    const fy25 = report.financialYears.find((year) => year.fyStart === 2024);
    expect(fy25?.revenue).toBe(861_000_000);
    expect(fy25?.labelCorrected).toBe(true);
    // The FY 2023-24 filing keeps its own place in the series.
    const fy24 = report.financialYears.find((year) => year.fyStart === 2023);
    expect(fy24?.filedAt).toBe('2024-10-25');
  });

  it('uses the restated FY 2023-24 comparative in the headline series and shows the original', () => {
    const report = demoReport();
    const item = finding(report, 'RESTATEMENT');
    expect(item.kind).toBe('adjusted');
    expect(item.fyStart).toBe(2023);
    expect(item.filingIds).toEqual(['FIL-020', 'FIL-016']);
    expect(item.whatWeFound).toContain('₹78.4 cr');
    expect(item.whatWeFound).toContain('₹77.85 cr');
    expect(item.whatWeFound).toContain('₹5.62 cr');
    expect(item.whatWeFound).toContain('₹5.49 cr');
    expect(filingTags(report, 'FIL-020')).toContain('Restates FY 2023-24');
    expect(filingTags(report, 'FIL-016')).toContain('Restated in FY 2024-25');

    const fy24 = report.financialYears.find((year) => year.fyStart === 2023);
    expect(fy24?.revenue).toBe(778_500_000);
    expect(fy24?.netProfit).toBe(54_900_000);
    expect(fy24?.restated).toBe(true);
    expect(fy24?.restatedByFilingId).toBe('FIL-020');
    expect(fy24?.originalRevenue).toBe(784_000_000);
    expect(fy24?.originalNetProfit).toBe(56_200_000);
    // The FY 2022-23 comparative in FIL-016 already uses the corrected net profit (5.32),
    // so it must not be reported as a second restatement.
    const fy23 = report.financialYears.find((year) => year.fyStart === 2022);
    expect(fy23?.netProfit).toBe(53_200_000);
  });

  it('leaves FY 2021-22 as an honest gap, not an estimate', () => {
    const report = demoReport();
    const item = finding(report, 'MISSING_FINANCIAL_YEAR');
    expect(item.kind).toBe('flagged');
    expect(item.fyStart).toBe(2021);
    expect(item.title).toBe('No audited financial statements for FY 2021-22');
    expect(item.evidence).toContainEqual({ label: 'AOC-4 with figures', value: 'None' });
    expect(item.evidence).toContainEqual({ label: 'Previous AOC-4 on file', value: 'FY 2020-21' });
    expect(item.evidence).toContainEqual({ label: 'Next AOC-4 on file', value: 'FY 2022-23' });
    expect(item.evidence.find((row) => row.label === 'Other filings in the year')?.value).toContain('MGT-7A');
    expect(report.financialYears.some((year) => year.fyStart === 2021)).toBe(false);
    expect(report.story.missingYears).toEqual([2021]);
    expect(report.story.revenueSeries.find((point) => point.fyStart === 2021)?.value).toBeNull();
    expect(report.story.profitSeries.find((point) => point.fyStart === 2021)?.value).toBeNull();

    const gapYear = report.story.years.find((year) => year.fyStart === 2021);
    expect(gapYear?.hasFinancials).toBe(false);
    expect(gapYear?.headline).toBe('No audited financial statements on file');
    expect(gapYear?.narrative).toContain('left blank');
    expect(gapYear?.findingCodes).toEqual(['MISSING_FINANCIAL_YEAR']);
    expect(gapYear?.events.some((event) => event.kind === 'gap')).toBe(true);
  });

  it('recomputes net profit for FY 2022-23 from PBT minus tax', () => {
    const report = demoReport();
    const item = finding(report, 'ARITHMETIC_ERROR');
    expect(item.kind).toBe('adjusted');
    expect(item.fyStart).toBe(2022);
    expect(item.whatWeFound).toContain('₹5.18 cr');
    expect(item.whatWeFound).toContain('₹5.32 cr');
    expect(item.whatWeFound).toContain('The lines above it add up.');
    expect(item.evidence).toContainEqual({ label: 'Net profit as filed', value: '₹5,18,00,000' });
    expect(item.evidence).toContainEqual({ label: 'Recomputed: PBT − tax', value: '₹5,32,00,000' });
    expect(item.evidence).toContainEqual({ label: 'Difference', value: 'Understated by ₹14,00,000' });
    expect(filingTags(report, 'FIL-014')).toEqual(expect.arrayContaining(['Net profit corrected', 'Late by 40 days']));

    const fy23 = report.financialYears.find((year) => year.fyStart === 2022);
    expect(fy23?.netProfit).toBe(53_200_000);
    expect(fy23?.netProfitCorrected).toBe(true);
    expect(fy23?.originalNetProfit).toBe(53_200_000); // originalNetProfit is pre-restatement, post-arithmetic
    expect(report.pack.filings.find((filing) => filing.id === 'FIL-014')?.financials?.netProfit).toBe(51_800_000);
  });

  it('flags the director appointment date conflict without picking a date', () => {
    const report = demoReport();
    const item = finding(report, 'DIRECTOR_DATE_CONFLICT');
    expect(item.kind).toBe('flagged');
    expect(item.fyStart).toBe(2023);
    expect(item.title).toBe('Two filings give different appointment dates for Meera Raghavan');
    expect(item.whatWeFound).toContain('15 Jun 2023');
    expect(item.whatWeFound).toContain('1 Apr 2022');
    expect(item.whatWeFound).toContain('A later MGT-7 agrees with the DIR-12.');
    expect(item.whatWeDid).toContain('Did not choose a date');
    expect(item.filingIds).toEqual(['FIL-011', 'FIL-018']);
    expect(item.evidence).toHaveLength(3);
    expect(filingTags(report, 'FIL-018')).toContain('Director date conflict');
    expect(filingTags(report, 'FIL-011')).not.toContain('Director date conflict');

    const fy24 = report.story.years.find((year) => year.fyStart === 2023);
    const appointment = fy24?.events.find((event) => event.title.includes('Meera Raghavan'));
    expect(appointment?.flag).toContain('Date conflict');
    expect(appointment?.title).not.toContain('2022');
    expect(appointment?.detail).toContain('Effective 15 Jun 2023');
  });

  it('marks the FY 2022-23 AOC-4 as 40 days late and keeps the fee on record', () => {
    const report = demoReport();
    const item = finding(report, 'LATE_FILING');
    expect(item.kind).toBe('compliance');
    expect(item.fyStart).toBe(2022);
    expect(item.title).toBe('The FY 2022-23 AOC-4 was filed 40 days late');
    expect(item.whatWeFound).toContain('29 Sep 2023');
    expect(item.whatWeFound).toContain('29 Oct 2023');
    expect(item.whatWeFound).toContain('8 Dec 2023');
    expect(item.whatWeFound).toContain('₹4,000');
    expect(item.evidence).toEqual([
      { label: 'AGM date', value: '29 Sep 2023' },
      { label: 'Due date', value: '29 Oct 2023' },
      { label: 'Filed on', value: '8 Dec 2023' },
      { label: 'Days late', value: '40' },
      { label: 'Additional fee', value: '₹4,000' },
    ]);
    // No other annual filing in the pack is late.
    expect(report.findings.filter((f) => f.code === 'LATE_FILING')).toHaveLength(1);
  });

  it('builds the five-year story from corrected figures', () => {
    const { story } = demoReport();
    expect(story.hasFinancials).toBe(true);
    expect(story.headline).toBe('Revenue doubled in five years. Profit grew just 24%.');
    expect(story.summary).toBe(
      'Between FY 2019-20 and FY 2024-25, revenue rose 102% to ₹86.1 crore, while net profit rose 24% to ₹4.91 crore. Net margin slipped from 9.3% to 5.7% (−3.6 pp).',
    );
    expect(story.first?.fyStart).toBe(2019);
    expect(story.latest?.fyStart).toBe(2024);
    expect(story.latest?.revenue).toBe(861_000_000);
    expect(story.latest?.netProfit).toBe(49_100_000);

    expect(story.overall).not.toBeNull();
    expect(story.overall?.spanYears).toBe(5);
    expect(story.overall?.revenuePct).toBeCloseTo(102.1127, 3);
    expect(story.overall?.profitPct).toBeCloseTo(24.3038, 3);
    expect(story.overall?.marginChangePp).toBeCloseTo(-3.5696, 3);
    expect(story.overall?.revenueCagrPct).toBeCloseTo(15.1115, 3);
    expect(story.overall?.profitCagrPct).toBeCloseTo(4.4472, 3);
  });

  it('builds clear KPI cards and the growth-gap callout', () => {
    const { story } = demoReport();
    expect(story.kpis).toEqual([
      {
        id: 'revenue',
        label: 'Revenue · FY 2024-25',
        value: '₹86.1 cr',
        detail: '▲ 102% since FY 2019-20',
        tone: 'positive',
        featured: true,
      },
      {
        id: 'profit',
        label: 'Net profit · FY 2024-25',
        value: '₹4.91 cr',
        detail: '▲ 24% since FY 2019-20',
        tone: 'positive',
      },
      {
        id: 'margin',
        label: 'Net margin · FY 2024-25',
        value: '5.7%',
        detail: '▼ 3.6 pp since FY 2019-20',
        tone: 'negative',
      },
      {
        id: 'cagr',
        label: '5-year revenue CAGR',
        value: '15.1%',
        detail: 'Profit CAGR 4.4% · behind revenue',
        tone: 'negative',
      },
    ]);

    expect(story.gap?.title).toBe('Revenue grew faster than profit');
    expect(story.gap?.body).toBe(
      'Since FY 2019-20, revenue is up 102% while net profit is up 24%. The gap is what margin pressure looks like.',
    );
    expect(story.gap?.rows.map((row) => row.display)).toEqual(['+102%', '+24%']);
  });

  it('writes the six year cards with the right headline and findings attached', () => {
    const { story } = demoReport();
    expect(story.years.map((year) => year.fyLabel)).toEqual([
      'FY 2019-20',
      'FY 2020-21',
      'FY 2021-22',
      'FY 2022-23',
      'FY 2023-24',
      'FY 2024-25',
    ]);

    const byFy = new Map(story.years.map((year) => [year.fyStart, year]));

    expect(byFy.get(2019)?.headline).toBe('The starting point: ₹42.6 cr revenue, 9.3% net margin');
    expect(byFy.get(2019)?.narrative).toContain('This is the first year with audited financials');
    expect(byFy.get(2019)?.findingCodes).toEqual([]);
    expect(byFy.get(2019)?.events.some((event) => event.kind === 'charge')).toBe(true);

    expect(byFy.get(2020)?.headline).toBe('A tougher year: revenue fell 13.4% and profit fell 39.0%');
    expect(byFy.get(2020)?.narrative).toBe(
      'Revenue fell 13.4% to ₹36.9 crore. Net profit fell 39.0% to ₹2.41 crore. Net margin slipped from 9.3% to 6.5% (−2.7 pp).',
    );
    expect(byFy.get(2020)?.unitCorrected).toBe(true);

    expect(byFy.get(2022)?.headline).toBe('A profitable year — but no year-on-year comparison');
    expect(byFy.get(2022)?.narrative).toContain('Revenue was ₹61.8 crore and net profit ₹5.32 crore');
    expect(byFy.get(2022)?.narrative).toContain('Because FY 2021-22 has no audited financials on file');
    expect(byFy.get(2022)?.findingCodes).toEqual(['ARITHMETIC_ERROR', 'LATE_FILING']);

    expect(byFy.get(2023)?.headline).toBe('Revenue grew 26.0%, but profit grew just 3.2%');
    expect(byFy.get(2023)?.narrative).toBe(
      'Revenue rose 26.0% to ₹77.85 crore. Net profit grew 3.2% to ₹5.49 crore. Net margin slipped from 8.6% to 7.1% (−1.6 pp).',
    );
    expect(byFy.get(2023)?.isRestated).toBe(true);
    expect(byFy.get(2023)?.findingCodes).toEqual(['DUPLICATE_FILING', 'RESTATEMENT', 'DIRECTOR_DATE_CONFLICT']);

    expect(byFy.get(2024)?.headline).toBe('Revenue grew 10.6%, but profit fell 10.6%');
    expect(byFy.get(2024)?.narrative).toBe(
      'Revenue rose 10.6% to ₹86.1 crore. Net profit fell 10.6% to ₹4.91 crore. Net margin slipped from 7.1% to 5.7% (−1.3 pp).',
    );
    expect(byFy.get(2024)?.labelCorrected).toBe(true);
    expect(byFy.get(2024)?.findingCodes).toEqual(['PERIOD_LABEL_MISMATCH']);
  });

  it('keeps the chart series aligned with corrected, restated and missing values', () => {
    const { story } = demoReport();
    expect(story.revenueSeries.map((point) => [point.fyStart, point.value])).toEqual([
      [2019, 426_000_000],
      [2020, 369_000_000],
      [2021, null],
      [2022, 618_000_000],
      [2023, 778_500_000],
      [2024, 861_000_000],
    ]);
    expect(story.profitSeries.map((point) => [point.fyStart, point.value])).toEqual([
      [2019, 39_500_000],
      [2020, 24_100_000],
      [2021, null],
      [2022, 53_200_000],
      [2023, 54_900_000],
      [2024, 49_100_000],
    ]);
    const fy24 = story.revenueSeries.find((point) => point.fyStart === 2023);
    expect(fy24?.restated).toBe(true);
    expect(fy24?.corrected).toBe(false);
  });
});

describe('extra rule coverage', () => {
  it('flags two different records sharing one SRN instead of silently deduplicating', () => {
    const pack: FilingPack = clone(loadValid('public/data/filings.json'));
    // FIL-017 is an exact duplicate of FIL-016. Change its summary so the SRN
    // clashes but the content is no longer identical.
    const duplicate = pack.filings.find((filing) => filing.id === 'FIL-017');
    if (!duplicate) throw new Error('missing fixture filing');
    duplicate.summary = 'A different description under the same SRN.';
    const report = analyzePack(pack);
    const conflict = report.findings.find((item) => item.code === 'CONFLICTING_FILINGS');
    expect(conflict).toBeDefined();
    expect(conflict?.kind).toBe('flagged');
    expect(conflict?.filingIds).toEqual(expect.arrayContaining(['FIL-016', 'FIL-017']));
    // Once the two records are no longer identical, they are two AOC-4s for the same year.
    expect(report.findings.some((item) => item.code === 'DUPLICATE_FILING')).toBe(false);
    expect(report.findings.some((item) => item.code === 'MULTIPLE_FINANCIAL_STATEMENTS')).toBe(true);
    expect(filingTags(report, 'FIL-017')).toContain('SRN conflict');
  });
});
