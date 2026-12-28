import type {
  AnnualFigures,
  Finding,
  FindingCode,
  GapRow,
  GapStory,
  Kpi,
  OverallChange,
  SeriesPoint,
  StoryModel,
  YearEvent,
  YearStory,
} from './types';
import {
  cagrPct,
  formatCompactRupees,
  formatNumber,
  formatRupeesWord,
  formatSignedPct,
  formatSignedPp,
  formatUnsignedPct,
  fyLabel,
  netMarginPct,
  pctChange,
  shortFy,
} from './format';

export interface StoryInput {
  eventsByFy: Map<number, YearEvent[]>;
  annualByFy: Map<number, AnnualFigures>;
  findings: Finding[];
}

function roundPct(pct: number): number {
  const rounded = Math.round(pct);
  return Object.is(rounded, -0) ? 0 : rounded;
}

function oneDecimalPct(pct: number): string {
  return `${Math.abs(pct).toFixed(1)}%`;
}

function trendArrow(pct: number): string {
  if (pct > 0.5) return '▲';
  if (pct < -0.5) return '▼';
  return '→';
}

const SMALL_NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

function spanText(span: number): string {
  const count = span <= 10 ? SMALL_NUMBERS[span] : String(span);
  return `in ${count} ${span === 1 ? 'year' : 'years'}`;
}

function changeWord(pct: number, digits = 0): string {
  const rounded = Number(Math.abs(pct).toFixed(digits));
  if (rounded === 0) return 'roughly flat';
  return `${pct > 0 ? 'up' : 'down'} ${rounded.toFixed(digits)}%`;
}

function revenueClause(overall: OverallChange, first: AnnualFigures, latest: AnnualFigures): string | null {
  const pct = overall.revenuePct;
  if (pct === null || first.revenue === null || latest.revenue === null) return null;
  const multiple = first.revenue > 0 && latest.revenue > 0 ? latest.revenue / first.revenue : null;
  if (Math.abs(pct) < 3) return 'Revenue held steady';
  if (pct > 0) {
    if (multiple !== null && multiple >= 2 && multiple < 2.25) return 'Revenue doubled';
    if (pct >= 400 && multiple !== null) return `Revenue grew ${formatNumber(multiple, 1)}-fold`;
    return `Revenue grew ${roundPct(pct)}%`;
  }
  return `Revenue fell ${Math.abs(roundPct(pct))}%`;
}

function profitClause(overall: OverallChange, first: AnnualFigures, latest: AnnualFigures): string | null {
  const start = first.netProfit;
  const end = latest.netProfit;
  if (start === null || end === null) return null;
  if (start > 0 && end > 0) {
    const pct = overall.profitPct;
    if (pct === null) return null;
    if (Math.abs(pct) < 3) return 'Profit held steady';
    const multiple = end / start;
    if (pct > 0) {
      if (multiple >= 2.25) {
        if (pct >= 400) return `Profit grew ${formatNumber(multiple, 1)}-fold`;
        return 'Profit more than doubled';
      }
      if (multiple >= 2) return 'Profit doubled';
      if (multiple >= 1.85) return 'Profit nearly doubled';
      const just = overall.revenuePct !== null && overall.revenuePct - pct >= 25 ? 'just ' : '';
      return `Profit grew ${just}${roundPct(pct)}%`;
    }
    return `Profit fell ${Math.abs(roundPct(pct))}%`;
  }
  if (start >= 0 && end < 0) return 'Profit swung to a loss';
  if (start < 0 && end >= 0) return 'The company returned to profit';
  if (start < 0 && end < 0) {
    if (end > start) return 'The loss narrowed';
    if (end < start) return 'The loss widened';
    return 'The loss held steady';
  }
  return null;
}

function buildHeadline(first: AnnualFigures | null, latest: AnnualFigures | null, overall: OverallChange | null): string {
  if (!first || !latest) return 'No financial statements in this pack';
  if (!overall) return `One year of numbers: ${formatCompactRupees(latest.revenue)} revenue, ${formatUnsignedPct(latest.netMarginPct, 1)} net margin`;
  const lead = revenueClause(overall, first, latest);
  const tail = profitClause(overall, first, latest);
  if (!lead && !tail) return 'The financial year is on file, but the main figures are incomplete';
  if (!lead) return `${tail}.`;
  if (!tail) return `${lead} ${spanText(overall.spanYears)}.`;
  return `${lead} ${spanText(overall.spanYears)}. ${tail}.`;
}

