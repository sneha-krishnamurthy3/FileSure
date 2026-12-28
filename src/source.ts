export interface SourceInfo {
  kind: 'demo' | 'sample' | 'upload';
  /** Short badge shown in the hero and error states. */
  badge: string;
  /** Stamp-like line on the company record card. */
  stamp: string;
  /** File name used when the raw pack is downloaded. */
  downloadName: string;
  /** Human-readable name of the source (used for accessibility labels). */
  label: string;
}

export function safeDownloadName(fileName: string): string {
  const cleaned = fileName
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return cleaned || 'filings.json';
}
