import { z } from 'zod';
import { isValidIsoDate } from './format';
import type { FilingPack, InputProblem, LoadedError } from './types';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format')
  .refine(isValidIsoDate, 'This date does not exist on the calendar');

const money = z.number().nullable().optional();

const figuresShape = {
  revenueFromOperations: money,
  otherIncome: money,
  totalIncome: money,
  totalExpenses: money,
  profitBeforeTax: money,
  taxExpense: money,
  netProfit: money,
  financeCosts: money,
};

const comparativeSchema = z.object({
  periodEnd: isoDate,
  ...figuresShape,
});

const financialsSchema = z.object({
  unit: z.enum(['INR', 'INR_THOUSAND', 'INR_LAKH']),
  ...figuresShape,
  comparatives: comparativeSchema.nullable().optional(),
});

const annualReturnSchema = z.object({
  directors: z.array(
    z.object({
      name: z.string().min(1, 'Director name cannot be blank'),
      din: z.string().min(1, 'DIN cannot be blank'),
      designation: z.string().optional(),
      appointedOn: isoDate.nullable().optional(),
    }),
  ),
});

const directorChangeSchema = z.object({
  directorName: z.string().min(1),
  din: z.string().min(1),
  changeType: z.enum(['appointment', 'cessation', 'other']),
  effectiveDate: isoDate,
  designation: z.string().optional(),
});

const chargeSchema = z.object({
  chargeId: z.string().min(1),
  holderName: z.string().min(1),
  amount: z.number().nullable(),
  chargeType: z.enum(['creation', 'modification', 'satisfaction']),
  effectiveDate: isoDate,
});

const filingBaseSchema = z.object({
  id: z.string().min(1, 'Filing id cannot be blank'),
  srn: z.string().min(1, 'SRN cannot be blank'),
  form: z.string().min(1, 'Form name cannot be blank'),
  filedAt: isoDate,
  periodLabel: z.string().optional(),
  periodEnd: isoDate.optional(),
  agmDate: isoDate.optional(),
  status: z.string().optional(),
  normalFee: z.number().nonnegative().optional(),
  additionalFee: z.number().nonnegative().optional(),
  summary: z.string().optional(),
  financials: financialsSchema.nullable().optional(),
  annualReturn: annualReturnSchema.nullable().optional(),
  directorChange: directorChangeSchema.nullable().optional(),
  charge: chargeSchema.nullable().optional(),
});

const filingSchema = filingBaseSchema.superRefine((filing, ctx) => {
  if (filing.financials && !filing.periodEnd) {
    ctx.addIssue({
      code: 'custom',
      path: ['periodEnd'],
      message: 'periodEnd is required when financials are present',
    });
  }
});

const companySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required'),
  cin: z.string().optional(),
  llpin: z.string().optional(),
  status: z.string().optional(),
  incorporatedOn: isoDate.optional(),
  industry: z.string().optional(),
  registeredOffice: z.string().optional(),
  authorisedCapital: z.number().nullable().optional(),
  paidUpCapital: z.number().nullable().optional(),
  directors: z
    .array(
      z.object({
        name: z.string().min(1),
        din: z.string().min(1),
        designation: z.string().optional(),
        appointedOn: isoDate.nullable().optional(),
      }),
    )
    .optional(),
});

const filingPackSchema = z.object({
  meta: z
    .object({
      schemaVersion: z.string().optional(),
      title: z.string().optional(),
      generatedAt: z.string().optional(),
      disclaimer: z.string().optional(),
    })
    .optional(),
  company: companySchema,
  filings: z.array(filingSchema),
});

interface ZodLikeIssue {
  code?: string;
  path?: PropertyKey[];
  message?: string;
  input?: unknown;
}

function formatPath(path: PropertyKey[] | undefined): string {
  if (!path || path.length === 0) return 'pack';
  let out = '';
  for (const segment of path) {
    if (typeof segment === 'number') out += `[${segment}]`;
    else out += out ? `.${String(segment)}` : String(segment);
  }
  return out;
}

function humanizeIssue(issue: ZodLikeIssue): InputProblem {
  const raw = issue.message ?? 'Invalid value';
  const isMissing = issue.code === 'invalid_type' && (issue.input === undefined || /received undefined/i.test(raw));
  let message = isMissing ? 'Required field is missing' : raw.replace(/^Invalid input:\s*/i, '');
  message = message.charAt(0).toUpperCase() + message.slice(1);
  if (!/[.!?]$/.test(message)) message += '.';
  return { path: formatPath(issue.path), message };
}

export function validatePack(input: unknown): { ok: true; pack: FilingPack } | { ok: false; error: LoadedError } {
  const result = filingPackSchema.safeParse(input);
  if (result.success) {
    return { ok: true, pack: result.data as FilingPack };
  }
  const problems = result.error.issues.map((issue) => humanizeIssue(issue as ZodLikeIssue));
  // Put problems in the filings first; they are usually the most actionable.
  problems.sort((a, b) => {
    const aFiling = a.path.startsWith('filings') ? 0 : 1;
    const bFiling = b.path.startsWith('filings') ? 0 : 1;
    return aFiling - bFiling;
  });
  return {
    ok: false,
    error: {
      title: "This file doesn't look like a filing pack",
      message:
        problems.length === 1
          ? 'One field needs fixing before we can build the story.'
          : `${problems.length} fields need fixing before we can build the story.`,
      problems,
    },
  };
}

export function parseJsonText(text: string): { ok: true; value: unknown } | { ok: false; error: LoadedError } {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return {
      ok: false,
      error: {
        title: 'This file is empty',
        message: 'There is nothing in the file to read. Choose a JSON filing pack, or restore the demo company.',
      },
    };
  }
  try {
    return { ok: true, value: JSON.parse(cleaned) as unknown };
  } catch (caught) {
    const raw = caught instanceof Error ? caught.message : 'Unknown JSON error';
    let line: number | null = null;
    let column: number | null = null;
    const positionMatch = /position\s+(\d+)/i.exec(raw);
    const lineMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(raw);
    if (positionMatch) {
      const position = Math.min(Number(positionMatch[1]), cleaned.length);
      const before = cleaned.slice(0, position);
      line = before.split('\n').length;
      column = position - before.lastIndexOf('\n');
    } else if (lineMatch) {
      line = Number(lineMatch[1]);
      column = Number(lineMatch[2]);
    }
    let details = raw;
    if (line !== null && column !== null) {
      const snippet = cleaned.split('\n')[line - 1] ?? '';
      details = `${raw}\n\nLine ${line}, column ${column}:\n${snippet}\n${' '.repeat(Math.max(0, column - 1))}^`;
    }
    return {
      ok: false,
      error: {
        title: "We couldn't read that file",
        message:
          line !== null && column !== null
            ? `The file isn't valid JSON. Check for a missing comma, quote or bracket near line ${line}, column ${column}.`
            : "The file isn't valid JSON. Check for a missing comma, quote or bracket, then try again.",
        details,
      },
    };
  }
}

export type PackLoadResult = { ok: true; pack: FilingPack } | { ok: false; error: LoadedError };

/** Parse JSON and validate its shape. Malformed input is rejected; messy data inside a valid pack is analysed later. */
export function loadPackFromText(text: string): PackLoadResult {
  const parsed = parseJsonText(text);
  if (!parsed.ok) return parsed;
  const validated = validatePack(parsed.value);
  if (!validated.ok) return validated;
  return { ok: true, pack: validated.pack };
}