function describeProfitMove(firstProfit: number | null, latestProfit: number | null): string {
  if (firstProfit === null || latestProfit === null) return 'could not be compared across the period';
  if (firstProfit >= 0 && latestProfit < 0) {
    return `swung to a net loss of ${formatRupeesWord(Math.abs(latestProfit))}`;
  }
  if (firstProfit < 0 && latestProfit >= 0) {
    return `turned positive at ${formatRupeesWord(latestProfit)}`;
  }
  if (firstProfit < 0 && latestProfit < 0) {
    const absStart = Math.abs(firstProfit);
    const absEnd = Math.abs(latestProfit);
    if (Math.abs(absEnd - absStart) / absStart < 0.005) {
      return `held steady at a net loss of ${formatRupeesWord(absEnd)}`;
    }
    return `the net loss ${absEnd < absStart ? 'narrowed' : 'widened'} to ${formatRupeesWord(absEnd)}`;
  }
  const pct = pctChange(firstProfit, latestProfit);
  if (pct === null) return `ended at ${formatRupeesWord(latestProfit)}`;
  if (Math.abs(pct) < 0.5) return `was broadly flat at ${formatRupeesWord(latestProfit)}`;
  return `${pct > 0 ? 'rose' : 'fell'} ${Math.abs(roundPct(pct))}% to ${formatRupeesWord(latestProfit)}`;
}

function describeRevenueMove(firstRevenue: number | null, latestRevenue: number | null): string {
  if (firstRevenue === null || latestRevenue === null) return 'could not be compared across the period';
  const pct = pctChange(firstRevenue, latestRevenue);
  if (pct === null) return `ended at ${formatRupeesWord(latestRevenue)}`;
  if (Math.abs(pct) < 0.5) return `was broadly flat at ${formatRupeesWord(latestRevenue)}`;
  return `${pct > 0 ? 'rose' : 'fell'} ${Math.abs(roundPct(pct))}% to ${formatRupeesWord(latestRevenue)}`;
}

function buildSummary(
  first: AnnualFigures | null,
  latest: AnnualFigures | null,
  overall: OverallChange | null,
): string {
  if (!first || !latest) {
    return 'No AOC-4 with financial figures was found in this pack, so there is no revenue or profit story to show yet. The filings that are present are listed below.';
  }
  if (!overall) {
    const margin = latest.netMarginPct === null ? '' : ` and a net margin of ${formatUnsignedPct(latest.netMarginPct, 1)}`;
    return `${latest.fyLabel} is the only year with audited financials in this pack: revenue was ${formatRupeesWord(latest.revenue)} and net profit was ${formatRupeesWord(latest.netProfit)}${margin}. With one year, there is no trend to calculate yet.`;
  }
  const revenueMove = describeRevenueMove(first.revenue, latest.revenue);
  const profitMove = describeProfitMove(first.netProfit, latest.netProfit);
  const firstSentence = `Between ${first.fyLabel} and ${latest.fyLabel}, revenue ${revenueMove}, while net profit ${profitMove}.`;
  let marginSentence = '';
  if (first.netMarginPct !== null && latest.netMarginPct !== null) {
    const delta = latest.netMarginPct - first.netMarginPct;
    if (Math.abs(delta) < 0.05) {
      marginSentence = ` Net margin held steady at ${latest.netMarginPct.toFixed(1)}%.`;
    } else {
      const verb = delta > 0 ? 'improved' : 'slipped';
      marginSentence = ` Net margin ${verb} from ${first.netMarginPct.toFixed(1)}% to ${latest.netMarginPct.toFixed(1)}% (${formatSignedPp(delta)}).`;
    }
  } else if (latest.netMarginPct !== null) {
    marginSentence = ` Net margin was ${latest.netMarginPct.toFixed(1)}%.`;
  }
  return `${firstSentence}${marginSentence}`;
}

