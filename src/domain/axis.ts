/**
 * Axis tick selection for the SVG column charts.
 *
 * The number of intervals is chosen so the step is a clean number in the unit
 * shown on screen (₹ crore, ₹ lakh or ₹). This avoids axis labels that round
 * 1.5 to "2" and 4.5 to "5", which makes a 0–6 axis read 0, 2, 3, 5, 6.
 */

export interface AxisTick {
  value: number;
  label: string;
}

const NICE_FRACTIONS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const PREFERRED_INTERVALS = [4, 5, 3, 6, 8];

export function isNiceStep(step: number): boolean {
  if (!(step > 0) || !Number.isFinite(step)) return false;
  const exponent = Math.floor(Math.log10(step) + 1e-9);
  const fraction = step / Math.pow(10, exponent);
  return NICE_FRACTIONS.some((option) => Math.abs(fraction - option) < 1e-6);
}

export function chooseTickCount(domainMin: number, domainMax: number, divisor: number): number {
  const span = domainMax - domainMin;
  if (span <= 0 || divisor <= 0) return 4;
  for (const count of PREFERRED_INTERVALS) {
    if (isNiceStep(span / count / divisor)) return count;
  }
  return 4;
}

export function tickFractionDigits(stepInDisplayUnits: number): number {
  const scaledByTen = stepInDisplayUnits * 10;
  const scaledByHundred = stepInDisplayUnits * 100;
  if (Math.abs(stepInDisplayUnits - Math.round(stepInDisplayUnits)) < 1e-6) return 0;
  if (Math.abs(scaledByTen - Math.round(scaledByTen)) < 1e-6) return 1;
  if (Math.abs(scaledByHundred - Math.round(scaledByHundred)) < 1e-6) return 2;
  return 2;
}

function tickLabel(value: number, divisor: number, fractionDigits: number): string {
  const scaled = value / divisor;
  const sign = scaled < 0 ? '−' : '';
  return `${sign}${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(scaled))}`;
}

export function buildAxisTicks(domainMin: number, domainMax: number, divisor = 1): AxisTick[] {
  const span = domainMax - domainMin;
  if (!(span > 0)) return [{ value: domainMin, label: tickLabel(domainMin, divisor, 0) }];
  const count = chooseTickCount(domainMin, domainMax, divisor);
  const step = span / count;
  const fractionDigits = tickFractionDigits(step / divisor);
  return Array.from({ length: count + 1 }, (_, index) => {
    const raw = domainMin + step * index;
    const value = Math.abs(raw) < 1e-9 ? 0 : raw;
    return { value, label: tickLabel(value, divisor, fractionDigits) };
  });
}
