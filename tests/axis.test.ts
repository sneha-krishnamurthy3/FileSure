import { describe, expect, it } from 'vitest';
import { buildAxisTicks, chooseTickCount, isNiceStep, tickFractionDigits } from '../src/domain/axis';
import { CRORE, LAKH } from '../src/domain/format';

describe('chart axis ticks', () => {
  it('labels a 0–6 crore axis without rounding 1.5 and 4.5 into whole numbers', () => {
    // Regression guard: the first chart build showed 0, 2, 3, 5, 6 here.
    const ticks = buildAxisTicks(0, 6 * CRORE, CRORE);
    expect(ticks.map((tick) => tick.label)).toEqual(['0', '1.5', '3', '4.5', '6']);
    expect(ticks.map((tick) => tick.value)).toEqual([0, 1.5 * CRORE, 3 * CRORE, 4.5 * CRORE, 6 * CRORE]);
  });

  it('keeps a 0–100 crore axis clean', () => {
    const ticks = buildAxisTicks(0, 100 * CRORE, CRORE);
    expect(ticks.map((tick) => tick.label)).toEqual(['0', '25', '50', '75', '100']);
    expect(chooseTickCount(0, 100 * CRORE, CRORE)).toBe(4);
  });

  it('handles a 0–5 crore axis with 1-crore steps and a 0–2.5 crore axis with 0.5-crore steps', () => {
    expect(buildAxisTicks(0, 5 * CRORE, CRORE).map((tick) => tick.label)).toEqual(['0', '1', '2', '3', '4', '5']);
    expect(buildAxisTicks(0, 2.5 * CRORE, CRORE).map((tick) => tick.label)).toEqual(['0', '0.5', '1', '1.5', '2', '2.5']);
  });

  it('switches to lakh when the figures are small', () => {
    const ticks = buildAxisTicks(0, 6 * LAKH, LAKH);
    expect(ticks.map((tick) => tick.label)).toEqual(['0', '1.5', '3', '4.5', '6']);
    expect(buildAxisTicks(0, 40 * LAKH, LAKH).map((tick) => tick.label)).toEqual(['0', '10', '20', '30', '40']);
  });

  it('includes negative ticks when a company has loss-making years', () => {
    const ticks = buildAxisTicks(-3 * CRORE, 5 * CRORE, CRORE);
    expect(ticks[0].value).toBeLessThan(0);
    expect(ticks[ticks.length - 1].value).toBe(5 * CRORE);
    expect(ticks.some((tick) => tick.label.startsWith('−'))).toBe(true);
    expect(ticks.every((tick) => !tick.label.includes('−0') || tick.label === '0')).toBe(true);
  });

  it('recognises nice steps and decimal places', () => {
    expect(isNiceStep(1.5)).toBe(true);
    expect(isNiceStep(2.5)).toBe(true);
    expect(isNiceStep(1.33)).toBe(false);
    expect(isNiceStep(0)).toBe(false);
    expect(tickFractionDigits(25)).toBe(0);
    expect(tickFractionDigits(1.5)).toBe(1);
    expect(tickFractionDigits(0.25)).toBe(2);
    expect(tickFractionDigits(0.125)).toBe(2);
  });

  it('does not divide by zero on a flat domain', () => {
    expect(buildAxisTicks(0, 0, CRORE).length).toBe(1);
    expect(chooseTickCount(5, 5, CRORE)).toBe(4);
  });
});
