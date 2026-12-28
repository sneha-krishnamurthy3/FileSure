import { useState } from 'react';
import type { Report } from '../domain/types';
import type { SourceInfo } from '../source';
import { FindingsSection } from './FindingsSection';
import { FilingsSection } from './FilingsSection';
import { Hero } from './Hero';
import { MoneySection } from './MoneySection';
import { YearSection } from './YearSection';

interface ReportViewProps {
  report: Report;
  source: SourceInfo;
  onDownload: () => void;
  onLoadClick: () => void;
}

const VISIBLE_YEAR_CARDS = 8;

export function ReportView({ report, source, onDownload, onLoadClick }: ReportViewProps) {
  const allYears = report.story.years;
  const defaultFy = report.story.latest?.fyStart ?? allYears[allYears.length - 1]?.fyStart ?? null;
  const [selectedFy, setSelectedFy] = useState<number | null>(defaultFy);
  const [showAllYears, setShowAllYears] = useState(false);

  const hiddenCount = Math.max(0, allYears.length - VISIBLE_YEAR_CARDS);
  const hiddenYears = showAllYears ? [] : allYears.slice(0, hiddenCount).map((year) => year.fyStart);
  const visibleYears = showAllYears ? allYears : allYears.slice(Math.max(0, allYears.length - VISIBLE_YEAR_CARDS));

  const scrollToYear = (fyStart: number) => {
    const reduceMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      document.getElementById(`year-${fyStart}`)?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 70);
  };

  const handleSelectYear = (fyStart: number) => {
    setSelectedFy(fyStart);
    if (hiddenYears.includes(fyStart)) setShowAllYears(true);
    scrollToYear(fyStart);
  };

  return (
    <>
      <Hero report={report} source={source} onDownload={onDownload} onLoadClick={onLoadClick} />
      <YearSection
        allYears={allYears}
        visibleYears={visibleYears}
        hiddenCount={hiddenCount}
        showAll={showAllYears}
        onToggleShowAll={() => setShowAllYears((current) => !current)}
        selectedFy={selectedFy}
        onSelectYear={handleSelectYear}
      />
      <MoneySection report={report} selectedFy={selectedFy} onSelectYear={handleSelectYear} />
      <FindingsSection findings={report.findings} counts={report.findingCounts} />
      <FilingsSection report={report} onDownload={onDownload} />
    </>
  );
}
