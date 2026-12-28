import { describe, expect, it } from 'vitest';
import {
  addDays,
  cagrPct,
  daysBetween,
  formatCompactRupees,
  formatRupeesWord,
  formatSignedPct,
  formatSignedPp,
  fyLabel,
  fyStartFromDate,
  isValidIsoDate,
  niceCeil,
  parseFyLabelStart,
  pctChange,
  shortFy,
} from '../src/domain/format';
import { analyzePack } from '../src/domain/analyze';
import { loadPackFromText, parseJsonText, validatePack } from '../src/domain/validation';
import { loadError, loadValid, readText } from './helpers';

describe('friendly input errors', () => {
  it('rejects an empty file with a plain explanation', () => {
    const empty = parseJsonText('   \n  ');
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error.title).toBe('This file is empty');
      expect(empty.error.message).toContain('nothing in the file');
    }
  });

  it('rejects malformed JSON and points to the line and column', () => {
    const error = loadError('public/samples/malformed.json');
    expect(error.title).toBe("We couldn't read that file");
    expect(error.message).toMatch(/isn't valid JSON/);
    expect(error.message).toMatch(/line 9, column 5/);
    expect(error.details).toMatch(/Line 9, column 5:\n\s+}\n\s+\^/);
    expect(error.problems).toBeUndefined();
  });

  it('rejects a valid JSON file with the wrong shape, field by field', () => {
    const error = loadError('public/samples/wrong.json');
    expect(error.title).toBe("This file doesn't look like a filing pack");
    expect(error.message).toMatch(/fields need fixing/);
    const paths = (error.problems ?? []).map((problem) => problem.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'filings[0].srn',
        'filings[0].filedAt',
        'filings[1].financials.unit',
        'filings[1].financials.revenueFromOperations',
      ]),
    );
    const missingSrn = (error.problems ?? []).find((problem) => problem.path === 'filings[0].srn');
    expect(missingSrn?.message).toBe('Required field is missing.');
    const wrongType = (error.problems ?? []).find(
      (problem) => problem.path === 'filings[1].financials.revenueFromOperations',
    );
    expect(wrongType?.message).toBe('Expected number, received string.');
    const badUnit = (error.problems ?? []).find((problem) => problem.path === 'filings[1].financials.unit');
    expect(badUnit?.message).toContain('Invalid option');
    const badDate = (error.problems ?? []).find((problem) => problem.path === 'filings[0].filedAt');
    expect(badDate?.message).toMatch(/date|calendar/i);
  });

  it('rejects {} with clear paths', () => {
    const result = validatePack({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = (result.error.problems ?? []).map((problem) => problem.path);
      expect(paths).toEqual(expect.arrayContaining(['company', 'filings']));
    }
  });

  it('rejects impossible calendar dates', () => {
    const parsed = JSON.parse(readText('public/samples/clean.json')) as Record<string, unknown>;
    const filings = parsed.filings as Record<string, unknown>[];
    filings[0].filedAt = '2024-02-30';
    const result = validatePack(parsed);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.problems?.some((problem) => problem.message.includes('does not exist'))).toBe(true);
    }
  });

  it('rejects financials with no periodEnd and negative fees', () => {
    const parsed = loadValid('public/samples/clean.json') as unknown as {
      filings: Record<string, unknown>[];
    };
    const aoc = parsed.filings.find((filing) => filing.form === 'AOC-4');
    if (!aoc) throw new Error('missing fixture');
    const index = parsed.filings.indexOf(aoc);
    delete aoc.periodEnd;
    aoc.normalFee = -10;
    const result = validatePack(parsed);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = (result.error.problems ?? []).map((problem) => problem.path);
      expect(paths).toContain(`filings[${index}].periodEnd`);
      expect(paths).toContain(`filings[${index}].normalFee`);
    }
  });

  it('accepts a valid pack from raw JSON text', () => {
    const loaded = loadPackFromText(readText('public/samples/clean.json'));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.pack.company.name).toBe('Malabar Spice Trading Private Limited');
  });

  it('accepts an empty filings array as a valid but empty pack', () => {
    const loaded = loadPackFromText(readText('public/samples/empty.json'));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.pack.filings).toEqual([]);
      const report = analyzePack(loaded.pack);
      expect(report.story.hasFinancials).toBe(false);
      expect(report.story.years).toEqual([]);
      expect(report.story.headline).toBe('No financial statements in this pack');
    }
  });
});

describe('formatting and date helpers', () => {
  it('formats Indian financial years', () => {
    expect(fyStartFromDate('2024-03-31')).toBe(2023);
    expect(fyStartFromDate('2024-04-01')).toBe(2024);
    expect(fyLabel(2019)).toBe('FY 2019-20');
    expect(fyLabel(1999)).toBe('FY 1999-00');
    expect(shortFy(2024)).toBe('FY25');
    expect(parseFyLabelStart('FY 2023-24')).toBe(2023);
    expect(parseFyLabelStart('2023-2024')).toBe(2023);
    expect(parseFyLabelStart('FY2023-24')).toBe(2023);
    expect(parseFyLabelStart('FY 2023-25')).toBeNull();
    expect(parseFyLabelStart('Annual return')).toBeNull();
  });

  it('formats rupees in crore and lakh with Indian grouping', () => {
    expect(formatCompactRupees(861_000_000)).toBe('₹86.1 cr');
    expect(formatCompactRupees(49_100_000)).toBe('₹4.91 cr');
    expect(formatCompactRupees(5_500_000)).toBe('₹55 lakh');
    expect(formatCompactRupees(-1_400_000)).toBe('−₹14 lakh');
    expect(formatRupeesWord(861_000_000)).toBe('₹86.1 crore');
    expect(formatRupeesWord(3_950_000)).toBe('₹39.5 lakh');
    expect(formatRupeesWord(-12_500_000)).toBe('−₹1.25 crore');
    expect(formatRupeesWord(4_000)).toBe('₹4,000');
    expect(formatCompactRupees(null)).toBe('—');
  });

  it('formats signed percentages and percentage points', () => {
    expect(formatSignedPct(102.11, 0)).toBe('+102%');
    expect(formatSignedPct(-13.38, 1)).toBe('−13.4%');
    expect(formatSignedPp(-3.569, 1)).toBe('−3.6 pp');
    expect(formatSignedPp(3.581, 1)).toBe('+3.6 pp');
    expect(formatSignedPp(0, 1)).toBe('0.0 pp');
  });

  it('handles date arithmetic across month and year ends', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2023-02-29')).toBe(false);
    expect(isValidIsoDate('2024-2-9')).toBe(false);
    expect(addDays('2023-09-29', 30)).toBe('2023-10-29');
    expect(daysBetween('2023-10-29', '2023-12-08')).toBe(40);
    expect(addDays('2023-12-25', 10)).toBe('2024-01-04');
  });

  it('calculates growth safely', () => {
    expect(pctChange(100, 150)).toBeCloseTo(50, 6);
    expect(pctChange(0, 150)).toBeNull();
    expect(pctChange(100, null)).toBeNull();
    expect(cagrPct(42.6, 86.1, 5)).toBeCloseTo(15.1115, 3);
    expect(cagrPct(-10, 20, 2)).toBeNull();
    expect(niceCeil(861_000_000)).toBe(1_000_000_000);
    expect(niceCeil(4_260_000)).toBe(5_000_000);
    expect(niceCeil(0)).toBe(1);
  });
});
