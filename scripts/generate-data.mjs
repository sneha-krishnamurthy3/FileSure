/**
 * Builds the synthetic data used by the demo and the edge-case samples.
 *
 * Everything here is invented for the FileSure take-home project. The raw packs
 * deliberately contain real-world MCA-style data problems; the expected handling
 * lives in the tests and docs, never inside the JSON files themselves.
 *
 * Run: npm run generate
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CRORE = 10_000_000;
const pad2 = (n) => String(n).padStart(2, '0');
const fyLabel = (start) => `FY ${start}-${pad2((start + 1) % 100)}`;

function writeJson(relativePath, value) {
  const full = join(ROOT, relativePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function writeText(relativePath, text) {
  const full = join(ROOT, relativePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text, 'utf8');
}

/* ------------------------------------------------------------------ */
/*  Money helpers                                                      */
/* ------------------------------------------------------------------ */

/**
 * Builds a financials payload from figures written in crore.
 * `rawDivisor` lets a filing hold values in thousands while claiming to be in
 * rupees: 1000 means each crore becomes 10,000 "rupees" on paper.
 */
function figuresFromCrore(input, { rawDivisor = 1, netReported = null } = {}) {
  const toRaw = (crore) => Math.round((crore * CRORE) / rawDivisor);
  const revenue = toRaw(input.rev);
  const otherIncome = toRaw(input.other ?? 0);
  const totalIncome = revenue + otherIncome;
  const totalExpenses = toRaw(input.expenses);
  const profitBeforeTax = totalIncome - totalExpenses;
  const taxExpense = toRaw(input.tax);
  const expectedNet = profitBeforeTax - taxExpense;
  const netProfit = netReported === null ? expectedNet : toRaw(netReported);
  return {
    revenueFromOperations: revenue,
    otherIncome,
    totalIncome,
    totalExpenses,
    profitBeforeTax,
    taxExpense,
    netProfit,
    financeCosts: toRaw(input.finance ?? 0),
    __expectedNet: expectedNet,
  };
}

function financials(input, options = {}) {
  const { periodEnd = null, unit = 'INR', rawDivisor = 1, netReported = null, compsInput = null } = options;
  const built = figuresFromCrore(input, { rawDivisor, netReported });
  const expectedNet = built.__expectedNet;
  delete built.__expectedNet;
  // A useful guard while editing the data: make the story numbers agree, even
  // when netReported is deliberately wrong.
  const check = figuresFromCrore(input, { rawDivisor });
  if (check.netProfit !== expectedNet) throw new Error('Internal generator mismatch');
  delete check.__expectedNet;
  const payload = { unit, ...built };
  if (compsInput) {
    const comps = figuresFromCrore(compsInput, { rawDivisor });
    delete comps.__expectedNet;
    payload.comparatives = { periodEnd, ...comps };
  }
  return payload;
}

/* ------------------------------------------------------------------ */
/*  ##### DEMO COMPANY — Kaveri Cold Chain Private Limited #####       */
/*  Planted problems are marked with [P#] comments. None of these      */
/*  comments appear in the JSON.                                       */
/* ------------------------------------------------------------------ */

const demoBase = {
  rev: 42.6,
  other: 0.35,
  expenses: 37.75,
  tax: 1.25,
  finance: 0.62,
};
const demoFy21 = {
  rev: 36.9,
  other: 0.42,
  expenses: 33.85,
  tax: 1.06,
  finance: 0.71,
};
const demoFy23 = {
  rev: 61.8,
  other: 0.58,
  expenses: 55.26,
  tax: 1.8,
  finance: 1.05,
};
const demoFy24 = {
  rev: 78.4,
  other: 0.74,
  expenses: 71.62,
  tax: 1.9,
  finance: 2.44,
};
const demoFy24Restated = {
  rev: 77.85,
  other: 0.74,
  expenses: 71.24,
  tax: 1.86,
  finance: 2.44,
};
const demoFy25 = {
  rev: 86.1,
  other: 0.91,
  expenses: 80.26,
  tax: 1.84,
  finance: 2.88,
};

const demoDirectorsBefore = [
  { name: 'S. Raghunathan', din: '00012345', designation: 'Managing Director', appointedOn: '2016-04-18' },
  { name: 'Lakshmi Narayanan', din: '01234567', designation: 'Director', appointedOn: '2016-04-18' },
];

