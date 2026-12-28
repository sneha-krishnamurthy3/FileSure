import type { ReactNode } from 'react';
import type { Report } from '../domain/types';
import { formatCompactRupees, formatDate } from '../domain/format';
import type { SourceInfo } from '../source';
import { ArrowDownIcon, CheckIcon, DownloadIcon, LandmarkIcon } from './Icons';

interface HeroProps {
  report: Report;
  source: SourceInfo;
  onDownload: () => void;
  onLoadClick: () => void;
}

function splitHeadline(headline: string): { lead: string; tail: string } {
  const breakAt = headline.indexOf('. ');
  if (breakAt === -1) return { lead: headline, tail: '' };
  return { lead: headline.slice(0, breakAt + 1), tail: headline.slice(breakAt + 2) };
}

function TrendIcon({ tone, detail }: { tone: 'positive' | 'negative' | 'neutral'; detail: string }) {
  const arrow = detail.startsWith('▲') ? 'up' : detail.startsWith('▼') ? 'down' : 'flat';
  return (
    <span className={`kpi-trend trend-${tone}`}>
      <span className="kpi-trend-icon" aria-hidden="true">
        {arrow === 'up' ? '↗' : arrow === 'down' ? '↘' : '→'}
      </span>
      <span>{detail.replace(/^[▲▼→]\s*/, '')}</span>
    </span>
  );
}

export function Hero({ report, source, onDownload, onLoadClick }: HeroProps) {
  const { company } = report.pack;
  const { story } = report;
  const { lead, tail } = splitHeadline(story.headline);

  const metaBits: string[] = [];
  if (company.cin) metaBits.push(`CIN ${company.cin}`);
  if (company.llpin) metaBits.push(`LLPIN ${company.llpin}`);
  if (company.incorporatedOn) metaBits.push(`Incorporated ${formatDate(company.incorporatedOn)}`);
  if (company.industry) metaBits.push(company.industry);

  const recordRows: { label: string; value: ReactNode }[] = [];
  if (company.cin) recordRows.push({ label: 'CIN', value: <span className="mono">{company.cin}</span> });
  if (company.llpin) recordRows.push({ label: 'LLPIN', value: <span className="mono">{company.llpin}</span> });
  if (company.status) recordRows.push({ label: 'Status', value: company.status });
  if (company.incorporatedOn) recordRows.push({ label: 'Incorporated', value: formatDate(company.incorporatedOn) });
  if (company.industry) recordRows.push({ label: 'Business', value: company.industry });
  if (company.registeredOffice) recordRows.push({ label: 'Registered office', value: company.registeredOffice });
  if (company.paidUpCapital !== null && company.paidUpCapital !== undefined) {
    recordRows.push({
      label: 'Capital',
      value:
        company.authorisedCapital !== null && company.authorisedCapital !== undefined
          ? `${formatCompactRupees(company.paidUpCapital)} paid-up · ${formatCompactRupees(company.authorisedCapital)} authorised`
          : `${formatCompactRupees(company.paidUpCapital)} paid-up`,
    });
  }
  if (company.directors && company.directors.length > 0) {
    recordRows.push({
      label: 'Directors',
      value: (
        <span className="record-directors">
          {company.directors.map((director) => (
            <span key={`${director.din}-${director.name}`}>
              {director.name}
              {director.designation ? <em> · {director.designation}</em> : null}
            </span>
          ))}
        </span>
      ),
    });
  }

  const filingSummaryBits: string[] = [`${report.rawCount} filing${report.rawCount === 1 ? '' : 's'} in the pack`];
  if (report.duplicateCount > 0) {
    filingSummaryBits.push(`${report.duplicateCount} duplicate${report.duplicateCount === 1 ? '' : 's'} excluded`);
  }
  filingSummaryBits.push(
    report.findings.length === 0
      ? 'no data issues found'
      : `${report.findings.length} finding${report.findings.length === 1 ? '' : 's'} explained`,
  );

  return (
    <section className="hero" aria-labelledby="story-title">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow-row">
            <span className="eyebrow">Company story</span>
            <span className="eyebrow-dot" aria-hidden="true" />
            <span className="source-tag">{source.badge}</span>
            {company.status ? (
              <span className="status-pill">
                <span className="status-dot" aria-hidden="true" />
                {company.status}
              </span>
            ) : null}
          </div>

          <h1
            id="story-title"
            className={`display hero-name${company.name.length > 44 ? ' is-long' : company.name.length > 28 ? ' is-medium' : ''}`}
          >
            {company.name}
          </h1>

          {metaBits.length > 0 ? <p className="hero-meta">{metaBits.join('  ·  ')}</p> : null}

          <p className="hero-headline">
            <span>{lead}</span>
            {tail ? (
              <>
                {' '}
                <em>{tail}</em>
              </>
            ) : null}
          </p>

          <p className="hero-summary">{story.summary}</p>

          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onDownload}>
              <DownloadIcon size={18} />
              <span>Download filings (JSON)</span>
            </button>
            <a className="btn btn-ghost btn-lg" href="#years">
              <span>Read the story</span>
              <ArrowDownIcon size={17} />
            </a>
          </div>

          <p className="hero-caveat">
            {filingSummaryBits.map((bit, index) => (
              <span key={bit}>
                {index > 0 ? <span className="sep" aria-hidden="true">·</span> : null}
                {bit}
              </span>
            ))}
            <button type="button" className="text-link" onClick={onLoadClick}>
              Try another JSON file
            </button>
          </p>
        </div>

        <aside className="record-card" aria-label="Company record">
          <div className="record-head">
            <span className="record-kicker">
              <LandmarkIcon size={15} />
              Company record
            </span>
            <span className="record-stamp">MASTER DATA</span>
          </div>
          {recordRows.length > 0 ? (
            <dl className="record-list">
              {recordRows.map((row) => (
                <div className="record-row" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="record-empty">This pack has no company details beyond the name.</p>
          )}
          <div className="record-foot">
            <span className="record-seal" aria-hidden="true">
              <CheckIcon size={14} />
            </span>
            <span>{source.stamp}</span>
          </div>
        </aside>

        {story.kpis.length > 0 ? (
          <div className="kpi-area">
            <div className="kpi-grid" aria-label="Key figures at a glance">
              {story.kpis.map((kpi) => (
                <div className={`kpi-card${kpi.featured ? ' is-featured' : ''}`} key={kpi.id}>
                  <span className="kpi-label">{kpi.label}</span>
                  <strong className="kpi-value">{kpi.value}</strong>
                  <TrendIcon tone={kpi.tone} detail={kpi.detail} />
                </div>
              ))}
            </div>
            <p className="kpi-footnote">
              Latest audited year: <strong>{story.latest?.fyLabel ?? '—'}</strong>. Growth and margin changes
              compare <strong>{story.first?.fyLabel ?? '—'}</strong> with{' '}
              <strong>{story.latest?.fyLabel ?? '—'}</strong>
              {story.overall ? (
                <>
                  {' '}
                  ({story.overall.spanYears} {story.overall.spanYears === 1 ? 'year' : 'years'}
                  {story.missingYears.length > 0 ? ', across a gap in the filings' : ''}).{' '}
                  {report.findingCounts.adjusted > 0 ? (
                    <>
                      Figures use our corrected and restated numbers — <a href="#findings">see what changed</a>.
                    </>
                  ) : report.findings.length > 0 ? (
                    <>
                      No figures were changed — <a href="#findings">see what we flagged</a>.
                    </>
                  ) : (
                    <>No data problems found in the filings.</>
                  )}
                </>
              ) : (
                ' (only one year with financials is on file, so no trend is calculated).'
              )}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
