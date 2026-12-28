import { useState } from 'react';
import type { Filing, FilingTag, Report } from '../domain/types';
import { formatDate, formatRupees } from '../domain/format';
import { ChevronDownIcon, DownloadIcon, FileIcon } from './Icons';

interface FilingsSectionProps {
  report: Report;
  onDownload: () => void;
}

type FormTone = 'aoc' | 'mgt' | 'charge' | 'director' | 'other';

function formTone(form: string): FormTone {
  const upper = form.toUpperCase();
  if (upper.startsWith('AOC-4')) return 'aoc';
  if (upper.startsWith('MGT-7')) return 'mgt';
  if (upper.startsWith('CHG-')) return 'charge';
  if (upper.startsWith('DIR-')) return 'director';
  return 'other';
}

function periodText(filing: Filing): string {
  if (filing.periodLabel) return filing.periodLabel;
  if (filing.directorChange) {
    return filing.directorChange.changeType === 'appointment'
      ? 'Director appointed'
      : filing.directorChange.changeType === 'cessation'
        ? 'Director ceased'
        : 'Director change';
  }
  if (filing.charge) {
    return filing.charge.chargeType === 'creation'
      ? 'Charge created'
      : filing.charge.chargeType === 'satisfaction'
        ? 'Charge satisfied'
        : 'Charge modified';
  }
  if (filing.form.toUpperCase() === 'ADT-1') return 'Auditor appointment';
  return '—';
}

function feeText(filing: Filing): string {
  const total = (filing.normalFee ?? 0) + (filing.additionalFee ?? 0);
  return total > 0 ? formatRupees(total) : '—';
}

function rawPayload(filing: Filing): unknown | null {
  return filing.financials ?? filing.annualReturn ?? filing.directorChange ?? filing.charge ?? null;
}

function tagTone(tone: FilingTag['tone']): string {
  return `tag-${tone}`;
}

export function FilingsSection({ report, onDownload }: FilingsSectionProps) {
  const [visibleCount, setVisibleCount] = useState(8);
  const total = report.filings.length;
  const visible = report.filings.slice(0, visibleCount);
  const remaining = total - visible.length;
  const nextBatch = Math.min(25, remaining);
  const countText =
    report.duplicateCount > 0
      ? `${report.rawCount} records in the file · ${report.usedCount} used in the story · ${report.duplicateCount} duplicate${report.duplicateCount === 1 ? '' : 's'} excluded`
      : `${report.rawCount} record${report.rawCount === 1 ? '' : 's'} in the file · all used in the story`;

  return (
    <section id="filings" className="section filings-section" aria-labelledby="filings-heading">
      <div className="container">
        <header className="section-head section-head-split">
          <div>
            <p className="section-kicker">
              <span>04</span> The filing trail
            </p>
            <h2 id="filings-heading">The filings behind the story.</h2>
          </div>
          <p className="section-deck">
            Every raw record, including any we excluded. Open a row to see its original fields and figures. The
            download returns the file exactly as it was loaded.
          </p>
        </header>

        <div className="filings-toolbar">
          <p className="filings-count">
            <FileIcon size={16} />
            {countText}
          </p>
          <button type="button" className="btn btn-primary" onClick={onDownload}>
            <DownloadIcon size={17} />
            <span>Download raw filings (JSON)</span>
          </button>
        </div>

        <div className="filings-head" aria-hidden="true">
          <span>Form &amp; period</span>
          <span>Filed</span>
          <span>Fee</span>
          <span>Notes</span>
          <span />
        </div>

        <div className="filings-list">
          {visible.map((row) => {
            const { filing, tags } = row;
            const payload = rawPayload(filing);
            return (
              <details className="filing-item" key={filing.id}>
                <summary className="filing-summary">
                  <span className="filing-lead">
                    <span className={`form-badge form-${formTone(filing.form)}`}>{filing.form}</span>
                    <span className="filing-period">{periodText(filing)}</span>
                  </span>
                  <span className="filing-facts">
                    <span className="filing-date">{formatDate(filing.filedAt)}</span>
                    <span className="filing-fee">{feeText(filing)}</span>
                  </span>
                  <span className="filing-tags">
                    {tags.length > 0 ? (
                      tags.map((tag) => (
                        <span key={tag.label} className={`filing-tag ${tagTone(tag.tone)}`}>
                          {tag.label}
                        </span>
                      ))
                    ) : (
                      <span className="filing-tag tag-plain">As filed</span>
                    )}
                  </span>
                  <span className="filing-chevron" aria-hidden="true">
                    <ChevronDownIcon size={18} />
                  </span>
                </summary>

                <div className="filing-detail">
                  <dl className="filing-facts-grid">
                    <div>
                      <dt>SRN</dt>
                      <dd className="mono">{filing.srn}</dd>
                    </div>
                    <div>
                      <dt>Record ID</dt>
                      <dd className="mono">{filing.id}</dd>
                    </div>
                    <div>
                      <dt>Filed on</dt>
                      <dd>{formatDate(filing.filedAt)}</dd>
                    </div>
                    {filing.periodEnd ? (
                      <div>
                        <dt>Period end</dt>
                        <dd>{formatDate(filing.periodEnd)}</dd>
                      </div>
                    ) : null}
                    {filing.agmDate ? (
                      <div>
                        <dt>AGM date</dt>
                        <dd>{formatDate(filing.agmDate)}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt>Normal fee</dt>
                      <dd>{filing.normalFee !== undefined ? formatRupees(filing.normalFee) : '—'}</dd>
                    </div>
                    <div>
                      <dt>Additional fee</dt>
                      <dd>{filing.additionalFee ? formatRupees(filing.additionalFee) : 'Nil'}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>{filing.status ?? 'Filed'}</dd>
                    </div>
                  </dl>

                  {filing.summary ? <p className="filing-summary-text">{filing.summary}</p> : null}

                  {payload !== null ? (
                    <div className="filing-raw">
                      <p className="filing-raw-label">Payload as filed</p>
                      <pre tabIndex={0} aria-label={`Raw payload for ${filing.form} ${filing.id}`}>
                        {JSON.stringify(payload, null, 2)}
                      </pre>
                    </div>
                  ) : null}
                </div>
              </details>
            );
          })}
        </div>

        {remaining > 0 ? (
          <div className="show-more-wrap">
            <button
              type="button"
              className="btn btn-ghost show-more-btn"
              onClick={() => setVisibleCount((count) => Math.min(total, count + 25))}
            >
              <ChevronDownIcon size={17} />
              <span>
                Show {nextBatch} more filing{nextBatch === 1 ? '' : 's'}
                {remaining > nextBatch ? ` · ${remaining - nextBatch} still hidden` : ''}
              </span>
            </button>
          </div>
        ) : total > 8 ? (
          <p className="filings-end">All {total} filings are shown.</p>
        ) : null}
      </div>
    </section>
  );
}