const demoBaseDirectors = [
  {
    name: 'S. Raghunathan',
    din: '00012345',
    designation: 'Managing Director',
    appointedOn: '2016-04-18',
  },
  {
    name: 'Meera Raghavan',
    din: '07891234',
    designation: 'Additional Director',
    appointedOn: '2023-06-15',
  },
];

const aocFy24 = {
  id: 'FIL-016',
  srn: 'AA2410220',
  form: 'AOC-4',
  filedAt: '2024-10-25',
  periodLabel: 'FY 2023-24',
  periodEnd: '2024-03-31',
  agmDate: '2024-09-27',
  status: 'Filed',
  normalFee: 600,
  additionalFee: 0,
  summary: 'Financial statements for FY 2023-24, with FY 2022-23 comparatives.',
  financials: financials(demoFy24, {
    unit: 'INR',
    compsInput: demoFy23,
    periodEnd: '2023-03-31',
  }),
};

const demoFilings = [
  {
    id: 'FIL-001',
    srn: 'AA1908451',
    form: 'ADT-1',
    filedAt: '2019-10-03',
    status: 'Filed',
    normalFee: 300,
    summary: 'Appointment of statutory auditor (M/s Iyer & Associates) for five years.',
  },
  {
    id: 'FIL-002',
    srn: 'AA1908776',
    form: 'CHG-1',
    filedAt: '2019-11-08',
    status: 'Filed',
    normalFee: 200,
    summary: 'Creation of a working-capital charge by hypothecation of current assets.',
    charge: {
      chargeId: '1004512001',
      holderName: 'Nilgiri Commercial Bank Limited',
      amount: 65_000_000,
      chargeType: 'creation',
      effectiveDate: '2019-10-30',
    },
  },
  {
    id: 'FIL-003',
    srn: 'AA2010234',
    form: 'AOC-4',
    filedAt: '2020-10-24',
    periodLabel: 'FY 2019-20',
    periodEnd: '2020-03-31',
    agmDate: '2020-09-28',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: 'First audited financial statements in this pack.',
    financials: financials(demoBase, { unit: 'INR' }),
  },
  {
    id: 'FIL-004',
    srn: 'AA2011450',
    form: 'MGT-7A',
    filedAt: '2020-11-21',
    periodLabel: 'FY 2019-20',
    periodEnd: '2020-03-31',
    agmDate: '2020-09-28',
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: 'Annual return for FY 2019-20.',
    annualReturn: { directors: demoDirectorsBefore },
  },
  {
    id: 'FIL-005',
    srn: 'AA2106120',
    form: 'DPT-3',
    filedAt: '2021-06-25',
    periodLabel: 'FY 2020-21',
    periodEnd: '2021-03-31',
    status: 'Filed',
    normalFee: 0,
    summary: 'Return of deposits and exempted deposits — nil.',
  },
  {
    id: 'FIL-006',
    srn: 'AA2110345',
    form: 'AOC-4',
    filedAt: '2021-10-27',
    periodLabel: 'FY 2020-21',
    periodEnd: '2021-03-31',
    agmDate: '2021-09-29',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: 'Financial statements for FY 2020-21, with FY 2019-20 comparatives.',
    // [P2] Stated unit is INR, but every figure below (and in the comparative)
    // is actually written in thousands of rupees.
    financials: financials(demoFy21, {
      unit: 'INR',
      rawDivisor: 1000,
      compsInput: demoBase,
      periodEnd: '2020-03-31',
    }),
  },
  {
    id: 'FIL-007',
    srn: 'AA2111988',
    form: 'MGT-7A',
    filedAt: '2021-11-25',
    periodLabel: 'FY 2020-21',
    periodEnd: '2021-03-31',
    agmDate: '2021-09-29',
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: 'Annual return for FY 2020-21.',
    annualReturn: { directors: demoDirectorsBefore },
  },
  {
    id: 'FIL-008',
    srn: 'AA2204180',
    form: 'CHG-4',
    filedAt: '2022-04-22',
    status: 'Filed',
    normalFee: 100,
    summary: 'Satisfaction of the working-capital charge created in 2019.',
    charge: {
      chargeId: '1004512001',
      holderName: 'Nilgiri Commercial Bank Limited',
      amount: 65_000_000,
      chargeType: 'satisfaction',
      effectiveDate: '2021-11-20',
    },
  },
  {
    id: 'FIL-009',
    srn: 'AA2207630',
    form: 'DIR-12',
    filedAt: '2022-09-12',
    status: 'Filed',
    normalFee: 300,
    summary: 'Cessation of Lakshmi Narayanan as Director.',
    directorChange: {
      directorName: 'Lakshmi Narayanan',
      din: '01234567',
      changeType: 'cessation',
      effectiveDate: '2022-08-31',
      designation: 'Director',
    },
  },
  {
    id: 'FIL-010',
    srn: 'AA2211542',
    form: 'MGT-7A',
    filedAt: '2022-11-28',
    periodLabel: 'FY 2021-22',
    periodEnd: '2022-03-31',
    agmDate: '2022-09-30',
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: 'Annual return for FY 2021-22. No AOC-4 for this year is present in the pack.',
    annualReturn: {
      directors: [
        { name: 'S. Raghunathan', din: '00012345', designation: 'Managing Director', appointedOn: '2016-04-18' },
      ],
    },
  },
  {
    id: 'FIL-011',
    srn: 'AA2307899',
    form: 'DIR-12',
    filedAt: '2023-06-22',
    status: 'Filed',
    normalFee: 300,
    summary: 'Appointment of Meera Raghavan as an Additional Director.',
    directorChange: {
      directorName: 'Meera Raghavan',
      din: '07891234',
      changeType: 'appointment',
      effectiveDate: '2023-06-15',
      designation: 'Additional Director',
    },
  },
  {
    id: 'FIL-012',
    srn: 'AA2308340',
    form: 'CHG-1',
    filedAt: '2023-07-18',
    status: 'Filed',
    normalFee: 200,
    summary: 'Creation of a term-loan charge for cold-storage expansion.',
    charge: {
      chargeId: '1006723401',
      holderName: 'Nilgiri Commercial Bank Limited',
      amount: 145_000_000,
      chargeType: 'creation',
      effectiveDate: '2023-07-10',
    },
  },
  {
    id: 'FIL-013',
    srn: 'AA2311360',
    form: 'MGT-7A',
    filedAt: '2023-11-27',
    periodLabel: 'FY 2022-23',
    periodEnd: '2023-03-31',
    agmDate: '2023-09-29',
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: 'Annual return for FY 2022-23.',
    annualReturn: {
      directors: [
        { name: 'S. Raghunathan', din: '00012345', designation: 'Managing Director', appointedOn: '2016-04-18' },
        {
          name: 'Meera Raghavan',
          din: '07891234',
          designation: 'Additional Director',
          appointedOn: '2023-06-15',
        },
      ],
    },
  },
  {
    id: 'FIL-014',
    srn: 'AA2311902',
    form: 'AOC-4',
    filedAt: '2023-12-08',
    periodLabel: 'FY 2022-23',
    periodEnd: '2023-03-31',
    agmDate: '2023-09-29',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 4000,
    summary: 'Financial statements for FY 2022-23.',
    // [P6] Net profit is reported as 5.18 crore; PBT (7.12) minus tax (1.80) is 5.32 crore.
    // [P8] Filed 40 days after the 30-day deadline; additional fee 4,000.
    // [P5] There is no AOC-4 for FY 2021-22, so no comparative is included here.
    financials: financials(demoFy23, { unit: 'INR', netReported: 5.18 }),
  },
  {
    id: 'FIL-015',
    srn: 'AA2409120',
    form: 'ADT-1',
    filedAt: '2024-10-01',
    status: 'Filed',
    normalFee: 300,
    summary: 'Re-appointment of statutory auditor (M/s Iyer & Associates) for five years.',
  },
  aocFy24,
  // [P1] Exact duplicate of FIL-016 (same SRN, same dates, same payload) — only the internal id differs.
  { ...JSON.parse(JSON.stringify(aocFy24)), id: 'FIL-017' },
  {
    id: 'FIL-018',
    srn: 'AA2411495',
    form: 'MGT-7',
    filedAt: '2024-11-25',
    periodLabel: 'FY 2023-24',
    periodEnd: '2024-03-31',
    agmDate: '2024-09-27',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: 'Annual return for FY 2023-24.',
    annualReturn: {
      directors: [
        { name: 'S. Raghunathan', din: '00012345', designation: 'Managing Director', appointedOn: '2016-04-18' },
        // [P7] Conflicts with DIR-12 FIL-011 (15 June 2023).
        {
          name: 'Meera Raghavan',
          din: '07891234',
          designation: 'Additional Director',
          appointedOn: '2022-04-01',
        },
      ],
    },
  },
  {
    id: 'FIL-019',
    srn: 'AA2506215',
    form: 'DPT-3',
    filedAt: '2025-06-27',
    periodLabel: 'FY 2024-25',
    periodEnd: '2025-03-31',
    status: 'Filed',
    normalFee: 0,
    summary: 'Return of deposits and exempted deposits — nil.',
  },
  {
    id: 'FIL-020',
    srn: 'AA2510288',
    form: 'AOC-4',
    filedAt: '2025-10-24',
    // [P3] Label says 2023-24, but the period ends 31 March 2025 → belongs to FY 2024-25.
    periodLabel: 'FY 2023-24',
    periodEnd: '2025-03-31',
    agmDate: '2025-09-26',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: 'Financial statements for FY 2024-25, with restated FY 2023-24 comparatives.',
    // [P4] The FY 2023-24 comparative is restated: revenue 77.85 vs 78.40; net profit 5.49 vs 5.62.
    financials: financials(demoFy25, {
      unit: 'INR',
      compsInput: demoFy24Restated,
      periodEnd: '2024-03-31',
    }),
  },
  {
    id: 'FIL-021',
    srn: 'AA2511530',
    form: 'MGT-7',
    filedAt: '2025-11-24',
    periodLabel: 'FY 2024-25',
    periodEnd: '2025-03-31',
    agmDate: '2025-09-26',
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: 'Annual return for FY 2024-25.',
    annualReturn: {
      directors: [
        { name: 'S. Raghunathan', din: '00012345', designation: 'Managing Director', appointedOn: '2016-04-18' },
        {
          name: 'Meera Raghavan',
          din: '07891234',
          designation: 'Additional Director',
          appointedOn: '2023-06-15',
        },
      ],
    },
  },
];

