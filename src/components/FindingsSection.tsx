import { useState } from 'react';
import type { Finding, FindingKind } from '../domain/types';
import { fyLabel } from '../domain/format';
import { CheckIcon, ShieldCheckIcon } from './Icons';

interface FindingsSectionProps {
  findings: Finding[];
  counts: Record<FindingKind, number>;
}

type Filter = 'all' | FindingKind;

const KIND_META: Record<FindingKind, { label: string; short: string }> = {
  adjusted: { label: 'Adjusted', short: 'Adjusted' },
  flagged: { label: 'Flagged for review', short: 'Flagged' },
  compliance: { label: 'Compliance note', short: 'Compliance' },
};

const IMPACT_LABEL: Record<Finding['impact'], string> = {
  high: 'High impact',
  medium: 'Medium impact',
  low: 'Low impact',
};

const FILTER_ORDER: Filter[] = ['all', 'adjusted', 'flagged', 'compliance'];

const CHECKS_RUN = [
  'Duplicate filings',
  'Unit labels',
  'Period labels',
  'Profit arithmetic',
  'Restatements',
  'Missing years',
  'Director dates',
  'Late filings',
];

export function FindingsSection({ findings, counts }: FindingsSectionProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const visible = findings.filter((finding) => filter === 'all' || finding.kind === filter);

  const filterLabel = (id: Filter): string => {
    if (id === 'all') return 'All';
    return KIND_META[id].short;
  };
  const filterCount = (id: Filter): number => (id === 'all' ? findings.length : counts[id]);

  return (
    <section id="findings" className="section findings-section" aria-labelledby="findings-heading">
      <div className="container">
        <header className="section-head section-head-split">
          <div>
            <p className="section-kicker">
              <span>03</span> What we found
            </p>
            <h2 id="findings-heading">The problems hidden in the filings.</h2>
          </div>
          <p className="section-deck">
            We adjust a figure only when the filings give us enough to recompute it. When they conflict, we flag
            it for review instead of guessing. Every change is shown here, with its evidence.
          </p>
        </header>

        {findings.length === 0 ? (
          <div className="clean-bill">
            <div className="clean-seal" aria-hidden="true">
              <ShieldCheckIcon size={34} />
            </div>
            <div className="clean-copy">
              <p className="clean-kicker">All clear</p>
              <h3>No data problems found in this pack.</h3>
              <p>
                Every figure adds up, every year lines up, and nothing contradicts another filing. We still ran
                all eight checks; here is what came back clear.
              </p>
              <div className="clean-checks">
                {CHECKS_RUN.map((check) => (
                  <span className="clean-check" key={check}>
                    <CheckIcon size={13} />
                    {check}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="findings-bar">
              <p className="findings-tally">
                <strong>{findings.length}</strong> thing{findings.length === 1 ? '' : 's'} needed a closer look
                <span className="tally-dot" aria-hidden="true" />
                <span className="tally-adjusted">{counts.adjusted} adjusted</span>
                <span className="tally-flagged">{counts.flagged} flagged</span>
                <span className="tally-compliance">{counts.compliance} compliance</span>
              </p>
              <div className="filter-group" role="group" aria-label="Filter findings by how they were handled">
                {FILTER_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`filter-chip filter-${id}${filter === id ? ' is-active' : ''}`}
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                  >
                    {filterLabel(id)}
                    <span className="filter-count">{filterCount(id)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="finding-list">
              {visible.map((finding) => {
                const originalIndex = findings.indexOf(finding) + 1;
                const meta = KIND_META[finding.kind];
                const titleId = `finding-title-${originalIndex}`;
                return (
                  <article
                    key={`${finding.code}-${originalIndex}`}
                    id={`finding-${originalIndex}`}
                    className={`finding-card finding-${finding.kind}`}
                    aria-labelledby={titleId}
                  >
                    <div className="finding-index" aria-hidden="true">
                      {String(originalIndex).padStart(2, '0')}
                    </div>

                    <div className="finding-main">
                      <div className="finding-badges">
                        <span className={`kind-pill kind-${finding.kind}`}>
                          <span className="kind-dot" aria-hidden="true" />
                          {meta.label}
                        </span>
                        <span className="fy-pill">
                          {finding.fyStart !== null ? fyLabel(finding.fyStart) : 'Whole pack'}
                        </span>
                        <span className="impact-label">{IMPACT_LABEL[finding.impact]}</span>
                      </div>

                      <h3 id={titleId} className="finding-title">
                        {finding.title}
                      </h3>

                      <dl className="finding-copy">
                        <div>
                          <dt>What we found</dt>
                          <dd>{finding.whatWeFound}</dd>
                        </div>
                        <div className="did-block">
                          <dt>What we did</dt>
                          <dd>{finding.whatWeDid}</dd>
                        </div>
                        <div>
                          <dt>Why it matters</dt>
                          <dd>{finding.whyItMatters}</dd>
                        </div>
                      </dl>
                    </div>

                    <aside className="evidence" aria-label={`Evidence for finding ${originalIndex}`}>
                      <h4>Evidence</h4>
                      <dl className="evidence-list">
                        {finding.evidence.map((row, index) => (
                          <div className="evidence-row" key={`${row.label}-${index}`}>
                            <dt>{row.label}</dt>
                            <dd>{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                      {finding.filingIds.length > 0 ? (
                        <div className="evidence-ids">
                          <span>Filings</span>
                          <span className="evidence-id-list">
                            {finding.filingIds.map((id) => (
                              <code key={id}>{id}</code>
                            ))}
                          </span>
                        </div>
                      ) : null}
                    </aside>
                  </article>
                );
              })}
            </div>

            <p className="findings-footnote">
              <ShieldCheckIcon size={16} />
              <span>
                Every adjustment above is applied in memory to build the story. The download button always
                returns the original file, untouched.
              </span>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