function buildKpis(first: AnnualFigures, latest: AnnualFigures, overall: OverallChange | null): Kpi[] {
  const kpis: Kpi[] = [];
  const fromLabel = first.fyLabel;

  /* 1 — Revenue */
  if (latest.revenue === null) {
    kpis.push({ id: 'revenue', label: `Revenue · ${latest.fyLabel}`, value: '—', detail: 'Revenue not reported', tone: 'neutral', featured: true });
  } else if (overall && overall.revenuePct !== null) {
    const pct = overall.revenuePct;
    kpis.push({
      id: 'revenue',
      label: `Revenue · ${latest.fyLabel}`,
      value: formatCompactRupees(latest.revenue),
      detail: `${trendArrow(pct)} ${Math.abs(roundPct(pct))}% since ${fromLabel}`,
      tone: pct > 0.5 ? 'positive' : pct < -0.5 ? 'negative' : 'neutral',
      featured: true,
    });
  } else {
    kpis.push({ id: 'revenue', label: `Revenue · ${latest.fyLabel}`, value: formatCompactRupees(latest.revenue), detail: 'First year on file', tone: 'neutral', featured: true });
  }

  /* 2 — Net profit */
  if (latest.netProfit === null) {
    kpis.push({ id: 'profit', label: `Net profit · ${latest.fyLabel}`, value: '—', detail: 'Net profit not reported', tone: 'neutral' });
  } else if (latest.netProfit < 0) {
    kpis.push({ id: 'profit', label: `Net loss · ${latest.fyLabel}`, value: formatCompactRupees(Math.abs(latest.netProfit)), detail: 'The year ended in a loss', tone: 'negative' });
  } else if (overall && overall.profitPct !== null) {
    const pct = overall.profitPct;
    kpis.push({
      id: 'profit',
      label: `Net profit · ${latest.fyLabel}`,
      value: formatCompactRupees(latest.netProfit),
      detail: `${trendArrow(pct)} ${Math.abs(roundPct(pct))}% since ${fromLabel}`,
      tone: pct > 0.5 ? 'positive' : pct < -0.5 ? 'negative' : 'neutral',
    });
  } else {
    kpis.push({ id: 'profit', label: `Net profit · ${latest.fyLabel}`, value: formatCompactRupees(latest.netProfit), detail: 'First year on file', tone: 'neutral' });
  }

  /* 3 — Net margin */
  const margin = latest.netMarginPct;
  if (margin === null) {
    kpis.push({ id: 'margin', label: `Net margin · ${latest.fyLabel}`, value: '—', detail: 'Not reported', tone: 'neutral' });
  } else if (overall && overall.marginChangePp !== null) {
    const change = overall.marginChangePp;
    kpis.push({
      id: 'margin',
      label: `Net margin · ${latest.fyLabel}`,
      value: formatUnsignedPct(margin, 1),
      detail: `${trendArrow(change)} ${Math.abs(change).toFixed(1)} pp since ${fromLabel}`,
      tone: change > 0.05 ? 'positive' : change < -0.05 ? 'negative' : 'neutral',
    });
  } else {
    kpis.push({ id: 'margin', label: `Net margin · ${latest.fyLabel}`, value: formatUnsignedPct(margin, 1), detail: 'First year on file', tone: 'neutral' });
  }

  /* 4 — CAGR */
  if (overall) {
    const revCagr = overall.revenueCagrPct;
    const profitCagr = overall.profitCagrPct;
    const label = `${overall.spanYears}-year revenue CAGR`;
    if (revCagr === null) {
      kpis.push({ id: 'cagr', label, value: '—', detail: profitCagr === null ? 'Needs two positive endpoints' : `Profit CAGR ${profitCagr.toFixed(1)}%`, tone: 'neutral' });
    } else if (profitCagr === null) {
      kpis.push({ id: 'cagr', label, value: `${revCagr.toFixed(1)}%`, detail: 'Profit CAGR not measurable', tone: 'neutral' });
    } else {
      const profitBehind = profitCagr < revCagr - 1;
      const profitAhead = profitCagr > revCagr + 1;
      kpis.push({
        id: 'cagr',
        label,
        value: `${revCagr.toFixed(1)}%`,
        detail: `Profit CAGR ${profitCagr.toFixed(1)}%${profitBehind ? ' · behind revenue' : profitAhead ? ' · ahead of revenue' : ''}`,
        tone: profitBehind ? 'negative' : profitAhead ? 'positive' : 'neutral',
      });
    }
  } else {
    kpis.push({ id: 'cagr', label: 'Revenue CAGR', value: '—', detail: 'Needs two years of figures', tone: 'neutral' });
  }

  return kpis;
}