const demoPack = {
  meta: {
    schemaVersion: '1.0',
    title: 'Kaveri Cold Chain Private Limited — illustrative filing pack',
    generatedAt: '2026-12-28',
    disclaimer: 'Synthetic demo data for the FileSure take-home project. Not a real company.',
  },
  company: {
    name: 'Kaveri Cold Chain Private Limited',
    cin: 'U63030TN2016PTC112345',
    status: 'Active',
    incorporatedOn: '2016-04-18',
    industry: 'Cold storage & refrigerated logistics',
    registeredOffice: '14, Sathyamurthy Road, Ganapathy, Coimbatore, Tamil Nadu 641006',
    authorisedCapital: 100_000_000,
    paidUpCapital: 50_000_000,
    directors: demoBaseDirectors,
  },
  filings: demoFilings,
};

/* ------------------------------------------------------------------ */
/*  ##### CLEAN SAMPLE — Malabar Spice Trading Private Limited #####   */
/*  Four tidy years and one charge. No findings should be detected.    */
/* ------------------------------------------------------------------ */

const cleanYears = [
  {
    fyStart: 2021,
    figures: { rev: 28.4, other: 0.18, expenses: 24.7, tax: 0.98, finance: 0.35 },
    agm: '2022-09-29',
    aocFiled: '2022-10-21',
    mgtFiled: '2022-11-22',
  },
  {
    fyStart: 2022,
    figures: { rev: 34.6, other: 0.22, expenses: 29.65, tax: 1.3, finance: 0.38 },
    agm: '2023-09-28',
    aocFiled: '2023-10-20',
    mgtFiled: '2023-11-20',
  },
  {
    fyStart: 2023,
    figures: { rev: 41.2, other: 0.27, expenses: 34.55, tax: 1.74, finance: 0.41 },
    agm: '2024-09-30',
    aocFiled: '2024-10-22',
    mgtFiled: '2024-11-21',
  },
  {
    fyStart: 2024,
    figures: { rev: 50.1, other: 0.31, expenses: 41.18, tax: 2.32, finance: 0.44 },
    agm: '2025-09-29',
    aocFiled: '2025-10-21',
    mgtFiled: '2025-11-20',
  },
];

