import { describe, expect, it } from 'vitest';
import { analyzePack } from '../src/domain/analyze';
import { loadValid } from './helpers';

describe('Malabar Spice clean sample', () => {
  const pack = loadValid('public/samples/clean.json');
  const report = analyzePack(pack);

  it('raises no false positives', () => {
    expect(report.findings).toEqual([]);
    expect(report.findingCounts).toEqual({ adjusted: 0, flagged: 0, compliance: 0 });
    expect(report.rawCount).toBe(11);
    expect(report.usedCount).toBe(11);
    expect(report.duplicateCount).toBe(0);
    expect(report.story.missingYears).toEqual([]);
    expect(report.financialYears.map((year) => year.fyStart)).toEqual([2021, 2022, 2023, 2024]);
  });

  it('tells a complete four-year growth story', () => {
    const { story } = report;
    expect(story.headline).toBe('Revenue grew 76% in three years. Profit more than doubled.');
    expect(story.summary).toBe(
      'Between FY 2021-22 and FY 2024-25, revenue rose 76% to ₹50.1 crore, while net profit rose 138% to ₹6.91 crore. Net margin improved from 10.2% to 13.8% (+3.6 pp).',
    );
    expect(story.overall?.revenuePct).toBeCloseTo(76.4085, 3);
    expect(story.overall?.profitPct).toBeCloseTo(138.2759, 3);
    expect(story.overall?.marginChangePp).toBeCloseTo(3.5811, 3);
    expect(story.overall?.revenueCagrPct).toBeCloseTo(20.8295, 3);
    expect(story.overall?.profitCagrPct).toBeCloseTo(33.5652, 3);
    expect(story.revenueSeries.map((point) => point.value)).toEqual([284_000_000, 346_000_000, 412_000_000, 501_000_000]);
    expect(story.profitSeries.map((point) => point.value)).toEqual([29_000_000, 38_700_000, 51_800_000, 69_100_000]);
    expect(story.gap?.title).toBe('Profit grew faster than revenue');
    expect(story.gap?.body).toBe(
      'Since FY 2021-22, revenue is up 76% and net profit is up 138%. Growth is reaching the bottom line.',
    );
    expect(story.kpis.map((kpi) => kpi.value)).toEqual(['₹50.1 cr', '₹6.91 cr', '13.8%', '20.8%']);
    expect(story.kpis[3].label).toBe('3-year revenue CAGR');
    expect(story.kpis[3].detail).toBe('Profit CAGR 33.6% · ahead of revenue');
    expect(story.kpis[3].tone).toBe('positive');
  });

  it('writes year cards without any finding noise', () => {
    const { story } = report;
    expect(story.years.map((year) => year.fyLabel)).toEqual(['FY 2021-22', 'FY 2022-23', 'FY 2023-24', 'FY 2024-25']);
    expect(story.years.every((year) => year.findingCodes.length === 0)).toBe(true);
    expect(story.years[0].headline).toBe('The starting point: ₹28.4 cr revenue, 10.2% net margin');
    expect(story.years[1].headline).toBe('Profit grew faster than revenue: up 33.4% on 21.8% higher sales');
    expect(story.years[2].headline).toBe('Profit grew faster than revenue: up 33.9% on 19.1% higher sales');
    expect(story.years[3].headline).toBe('Profit grew faster than revenue: up 33.4% on 21.6% higher sales');
    const chargeEvent = story.years[1].events.find((event) => event.kind === 'charge');
    expect(chargeEvent?.title).toContain('Malabar Mercantile Bank');
    expect(chargeEvent?.detail).toContain('₹4.5 cr');
  });
});
