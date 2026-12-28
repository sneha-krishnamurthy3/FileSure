import { useState } from 'react';
import type { SeriesPoint } from '../domain/types';
import { CRORE, LAKH, formatCompactRupees, formatRupeesWord, niceCeil } from '../domain/format';
import { buildAxisTicks } from '../domain/axis';
import { useMeasure } from '../useMeasure';

interface ColumnChartProps {
  points: SeriesPoint[];
  kind: 'revenue' | 'profit';
  title: string;
  subtitle: string;
  selectedFy: number | null;
  onSelect: (fyStart: number) => void;
}

const COLORS = {
  revenue: '#2f6f58',
  revenueActive: '#1c4d3b',
  revenueSelected: '#123a2c',
  profit: '#d18a45',
  profitActive: '#b36c2c',
  profitSelected: '#8f4f1e',
  loss: '#b5523f',
  lossSelected: '#873627',
  missing: '#93a299',
  grid: '#dfe5df',
  zero: '#b4c0b8',
  ink: '#14261f',
  muted: '#58665f',
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function pickLabelIndices(count: number, width: number): Set<number> {
  if (count <= 10) return new Set(Array.from({ length: count }, (_, index) => index));
  const maxLabels = width < 480 ? 5 : 8;
  const step = Math.max(1, Math.ceil(count / maxLabels));
  const indices: number[] = [];
  for (let index = 0; index < count; index += step) indices.push(index);
  const last = count - 1;
  if (!indices.includes(last)) {
    const previous = indices[indices.length - 1];
    const minGap = Math.max(2, Math.ceil(step / 2));
    if (indices.length > 1 && last - previous < minGap) indices[indices.length - 1] = last;
    else indices.push(last);
  }
  return new Set(indices);
}

function scaledNumber(value: number, divisor: number, maxFractionDigits: number): string {
  const scaled = value / divisor;
  const sign = scaled < 0 ? '−' : '';
  return `${sign}${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: 0,
  }).format(Math.abs(scaled))}`;
}

function barPath(x: number, yTop: number, width: number, height: number, positive: boolean): string {
  const radius = Math.min(5, width / 2, height);
  const bottom = yTop + height;
  if (positive) {
    return [
      `M${round2(x)},${round2(bottom)}`,
      `L${round2(x)},${round2(yTop + radius)}`,
      `Q${round2(x)},${round2(yTop)} ${round2(x + radius)},${round2(yTop)}`,
      `L${round2(x + width - radius)},${round2(yTop)}`,
      `Q${round2(x + width)},${round2(yTop)} ${round2(x + width)},${round2(yTop + radius)}`,
      `L${round2(x + width)},${round2(bottom)}`,
      'Z',
    ].join(' ');
  }
  return [
    `M${round2(x)},${round2(yTop)}`,
    `L${round2(x + width)},${round2(yTop)}`,
    `L${round2(x + width)},${round2(bottom - radius)}`,
    `Q${round2(x + width)},${round2(bottom)} ${round2(x + width - radius)},${round2(bottom)}`,
    `L${round2(x + radius)},${round2(bottom)}`,
    `Q${round2(x)},${round2(bottom)} ${round2(x)},${round2(bottom - radius)}`,
    'Z',
  ].join(' ');
}

export function ColumnChart({ points, kind, title, subtitle, selectedFy, onSelect }: ColumnChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>();
  const [previewFy, setPreviewFy] = useState<number | null>(null);

  if (points.length === 0) return null;

  const values = points.map((point) => point.value).filter((value): value is number => value !== null);
  const maxAbs = Math.max(...values.map((value) => Math.abs(value)), 1);
  const useCrore = maxAbs >= CRORE;
  const useLakh = !useCrore && maxAbs >= LAKH;
  const divisor = useCrore ? CRORE : useLakh ? LAKH : 1;
  const unitLabel = useCrore ? '₹ crore' : useLakh ? '₹ lakh' : '₹';

  const latestWithValue =
    [...points].reverse().find((point) => point.value !== null) ?? points[points.length - 1];
  const previewPoint = previewFy !== null ? points.find((point) => point.fyStart === previewFy) : undefined;
  const selectedPoint = selectedFy !== null ? points.find((point) => point.fyStart === selectedFy) : undefined;
  const readoutPoint = previewPoint ?? selectedPoint ?? latestWithValue;
  const readoutValue =
    readoutPoint.value === null ? 'Not on file' : formatCompactRupees(readoutPoint.value);
  const readoutTag = readoutPoint.value === null ? 'No AOC-4' : readoutPoint.restated ? 'Restated' : readoutPoint.corrected ? 'Adjusted' : null;

  let realMax = 0;
  let realMin = 0;
  for (const value of values) {
    if (value > realMax) realMax = value;
    if (value < realMin) realMin = value;
  }
  const domainMax = realMax > 0 ? niceCeil(realMax * 1.08) : 0;
  const domainMin = realMin < 0 ? -niceCeil(Math.abs(realMin) * 1.08) : 0;
  const span = domainMax - domainMin || 1;

  const widthOk = width > 0;
  const height = width < 430 ? 236 : 252;
  const margin = {
    top: 30,
    right: 10,
    bottom: 30,
    left: width < 430 ? 38 : 46,
  };
  const plotLeft = margin.left;
  const plotRight = Math.max(plotLeft + 10, width - margin.right);
  const plotWidth = plotRight - plotLeft;
  const plotTop = margin.top;
  const plotBottom = height - margin.bottom;
  const innerHeight = plotBottom - plotTop;

  const yScale = (value: number) => plotTop + ((domainMax - value) / span) * innerHeight;
  const zeroY = yScale(0);
  const ticks = buildAxisTicks(domainMin, domainMax, divisor);

  const band = plotWidth / points.length;
  const barWidth = Math.max(3, Math.min(46, band * 0.56));
  const labelIndices = pickLabelIndices(points.length, width);
  const showValueLabels = points.length <= 12 && band >= 30;
  const showXLabels = points.length <= 10 || band >= 14;

  const notes: string[] = [];
  const missing = points.filter((point) => point.value === null).map((point) => point.fyLabel);
  if (missing.length > 0) {
    notes.push(`${missing.join(', ')}: no AOC-4 on file — left blank, not estimated.`);
  }
  const restated = points.filter((point) => point.value !== null && point.restated).map((point) => point.fyLabel);
  if (restated.length > 0) notes.push(`${restated.join(', ')}: restated figure used.`);
  const corrected = points.filter((point) => point.value !== null && point.corrected).map((point) => point.fyLabel);
  if (corrected.length > 0) notes.push(`${corrected.join(', ')}: corrected from the filed figure.`);

  const summaryValues = points
    .filter((point) => point.value !== null)
    .slice(-4)
    .map((point) => `${point.fyLabel} ${formatRupeesWord(point.value)}`)
    .join(', ');
  const ariaSummary = `${title} by financial year, in ${unitLabel}. ${summaryValues || 'No figures on file.'}${
    missing.length > 0 ? ` Missing: ${missing.join(', ')}.` : ''
  }`;

  return (
    <article className={`chart-card chart-card-${kind}`}>
      <header className="chart-head">
        <div className="chart-heading">
          <p className="chart-kicker">{kind === 'revenue' ? 'The top line' : 'The bottom line'}</p>
          <h3>{title}</h3>
          <p className="chart-sub">
            {subtitle} <span className="unit-pill">{unitLabel}</span>
          </p>
        </div>
        <div className="chart-readout">
          <span className="readout-fy">{readoutPoint.fyLabel}</span>
          <strong className={readoutPoint.value === null ? 'is-missing' : ''}>{readoutValue}</strong>
          {readoutTag ? <span className="readout-tag">{readoutTag}</span> : null}
        </div>
      </header>

      <div className="chart-canvas" ref={ref}>
        {widthOk ? (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label={ariaSummary}
            className="chart-svg"
          >
            <g aria-hidden="true">
              {ticks.map((tick, index) => {
                const y = yScale(tick.value);
                const isZero = Math.abs(tick.value) < 1e-6;
                return (
                  <g key={`tick-${index}`}>
                    <line
                      x1={plotLeft}
                      x2={plotRight}
                      y1={round2(y)}
                      y2={round2(y)}
                      stroke={isZero ? COLORS.zero : COLORS.grid}
                      strokeWidth={isZero ? 1.2 : 1}
                    />
                    <text x={plotLeft - 8} y={round2(y + 4)} textAnchor="end" className="chart-axis-label">
                      {tick.label}
                    </text>
                  </g>
                );
              })}
            </g>

            {points.map((point, index) => {
              const centre = plotLeft + band * (index + 0.5);
              const selected = selectedFy === point.fyStart;
              const previewed = previewFy === point.fyStart;
              const isMissing = point.value === null;
              const positive = (point.value ?? 0) >= 0;
              const yValue = isMissing ? zeroY : yScale(point.value as number);
              const barTop = positive ? yValue : zeroY;
              const barHeight = isMissing ? 0 : Math.abs(zeroY - yValue);
              const barX = centre - barWidth / 2;

              let fill = COLORS.missing;
              if (kind === 'revenue') {
                fill = selected ? COLORS.revenueSelected : previewed ? COLORS.revenueActive : COLORS.revenue;
              } else if (positive) {
                fill = selected ? COLORS.profitSelected : previewed ? COLORS.profitActive : COLORS.profit;
              } else {
                fill = selected ? COLORS.lossSelected : COLORS.loss;
              }

              const visibleFyLabel = showXLabels && labelIndices.has(index) ? point.shortLabel : null;
              const ariaLabel = isMissing
                ? `${visibleFyLabel ? `${visibleFyLabel} · ` : ''}${point.fyLabel}: no audited financials on file. Select to jump to this year.`
                : `${visibleFyLabel ? `${visibleFyLabel} · ` : ''}${point.fyLabel}: ${title} ${formatRupeesWord(point.value)} (${
                    formatCompactRupees(point.value)
                  })${point.restated ? ', restated' : point.corrected ? ', adjusted from the filing' : ''}. Select to jump to this year.`;

              return (
                <g
                  key={point.fyStart}
                  className={`chart-col${selected ? ' is-selected' : ''}${previewed ? ' is-previewed' : ''}${
                    isMissing ? ' is-missing' : ''
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaLabel}
                  aria-pressed={selected}
                  onMouseEnter={() => setPreviewFy(point.fyStart)}
                  onMouseLeave={() => setPreviewFy((current) => (current === point.fyStart ? null : current))}
                  onFocus={() => setPreviewFy(point.fyStart)}
                  onBlur={() => setPreviewFy((current) => (current === point.fyStart ? null : current))}
                  onClick={() => onSelect(point.fyStart)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(point.fyStart);
                    }
                  }}
                >
                  <rect
                    x={round2(centre - band / 2)}
                    y={plotTop}
                    width={round2(band)}
                    height={innerHeight + margin.bottom}
                    fill="transparent"
                    className="chart-hit"
                  />
                  {isMissing ? (
                    <rect
                      x={round2(barX)}
                      y={round2(zeroY - 13)}
                      width={round2(barWidth)}
                      height={13}
                      rx={2.5}
                      fill="none"
                      stroke={COLORS.missing}
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                      className="chart-missing-bar"
                    />
                  ) : (
                    <path
                      d={barPath(barX, barTop, barWidth, barHeight, positive)}
                      fill={fill}
                      className="chart-bar"
                    />
                  )}

                  {showValueLabels && !isMissing ? (
                    <text
                      x={round2(centre)}
                      y={round2(positive ? yValue - 7 : yValue + 15)}
                      textAnchor="middle"
                      className={`chart-value${selected ? ' is-selected' : ''}`}
                      aria-hidden="true"
                    >
                      {scaledNumber(point.value as number, divisor, 2)}
                    </text>
                  ) : null}

                  {showXLabels && labelIndices.has(index) ? (
                    <text
                      x={round2(centre)}
                      y={height - 9}
                      textAnchor="middle"
                      className={`chart-x-label${selected ? ' is-selected' : ''}`}
                      aria-hidden="true"
                    >
                      {point.shortLabel}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="chart-placeholder" aria-hidden="true" />
        )}
      </div>

      {notes.length > 0 ? (
        <ul className="chart-notes">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      <p className="chart-hint">Hover, tap or tab to a bar for its exact figure. Click to jump to that year.</p>
    </article>
  );
}
