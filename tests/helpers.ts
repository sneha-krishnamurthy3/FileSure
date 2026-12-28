import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPackFromText } from '../src/domain/validation';
import type { FilingPack, LoadedError } from '../src/domain/types';

export function readText(relativePath: string): string {
  return readFileSync(join(process.cwd(), relativePath), 'utf8');
}

export function loadValid(relativePath: string): FilingPack {
  const result = loadPackFromText(readText(relativePath));
  if (!result.ok) throw new Error(`Expected valid pack: ${JSON.stringify(result.error)}`);
  return result.pack;
}

export function loadError(relativePath: string): LoadedError {
  const result = loadPackFromText(readText(relativePath));
  if (result.ok) throw new Error('Expected an input error, but the pack was valid.');
  return result.error;
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
