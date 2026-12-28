import type { MoneyUnit } from './types';

export const CRORE = 10_000_000;
export const LAKH = 100_000;

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function fyLabel(startYear: number): string {
  return `FY ${startYear}-${pad2((startYear + 1) % 100)}`;
}

export function shortFy(startYear: number): string {
  return `FY${pad2((startYear + 1) % 100)}`;
}

export function toFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Indian financial year: 1 April – 31 March. */
export function fyStartFromDate(iso: string): number {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  return month >= 4 ? year : year - 1;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (month < 1 || month > 12 || day < 1) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Parses labels like "FY 2023-24", "2023-2024" or "FY2023-24" into 2023. */
export function parseFyLabelStart(label: string): number | null {
  const match = /^(?:FY\s*)?(\d{4})\s*[-–—/]\s*(\d{2}|\d{4})$/i.exec(label.trim());
  if (!match) return null;
  const start = Number(match[1]);
  const endRaw = match[2];
  const end = endRaw.length === 2 ? Math.floor(start / 100) * 100 + Number(endRaw) : Number(endRaw);
  if (end !== start + 1) return null;
  return start;
}

export function isAocForm(form: string): boolean {
  return /^AOC-4/i.test(form.trim());
}

export function isMgtForm(form: string): boolean {
  return /^MGT-7/i.test(form.trim());
}

export function unitScale(unit: MoneyUnit): number {
  if (unit === 'INR_THOUSAND') return 1_000;
  if (unit === 'INR_LAKH') return LAKH;
  return 1;
}

function dateToUtc(iso: string): number {
  return Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
}

export function utcToIso(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function addDays(iso: string, days: number): string {
  return utcToIso(dateToUtc(iso) + days * 86_400_000);
}

/** Whole days from `fromIso` to `toIso` (positive when `toIso` is later). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((dateToUtc(toIso) - dateToUtc(fromIso)) / 86_400_000);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso || !isValidIsoDate(iso)) return '—';
  return `${Number(iso.slice(8, 10))} ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

export function formatMonthYear(iso: string | null | undefined): string {
  if (!iso || !isValidIsoDate(iso)) return '—';
  return `${MONTHS_LONG[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

export function formatIndianNumber(
  value: number,
  options: { minFractionDigits?: number; maxFractionDigits?: number } = {},
): string {
  const { minFractionDigits = 0, maxFractionDigits = 0 } = options;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: minFractionDigits,
    maximumFractionDigits: maxFractionDigits,
  }).format(Math.abs(value));
}

/** Plain rupee amount with Indian digit grouping: ₹4,600 or −₹1,25,000. */
export function formatRupees(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value < 0 ? '−' : ''}₹${formatIndianNumber(value, { maxFractionDigits: 0 })}`;
}

/**
 * Compact rupee figure using crore / lakh where it reads naturally.
 * Defaults to up to two decimals with trailing zeros removed (₹86.1 cr, ₹4.91 cr).
 */
export function formatCompactRupees(
  value: number | null | undefined,
  options: { maxFractionDigits?: number } = {},
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const { maxFractionDigits = 2 } = options;
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  const format = (n: number) =>
    new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFractionDigits,
    }).format(n);

  if (abs >= CRORE) return `${sign}₹${format(abs / CRORE)} cr`;
  if (abs >= LAKH) return `${sign}₹${format(abs / LAKH)} lakh`;
  if (abs >= 1_000) return `${sign}₹${format(abs / 1_000)}k`;
  return `${sign}₹${format(abs)}`;
}

/**
 * Like formatCompactRupees, but spells out "crore" and "lakh" for narrative copy.
 * Example: ₹86.1 crore, −₹13 lakh, ₹4,600.
 */
export function formatRupeesWord(
  value: number | null | undefined,
  options: { maxFractionDigits?: number } = {},
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const { maxFractionDigits = 2 } = options;
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  const format = (n: number) =>
    new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFractionDigits,
    }).format(n);

  if (abs >= CRORE) return `${sign}₹${format(abs / CRORE)} crore`;
  if (abs >= LAKH) return `${sign}₹${format(abs / LAKH)} lakh`;
  return `${sign}₹${formatIndianNumber(abs, { maxFractionDigits: Math.min(maxFractionDigits, 2) })}`;
}

export function formatCroreValue(valueInCrore: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(Math.abs(valueInCrore));
}

export function formatSignedPct(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const rounded = Number(value.toFixed(digits));
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded).toFixed(digits)}%`;
}

export function formatUnsignedPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${Math.abs(value).toFixed(digits)}%`;
}

export function formatSignedPp(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const rounded = Number(value.toFixed(digits));
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded).toFixed(digits)} pp`;
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString('en-IN', { maximumFractionDigits: digits });
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function pctChange(first: number | null, last: number | null): number | null {
  if (first === null || last === null || first === 0) return null;
  return ((last - first) / Math.abs(first)) * 100;
}

export function cagrPct(first: number | null, last: number | null, years: number): number | null {
  if (first === null || last === null || first <= 0 || last <= 0 || years <= 0) return null;
  return (Math.pow(last / first, 1 / years) - 1) * 100;
}

export function netMarginPct(revenue: number | null, netProfit: number | null): number | null {
  if (revenue === null || netProfit === null || revenue === 0) return null;
  return (netProfit / revenue) * 100;
}

/** Rounds up to a readable axis maximum (1, 2, 2.5, 5, 6 or 8 × 10^n, with small steps in between). */
export function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;
  const steps = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const niceFraction = steps.find((step) => fraction <= step + 1e-9) ?? 10;
  return niceFraction * base;
}

/** Truncates copy safely for display while keeping whole words where possible. */
export function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  const cut = value.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