function buildGap(overall: OverallChange | null): GapStory | null {
  if (!overall || overall.revenuePct === null || overall.profitPct === null) return null;
  const rev = overall.revenuePct;
  const profit = overall.profitPct;
  const rows: GapRow[] = [
    { label: 'Revenue', pct: rev, display: formatSignedPct(rev, 0), tone: 'revenue' },
    { label: 'Net profit', pct: profit, display: formatSignedPct(profit, 0), tone: 'profit' },
  ];
  const base = `Since ${overall.fromLabel}`;
  let title: string;
  let body: string;

  if (rev >= 0 && profit >= 0) {
    if (rev - profit >= 15) {
      title = 'Revenue grew faster than profit';
      body = `${base}, revenue is ${changeWord(rev)} while net profit is ${changeWord(profit)}. The gap is what margin pressure looks like.`;
    } else if (profit - rev >= 15) {
      title = 'Profit grew faster than revenue';
      body = `${base}, revenue is ${changeWord(rev)} and net profit is ${changeWord(profit)}. Growth is reaching the bottom line.`;
    } else {
      title = 'Revenue and profit moved together';
      body = `${base}, revenue is ${changeWord(rev)} and net profit is ${changeWord(profit)} — almost in step.`;
    }
  } else if (rev >= 0 && profit < 0) {
    title = 'Revenue grew, profit went backwards';
    body = `${base}, revenue is ${changeWord(rev)} but net profit is ${changeWord(profit)}. More sales did not become more profit.`;
  } else if (rev < 0 && profit >= 0) {
    title = 'Revenue fell, profit improved';
    body = `${base}, revenue is ${changeWord(rev)} while net profit is ${changeWord(profit)}. A smaller top line earned more.`;
  } else {
    title = 'Revenue and profit both fell';
    body = `${base}, revenue is ${changeWord(rev)} and net profit is ${changeWord(profit)}.`;
  }

  return {
    title,
    body,
    baseLabel: `${overall.fromLabel} → ${overall.toLabel} · ${overall.spanYears} ${overall.spanYears === 1 ? 'year' : 'years'}`,
    rows,
  };
}

