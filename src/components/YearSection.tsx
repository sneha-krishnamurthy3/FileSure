import { useEffect, useRef } from 'react';
import type { YearEvent, YearStory } from '../domain/types';
import { formatCompactRupees, formatUnsignedPct } from '../domain/format';
import {
  AlertIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  FileIcon,
  GapIcon,
  LandmarkIcon,
  UserIcon,
} from './Icons';

interface YearSectionProps {
  allYears: YearStory[];
  visibleYears: YearStory[];
  hiddenCount: number;
  showAll: boolean;
  onToggleShowAll: () => void;
  selectedFy: number | null;
  onSelectYear: (fyStart: number) => void;
}

interface YearFlag {
  label: string;
  tone: 'info' | 'warn' | 'muted';
}

function eventIcon(kind: YearEvent['kind']) {
  if (kind === 'director') return <UserIcon size={15} />;
  if (kind === 'charge') return <LandmarkIcon size={15} />;
  if (kind === 'gap') return <GapIcon size={15} />;
  return <FileIcon size={15} />;
}

function flagsForYear(year: YearStory): YearFlag[] {
  const flags: YearFlag[] = [];
  if (!year.hasFinancials) flags.push({ label: 'No AOC-4', tone: 'warn' });
  if (year.isRestated) flags.push({ label: 'Restated', tone: 'info' });
  if (year.unitCorrected) flags.push({ label: 'Unit corrected', tone: 'info' });
  if (year.netProfitCorrected) flags.push({ label: 'Net profit corrected', tone: 'info' });
  if (year.labelCorrected) flags.push({ label: 'Period label corrected', tone: 'info' });
  return flags;
}

function YearCard({ year, selected }: { year: YearStory; selected: boolean }) {
  const flags = flagsForYear(year);
  const figures = year.figures;
  const findingCount = year.findingCodes.length;

  return (
    <article
      id={`year-${year.fyStart}`}
      className={`year-card${selected ? ' is-selected' : ''}${year.hasFinancials ? '' : ' is-without-financials'}`}
      aria-labelledby={`year-title-${year.fyStart}`}
    >
      <div className="year-marker" aria-hidden="true">
        <span className="year-marker-short">{year.shortLabel}</span>
        <span className="year-marker-long">{year.fyLabel}</span>
        <span className="year-marker-line" />
      </div>

      <div className="year-body">
        {flags.length > 0 || findingCount > 0 ? (
          <div className="year-top">
            <div className="year-flags">
              {flags.map((flag) => (
                <span key={flag.label} className={`mini-flag flag-${flag.tone}`}>
                  {flag.label}
                </span>
              ))}
            </div>
            {findingCount > 0 ? (
              <a className="year-finding-link" href="#findings">
                {findingCount} finding{findingCount === 1 ? '' : 's'} explained
                <ArrowRightIcon size={14} />
              </a>
            ) : null}
          </div>
        ) : null}

        <h3 id={`year-title-${year.fyStart}`} className="year-headline">
          {year.headline}
        </h3>
        <p className="year-narrative">{year.narrative}</p>

        {year.hasFinancials && figures ? (
          <dl className="year-metrics">
            <div>
              <dt>Revenue</dt>
              <dd>{formatCompactRupees(figures.revenue)}</dd>
            </div>
            <div>
              <dt>Net profit</dt>
              <dd className={figures.netProfit !== null && figures.netProfit < 0 ? 'is-loss' : ''}>
                {formatCompactRupees(figures.netProfit)}
              </dd>
            </div>
            <div>
              <dt>Net margin</dt>
              <dd>{formatUnsignedPct(figures.netMarginPct, 1)}</dd>
            </div>
          </dl>
        ) : null}

        {year.events.length > 0 ? (
          <ul className="year-events" aria-label={`Corporate events in ${year.fyLabel}`}>
            {year.events.map((event, index) => (
              <li key={`${event.kind}-${event.date}-${index}`} className={`event event-${event.kind}`}>
                <span className="event-icon" aria-hidden="true">
                  {eventIcon(event.kind)}
                </span>
                <div className="event-text">
                  <strong>{event.title}</strong>
                  {event.detail ? <span className="event-detail">{event.detail}</span> : null}
                  {event.flag ? (
                    <span className="event-flag">
                      <AlertIcon size={13} />
                      {event.flag}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}

export function YearSection({
  allYears,
  visibleYears,
  hiddenCount,
  showAll,
  onToggleShowAll,
  selectedFy,
  onSelectYear,
}: YearSectionProps) {
  const railRef = useRef<HTMLDivElement | null>(null);

  // Keep the selected year visible inside the horizontal rail only — never
  // scroll the page vertically when the selection changes via a chart click.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || selectedFy === null) return;
    const chip = rail.querySelector<HTMLButtonElement>(`[data-fy="${selectedFy}"]`);
    if (!chip) return;
    const target = chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2;
    const maxScroll = rail.scrollWidth - rail.clientWidth;
    const left = Math.max(0, Math.min(maxScroll, target));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof rail.scrollTo === 'function') {
      rail.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      rail.scrollLeft = left;
    }
  }, [selectedFy]);

  return (
    <section id="years" className="section years-section" aria-labelledby="years-heading">
      <div className="container">
        <header className="section-head section-head-split">
          <div>
            <p className="section-kicker">
              <span>01</span> Year by year
            </p>
            <h2 id="years-heading">What happened, year after year.</h2>
          </div>
          <p className="section-deck">
            A plain-English account of each financial year: the numbers, what changed in the business, and the
            filings that marked it. Missing years stay visible — and blank.
          </p>
        </header>

        <div className="year-rail-wrap">
          <div className="year-rail" role="group" aria-label="Jump to a financial year" ref={railRef}>
            {allYears.map((year) => {
              const isSelected = selectedFy === year.fyStart;
              return (
                <button
                  key={year.fyStart}
                  type="button"
                  data-fy={year.fyStart}
                  className={`year-chip${isSelected ? ' is-selected' : ''}${year.hasFinancials ? '' : ' is-missing'}`}
                  aria-pressed={isSelected}
                  title={year.hasFinancials ? year.fyLabel : `${year.fyLabel} — no audited financials on file`}
                  onClick={() => onSelectYear(year.fyStart)}
                >
                  <span className="year-chip-dot" aria-hidden="true" />
                  {year.shortLabel}
                </button>
              );
            })}
          </div>
          <p className="year-rail-hint">Dotted year = no audited financials on file</p>
        </div>

        <div className="year-list">
          {visibleYears.map((year) => (
            <YearCard key={year.fyStart} year={year} selected={selectedFy === year.fyStart} />
          ))}
        </div>

        {hiddenCount > 0 ? (
          <div className="show-more-wrap">
            <button type="button" className="btn btn-ghost show-more-btn" onClick={onToggleShowAll}>
              <ChevronDownIcon size={17} className={showAll ? 'flip-icon' : ''} />
              <span>
                {showAll
                  ? 'Show fewer years'
                  : `Show ${hiddenCount} earlier year${hiddenCount === 1 ? '' : 's'}`}
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