const cleanDirectors = [
  { name: 'Anitha Menon', din: '06451234', designation: 'Managing Director', appointedOn: '2014-07-21' },
  { name: 'Rajesh Nair', din: '07123456', designation: 'Director', appointedOn: '2016-09-01' },
];

const cleanFilings = [];
let cleanCounter = 0;
const nextCleanId = () => `CL-${String(++cleanCounter).padStart(3, '0')}`;
const cleanSrn = (tag, fyStart) => `CL${String(fyStart + 1).slice(-2)}${tag}`;

cleanYears.forEach((year, index) => {
  const periodEnd = `${year.fyStart + 1}-03-31`;
  const label = fyLabel(year.fyStart);
  const prev = index > 0 ? cleanYears[index - 1] : null;
  const prevPeriodEnd = prev ? `${prev.fyStart + 1}-03-31` : null;

  if (year.fyStart === 2021) {
    cleanFilings.push({
      id: nextCleanId(),
      srn: cleanSrn('ADT01', year.fyStart),
      form: 'ADT-1',
      filedAt: '2022-10-01',
      status: 'Filed',
      normalFee: 300,
      summary: 'Appointment of statutory auditor (M/s Nair & Co.) for five years.',
    });
  }
  if (year.fyStart === 2022) {
    cleanFilings.push({
      id: nextCleanId(),
      srn: cleanSrn('CHG01', year.fyStart),
      form: 'CHG-1',
      filedAt: '2022-07-11',
      status: 'Filed',
      normalFee: 200,
      summary: 'Creation of a working-capital charge.',
      charge: {
        chargeId: '1005587120',
        holderName: 'Malabar Mercantile Bank Limited',
        amount: 45_000_000,
        chargeType: 'creation',
        effectiveDate: '2022-07-01',
      },
    });
  }
  cleanFilings.push({
    id: nextCleanId(),
    srn: cleanSrn('AOC01', year.fyStart),
    form: 'AOC-4',
    filedAt: year.aocFiled,
    periodLabel: label,
    periodEnd,
    agmDate: year.agm,
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: `Audited financial statements for ${label}.`,
    financials: financials(year.figures, {
      unit: 'INR',
      compsInput: prev ? prev.figures : null,
      periodEnd: prevPeriodEnd,
    }),
  });
  cleanFilings.push({
    id: nextCleanId(),
    srn: cleanSrn('MGT01', year.fyStart),
    form: 'MGT-7A',
    filedAt: year.mgtFiled,
    periodLabel: label,
    periodEnd,
    agmDate: year.agm,
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: `Annual return for ${label}.`,
    annualReturn: { directors: cleanDirectors },
  });
  if (year.fyStart === 2024) {
    cleanFilings.push({
      id: nextCleanId(),
      srn: cleanSrn('ADT01', year.fyStart),
      form: 'ADT-1',
      filedAt: '2024-10-01',
      status: 'Filed',
      normalFee: 300,
      summary: 'Re-appointment of statutory auditor (M/s Nair & Co.) for five years.',
    });
  }
});