function buildYearCopy(
  figures: AnnualFigures,
  previousConsecutive: AnnualFigures | null,
  earlierAocExists: boolean,
  onlyAocYear: boolean,
): { headline: string; narrative: string } {
  const rev = figures.revenue;
  const profit = figures.netProfit;
  const margin = figures.netMarginPct;

  if (previousConsecutive === null) {
    if (!earlierAocExists) {
      if (rev === null || profit === null) {
        return {
          headline: 'The starting point — with figures missing',
          narrative: 'Some of the main figures were not reported for this year, so there is no complete starting picture yet.',
        };
      }
      const marginText = margin === null ? '' : `, a net margin of ${formatUnsignedPct(margin, 1)}`;
      return {
        headline: `The starting point: ${formatCompactRupees(rev)} revenue, ${formatUnsignedPct(margin, 1)} net margin`,
        narrative: `Revenue was ${formatRupeesWord(rev)} and net profit ${formatRupeesWord(profit)}${marginText}. ${
          onlyAocYear
            ? 'It is the only year with audited financials in this pack, so no trend can be calculated yet.'
            : 'This is the first year with audited financials in this pack, so there is no earlier year to compare.'
        }`,
      };
    }
    if (rev === null || profit === null) {
      return {
        headline: 'A fresh year with figures missing',
        narrative: 'Revenue or net profit was not reported for this year. The last year on file is separated from this one by a gap, so no clean comparison is possible.',
      };
    }
    const marginText = margin === null ? '' : `, a net margin of ${formatUnsignedPct(margin, 1)}`;
    return {
      headline: `${profit >= 0 ? 'A profitable year' : 'A loss-making year'} — but no year-on-year comparison`,
      narrative: `Revenue was ${formatRupeesWord(rev)} and net profit ${formatRupeesWord(profit)}${marginText}. Because ${fyLabel(figures.fyStart - 1)} has no audited financials on file, we have not calculated a year-on-year change.`,
    };
  }

  const revPct = pctChange(previousConsecutive.revenue, rev);
  const profitPct = pctChange(previousConsecutive.netProfit, profit);

  if (rev === null || profit === null || revPct === null || profitPct === null) {
    const parts: string[] = [];
    if (rev !== null && previousConsecutive.revenue !== null && revPct !== null) {
      parts.push(
        Math.abs(revPct) < 0.05
          ? `Revenue held steady at ${formatRupeesWord(rev)}.`
          : `Revenue ${revPct > 0 ? 'rose' : 'fell'} ${oneDecimalPct(revPct)} to ${formatRupeesWord(rev)}.`,
      );
    } else {
      parts.push('Revenue was not reported for both years, so its change cannot be measured.');
    }
    if (profit !== null && previousConsecutive.netProfit !== null && profitPct !== null) {
      parts.push(
        Math.abs(profitPct) < 0.05
          ? `Net profit held steady at ${formatRupeesWord(profit)}.`
          : `Net profit ${profitPct > 0 ? 'grew' : 'fell'} ${oneDecimalPct(profitPct)} to ${formatRupeesWord(profit)}.`,
      );
    } else {
      parts.push('Net profit was not reported for both years, so its change cannot be measured.');
    }
    return { headline: 'A year with some figures missing', narrative: parts.join(' ') };
  }

  /* ---- Narrative ---- */
  const parts: string[] = [];
  parts.push(
    Math.abs(revPct) < 0.05
      ? `Revenue held steady at ${formatRupeesWord(rev)}.`
      : `Revenue ${revPct > 0 ? 'rose' : 'fell'} ${oneDecimalPct(revPct)} to ${formatRupeesWord(rev)}.`,
  );
  const prevProfit = previousConsecutive.netProfit as number;
  if (prevProfit >= 0 && profit < 0) {
    parts.push(`Net profit swung to a loss of ${formatRupeesWord(Math.abs(profit))}.`);
  } else if (prevProfit < 0 && profit >= 0) {
    parts.push(`Net profit turned positive at ${formatRupeesWord(profit)}.`);
  } else if (profit < 0) {
    const absStart = Math.abs(prevProfit);
    const absEnd = Math.abs(profit);
    if (absEnd < absStart) parts.push(`The net loss narrowed to ${formatRupeesWord(absEnd)}.`);
    else if (absEnd > absStart) parts.push(`The net loss widened to ${formatRupeesWord(absEnd)}.`);
    else parts.push(`The net loss held steady at ${formatRupeesWord(absEnd)}.`);
  } else {
    parts.push(
      Math.abs(profitPct) < 0.05
        ? `Net profit held steady at ${formatRupeesWord(profit)}.`
        : `Net profit ${profitPct > 0 ? 'grew' : 'fell'} ${oneDecimalPct(profitPct)} to ${formatRupeesWord(profit)}.`,
    );
  }
  if (previousConsecutive.netMarginPct !== null && margin !== null) {
    const delta = margin - previousConsecutive.netMarginPct;
    if (Math.abs(delta) < 0.05) {
      parts.push(`Net margin held steady at ${margin.toFixed(1)}%.`);
    } else {
      parts.push(
        `Net margin ${delta > 0 ? 'improved' : 'slipped'} from ${previousConsecutive.netMarginPct.toFixed(1)}% to ${margin.toFixed(1)}% (${formatSignedPp(delta)}).`,
      );
    }
  } else if (margin !== null) {
    parts.push(`Net margin was ${margin.toFixed(1)}%.`);
  }

  /* ---- Headline ---- */
  let headline: string;
  if (prevProfit >= 0 && profit < 0) {
    headline =
      revPct > 0.05
        ? `Revenue grew ${oneDecimalPct(revPct)}, but the year ended in a loss`
        : `The year ended in a loss of ${formatCompactRupees(Math.abs(profit))}`;
  } else if (prevProfit < 0 && profit >= 0) {
    headline =
      revPct > 0.05
        ? `Revenue grew ${oneDecimalPct(revPct)} and the company returned to profit`
        : revPct < -0.05
          ? `Revenue fell ${oneDecimalPct(revPct)}, but the company returned to profit`
          : 'The company returned to profit';
  } else if (profit < 0) {
    const improved = profit > prevProfit;
    const worsened = profit < prevProfit;
    const lossClause = improved ? 'the loss narrowed' : worsened ? 'the loss widened' : 'the loss held steady';
    if (revPct > 0.05) headline = `Revenue grew ${oneDecimalPct(revPct)}, but ${lossClause}`;
    else if (revPct < -0.05) headline = `Revenue fell ${oneDecimalPct(revPct)} and ${lossClause}`;
    else headline = `Revenue was flat and ${lossClause}`;
  } else {
    const revUp = revPct > 0.05;
    const revDown = revPct < -0.05;
    const profitUp = profitPct > 0.05;
    const profitDown = profitPct < -0.05;
    if (revUp && profitDown) {
      headline = `Revenue grew ${oneDecimalPct(revPct)}, but profit fell ${oneDecimalPct(profitPct)}`;
    } else if (revDown && profitDown) {
      headline = `A tougher year: revenue fell ${oneDecimalPct(revPct)} and profit fell ${oneDecimalPct(profitPct)}`;
    } else if (revDown && profitUp) {
      headline = `Revenue fell ${oneDecimalPct(revPct)}, but profit grew ${oneDecimalPct(profitPct)}`;
    } else if (revUp && profitUp) {
      if (profitPct > revPct + 5) {
        headline = `Profit grew faster than revenue: up ${oneDecimalPct(profitPct)} on ${oneDecimalPct(revPct)} higher sales`;
      } else if (revPct > profitPct + 15) {
        headline = `Revenue grew ${oneDecimalPct(revPct)}, but profit grew just ${oneDecimalPct(profitPct)}`;
      } else {
        headline = `Revenue grew ${oneDecimalPct(revPct)} and profit grew ${oneDecimalPct(profitPct)}`;
      }
    } else if (revUp && !profitUp && !profitDown) {
      headline = `Revenue grew ${oneDecimalPct(revPct)}, while profit was broadly flat`;
    } else if (revDown && !profitUp && !profitDown) {
      headline = `Revenue fell ${oneDecimalPct(revPct)}, while profit was broadly flat`;
    } else if (!revUp && !revDown && profitUp) {
      headline = `Revenue was broadly flat, but profit grew ${oneDecimalPct(profitPct)}`;
    } else if (!revUp && !revDown && profitDown) {
      headline = `Revenue was broadly flat, but profit fell ${oneDecimalPct(profitPct)}`;
    } else {
      headline = 'A steady year: revenue and profit were broadly flat';
    }
  }

  return { headline, narrative: parts.join(' ') };
}

