export type SampleId = 'clean' | 'empty' | 'wrong' | 'malformed' | 'large';

export interface SampleInfo {
  id: SampleId;
  label: string;
  meta: string;
  blurb: string;
  /** Relative to the site's base URL. */
  path: string;
  downloadName: string;
  badge: string;
  stamp: string;
}

export const DEMO_FILE = {
  path: 'data/filings.json',
  downloadName: 'kaveri-cold-chain-filings.json',
  badge: 'Illustrative demo',
  stamp: 'Demo company · not a real company',
};

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const SAMPLES: SampleInfo[] = [
  {
    id: 'clean',
    label: 'Clean company',
    meta: '4 years · 0 issues',
    blurb: 'A tidy pack. Every check should come back clear.',
    path: 'samples/clean.json',
    downloadName: 'malabar-spice-clean.json',
    badge: 'Sample · clean pack',
    stamp: 'Synthetic sample · no issues',
  },
  {
    id: 'empty',
    label: 'Empty pack',
    meta: 'Company, no filings',
    blurb: 'A valid file with nothing to tell yet.',
    path: 'samples/empty.json',
    downloadName: 'sample-empty.json',
    badge: 'Sample · empty pack',
    stamp: 'Synthetic sample · empty',
  },
  {
    id: 'wrong',
    label: 'Wrong shape',
    meta: 'Missing fields',
    blurb: 'Valid JSON, but the fields are not a filing pack.',
    path: 'samples/wrong.json',
    downloadName: 'sample-wrong-shape.json',
    badge: 'Sample · wrong shape',
    stamp: 'Synthetic sample · invalid fields',
  },
  {
    id: 'malformed',
    label: 'Broken JSON',
    meta: 'Syntax error',
    blurb: 'A file with a trailing comma. Shows the error message.',
    path: 'samples/malformed.json',
    downloadName: 'sample-malformed.json',
    badge: 'Sample · malformed JSON',
    stamp: 'Synthetic sample · broken syntax',
  },
  {
    id: 'large',
    label: 'Long pack',
    meta: '24 years · 99 filings',
    blurb: 'Long names, a 24-year timeline and a long filing list.',
    path: 'samples/large.json',
    downloadName: 'sample-long-pack.json',
    badge: 'Sample · long pack',
    stamp: 'Synthetic sample · 24 years',
  },
];

export function findSample(id: string | null | undefined): SampleInfo | undefined {
  if (!id) return undefined;
  return SAMPLES.find((sample) => sample.id === id);
}