cleanFilings.sort((a, b) => a.filedAt.localeCompare(b.filedAt));

const cleanPack = {
  meta: {
    schemaVersion: '1.0',
    title: 'Malabar Spice Trading Private Limited — clean sample',
    generatedAt: '2026-12-28',
    disclaimer: 'Synthetic sample data for the FileSure take-home project. Not a real company.',
  },
  company: {
    name: 'Malabar Spice Trading Private Limited',
    cin: 'U15490KL2014PTC036987',
    status: 'Active',
    incorporatedOn: '2014-07-21',
    industry: 'Spices processing & exports',
    registeredOffice: '18/402, Netaji Road, Kozhikode, Kerala 673001',
    authorisedCapital: 60_000_000,
    paidUpCapital: 40_000_000,
    directors: cleanDirectors,
  },
  filings: cleanFilings,
};

/* ------------------------------------------------------------------ */
/*  ##### LONG SAMPLE — 24 years, 99 filings, very long names #####    */
/* ------------------------------------------------------------------ */

const longName = 'Shri Venkateshwara Sundaram Precision Engineering and Cold Logistics Private Limited';
const longCompany = {
  name: longName,
  cin: 'U29253TN2001PTC045678',
  status: 'Active',
  incorporatedOn: '2001-05-12',
  industry: 'Precision engineering & cold logistics',
  registeredOffice:
    'Plot No. 47-B, Phase II, Sidco Industrial Estate, Thirumudivakkam, Chennai, Tamil Nadu 600044',
  authorisedCapital: 250_000_000,
  paidUpCapital: 120_000_000,
  directors: [
    {
      name: 'Venkateshwara Sundaram Raghunathan',
      din: '00123456',
      designation: 'Managing Director',
      appointedOn: '2001-05-12',
    },
    {
      name: 'Lakshmi Priya Venkateshwara Sundaram',
      din: '03456789',
      designation: 'Director',
      appointedOn: '2001-05-12',
    },
  ],
};