export function buildStoryModel(input: StoryInput): StoryModel {
  const { eventsByFy, annualByFy, findings } = input;
  const aocYears = Array.from(annualByFy.keys()).sort((a, b) => a - b);
  const hasFinancials = aocYears.length > 0;
  const firstAoc = aocYears[0];
  const lastAoc = aocYears[aocYears.length - 1];

  let first: AnnualFigures | null = null;
  let latest: AnnualFigures | null = null;
  if (hasFinancials) {
    first = annualByFy.get(firstAoc) ?? null;
    latest = annualByFy.get(lastAoc) ?? null;
  }

  let overall: OverallChange | null = null;
  if (first && latest && latest.fyStart > first.fyStart) {
    const spanYears = latest.fyStart - first.fyStart;
    overall = {
      fromFyStart: first.fyStart,
      toFyStart: latest.fyStart,
      fromLabel: first.fyLabel,
      toLabel: latest.fyLabel,
      spanYears,
      revenuePct: pctChange(first.revenue, latest.revenue),
      profitPct: pctChange(first.netProfit, latest.netProfit),
      marginChangePp:
        first.netMarginPct !== null && latest.netMarginPct !== null
          ? latest.netMarginPct - first.netMarginPct
          : null,
      revenueCagrPct: cagrPct(first.revenue, latest.revenue, spanYears),
      profitCagrPct: cagrPct(first.netProfit, latest.netProfit, spanYears),
    };
  }

  /* ---- Year-by-year cards ---- */
  const fyKeys = new Set<number>([...eventsByFy.keys(), ...annualByFy.keys()]);
  const sortedFys = Array.from(fyKeys).sort((a, b) => a - b);
  const missingYears = new Set<number>();
  if (hasFinancials) {
    for (let y = firstAoc; y <= lastAoc; y += 1) {
      if (!annualByFy.has(y)) missingYears.add(y);
    }
  }

  const years: YearStory[] = sortedFys.map((fyStart) => {
    const figures = annualByFy.get(fyStart) ?? null;
    const aocIndex = aocYears.indexOf(fyStart);
    const events = [...(eventsByFy.get(fyStart) ?? [])].sort((a, b) => {
      const gapPriority = (event: YearEvent) => (event.kind === 'gap' ? 0 : 1);
      return gapPriority(a) - gapPriority(b) || a.date.localeCompare(b.date);
    });
    const findingCodes: FindingCode[] = findings.filter((finding) => finding.fyStart === fyStart).map((finding) => finding.code);

    if (figures) {
      const previousConsecutive = annualByFy.get(fyStart - 1) ?? null;
      const copy = buildYearCopy(figures, previousConsecutive, aocIndex > 0, aocYears.length === 1);
      return {
        fyStart,
        fyLabel: fyLabel(fyStart),
        shortLabel: shortFy(fyStart),
        hasFinancials: true,
        figures,
        headline: copy.headline,
        narrative: copy.narrative,
        events,
        findingCodes,
        isRestated: figures.restated,
        unitCorrected: figures.unitCorrected,
        netProfitCorrected: figures.netProfitCorrected,
        labelCorrected: figures.labelCorrected,
        isMissing: false,
      };
    }

    let narrative: string;
    if (!hasFinancials) {
      narrative = 'This pack has no AOC-4 with financial figures, so there is nothing to chart for this year. Other filings for the year are listed below.';
    } else if (missingYears.has(fyStart)) {
      narrative = `There is no AOC-4 for ${fyLabel(fyStart)} in this pack, so revenue and profit are left blank. We have not estimated them. Other filings for the year are still shown below.`;
    } else if (fyStart < firstAoc) {
      narrative = `The pack's audited financials begin in ${fyLabel(firstAoc)}. This earlier year is shown for its other filings only.`;
    } else {
      narrative = `The pack's audited financials end in ${fyLabel(lastAoc)}. This later year is shown for its other filings only.`;
    }

    return {
      fyStart,
      fyLabel: fyLabel(fyStart),
      shortLabel: shortFy(fyStart),
      hasFinancials: false,
      figures: null,
      headline: missingYears.has(fyStart) ? 'No audited financial statements on file' : 'No financial statements for this year',
      narrative,
      events,
      findingCodes,
      isRestated: false,
      unitCorrected: false,
      netProfitCorrected: false,
      labelCorrected: false,
      isMissing: true,
    };
  });

  /* ---- Chart series: consecutive FY columns, gaps preserved as null ---- */
  const revenueSeries: SeriesPoint[] = [];
  const profitSeries: SeriesPoint[] = [];
  if (hasFinancials) {
    for (let y = firstAoc; y <= lastAoc; y += 1) {
      const annual = annualByFy.get(y);
      const base = {
        fyStart: y,
        fyLabel: fyLabel(y),
        shortLabel: shortFy(y),
        restated: annual?.restated ?? false,
        corrected: annual ? annual.netProfitCorrected || annual.unitCorrected || annual.labelCorrected : false,
      };
      revenueSeries.push({
        ...base,
        corrected: annual ? annual.unitCorrected || annual.labelCorrected : false,
        value: annual?.revenue ?? null,
      });
      profitSeries.push({
        ...base,
        corrected: annual ? annual.unitCorrected || annual.labelCorrected || annual.netProfitCorrected : false,
        value: annual?.netProfit ?? null,
      });
    }
  }

  return {
    headline: buildHeadline(first, latest, overall),
    summary: buildSummary(first, latest, overall),
    kpis: first && latest ? buildKpis(first, latest, overall) : [],
    first,
    latest,
    overall,
    gap: buildGap(overall),
    years,
    revenueSeries,
    profitSeries,
    missingYears: Array.from(missingYears).sort((a, b) => a - b),
    hasFinancials,
  };
}

/** Exposed for tests and for other views that need a single-year margin. */
export function marginForYear(year: Pick<AnnualFigures, 'revenue' | 'netProfit'>): number | null {
  return netMarginPct(year.revenue, year.netProfit);
}