const longFilings = [];
let longCounter = 0;
const nextLongId = () => `LG-${String(++longCounter).padStart(3, '0')}`;
const longSrn = (tag, fyStart, seq) => `LG${String((fyStart + 1) % 100).padStart(2, '0')}${tag}${String(seq).padStart(3, '0')}`;

let previousRaw = null;
let previousPeriodEnd = null;

for (let i = 0; i < 24; i += 1) {
  const fyStart = 2001 + i;
  const endYear = fyStart + 1;
  const periodEnd = `${endYear}-03-31`;
  const label = fyLabel(fyStart);

  // Rupee-exact figures, so every arithmetic check ties without rounding help.
  const revenue = Math.round(8.5 * CRORE * Math.pow(1.13, i) * (1 + 0.035 * Math.sin(i * 1.3)));
  const otherIncome = Math.round(revenue * 0.008);
  const totalIncome = revenue + otherIncome;
  const pbtMargin = 0.085 + 0.0012 * i + 0.005 * Math.cos(i * 0.9);
  const profitBeforeTax = Math.round(totalIncome * pbtMargin);
  const totalExpenses = totalIncome - profitBeforeTax;
  const taxExpense = Math.round(profitBeforeTax * 0.25);
  const netProfit = profitBeforeTax - taxExpense;
  const financeCosts = Math.round(revenue * 0.012);
  const raw = {
    revenueFromOperations: revenue,
    otherIncome,
    totalIncome,
    totalExpenses,
    profitBeforeTax,
    taxExpense,
    netProfit,
    financeCosts,
  };
  const comps = previousRaw ? { periodEnd: previousPeriodEnd, ...previousRaw } : null;
  const agmDate = `${endYear}-09-27`;

  // DPT-3 is filed in June (same financial year, before the AGM).
  longFilings.push({
    id: nextLongId(),
    srn: longSrn('DPT', fyStart, 1),
    form: 'DPT-3',
    filedAt: `${endYear}-06-25`,
    periodLabel: label,
    periodEnd,
    status: 'Filed',
    normalFee: 0,
    summary: 'Return of deposits and exempted deposits — nil.',
  });
  longFilings.push({
    id: nextLongId(),
    srn: longSrn('ADT', fyStart, 2),
    form: 'ADT-1',
    filedAt: `${endYear}-10-01`,
    status: 'Filed',
    normalFee: 300,
    summary: i % 5 === 0 ? 'Appointment of statutory auditor for five years.' : 'Re-appointment of statutory auditor for five years.',
  });
  longFilings.push({
    id: nextLongId(),
    srn: longSrn('AOC', fyStart, 3),
    form: 'AOC-4',
    filedAt: `${endYear}-10-20`,
    periodLabel: label,
    periodEnd,
    agmDate,
    status: 'Filed',
    normalFee: 600,
    additionalFee: 0,
    summary: `Audited financial statements for ${label}.`,
    financials: {
      unit: 'INR',
      ...raw,
      ...(comps ? { comparatives: comps } : {}),
    },
  });
  longFilings.push({
    id: nextLongId(),
    srn: longSrn('MGT', fyStart, 4),
    form: 'MGT-7A',
    filedAt: `${endYear}-11-18`,
    periodLabel: label,
    periodEnd,
    agmDate,
    status: 'Filed',
    normalFee: 300,
    additionalFee: 0,
    summary: `Annual return for ${label}.`,
    annualReturn: { directors: longCompany.directors },
  });

  previousRaw = raw;
  previousPeriodEnd = periodEnd;
}

// A few corporate events, so the long timeline is not only financials.
const longEvents = [
  {
    key: 'CHG-A',
    form: 'CHG-1',
    filedAt: '2012-08-20',
    effectiveDate: '2012-08-10',
    amount: 30_000_000,
    chargeType: 'creation',
    summary: 'Creation of a working-capital charge.',
    chargeId: '1002998701',
  },
  {
    key: 'CHG-B',
    form: 'CHG-4',
    filedAt: '2020-02-25',
    effectiveDate: '2020-02-15',
    amount: 30_000_000,
    chargeType: 'satisfaction',
    summary: 'Satisfaction of the 2012 working-capital charge.',
    chargeId: '1002998701',
  },
  {
    key: 'CHG-C',
    form: 'CHG-1',
    filedAt: '2021-11-15',
    effectiveDate: '2021-11-05',
    amount: 125_000_000,
    chargeType: 'creation',
    summary: 'Creation of a term-loan charge for a new cold-storage block.',
    chargeId: '1005993402',
  },
];
longEvents.forEach((event, index) => {
  longFilings.push({
    id: `LG-E${String(index + 1).padStart(2, '0')}`,
    srn: `LGEVT000${index + 1}`,
    form: event.form,
    filedAt: event.filedAt,
    status: 'Filed',
    normalFee: event.form === 'CHG-1' ? 200 : 100,
    summary: event.summary,
    charge: {
      chargeId: event.chargeId,
      holderName: 'Coromandel Commercial Bank Limited',
      amount: event.amount,
      chargeType: event.chargeType,
      effectiveDate: event.effectiveDate,
    },
  });
});

const longPack = {
  meta: {
    schemaVersion: '1.0',
    title: `${longName} — long sample (24 years)`,
    generatedAt: '2026-12-28',
    disclaimer: 'Synthetic sample data for the FileSure take-home project. Not a real company.',
  },
  company: longCompany,
  filings: longFilings,
};

/* ------------------------------------------------------------------ */
/*  ##### EDGE-CASE SAMPLES #####                                      */
/* ------------------------------------------------------------------ */

const emptyPack = {
  meta: {
    schemaVersion: '1.0',
    title: 'Sundaram Logistics Private Limited — empty sample',
    generatedAt: '2026-12-28',
  },
  company: {
    name: 'Sundaram Logistics Private Limited',
    cin: 'U63030TN2018PTC123456',
    status: 'Active',
    incorporatedOn: '2018-06-11',
    industry: 'Logistics',
    registeredOffice: 'Chennai, Tamil Nadu',
  },
  filings: [],
};

const wrongShapePack = {
  meta: { schemaVersion: '1.0', title: 'Wrong-shape sample' },
  company: { name: 'Broken Shape Components Private Limited' },
  filings: [
    {
      id: 'WS-001',
      form: 'AOC-4',
      // srn is missing, and filedAt is not a real calendar date
      filedAt: '2024-13-40',
    },
    {
      id: 'WS-002',
      srn: 'AA2410002',
      form: 'AOC-4',
      filedAt: '2024-10-25',
      financials: {
        unit: 'USD',
        revenueFromOperations: 'many',
      },
    },
  ],
};

const malformedText = `{
  "company": { "name": "Syntax Error Textiles Private Limited" },
  "filings": [
    {
      "id": "BAD-001",
      "srn": "AA2410001",
      "form": "AOC-4",
      "filedAt": "2024-10-25",
    }
  ]
}
`;

/* ------------------------------------------------------------------ */
/*  Write everything                                                   */
/* ------------------------------------------------------------------ */

writeJson('public/data/filings.json', demoPack);
writeJson('public/samples/clean.json', cleanPack);
writeJson('public/samples/large.json', longPack);
writeJson('public/samples/empty.json', emptyPack);
writeJson('public/samples/wrong.json', wrongShapePack);
writeText('public/samples/malformed.json', malformedText);

console.log('Generated:');
console.log(`  public/data/filings.json          ${demoPack.filings.length} raw filings`);
console.log(`  public/samples/clean.json         ${cleanPack.filings.length} filings`);
console.log(`  public/samples/large.json         ${longPack.filings.length} filings, 24 years`);
console.log('  public/samples/empty.json');
console.log('  public/samples/wrong.json');
console.log('  public/samples/malformed.json');
