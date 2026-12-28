import type { Report } from '../domain/types';
import { formatCompactRupees, formatUnsignedPct } from '../domain/format';
import { ColumnChart } from './ColumnChart';
import { AlertIcon } from './Icons';

interface MoneySectionProps {
  report: Report;
  selectedFy: number | null;
  onSelectYear: (fyStart: number) => void;
}

export function MoneySection({ report, selectedFy, onSelectYear }: MoneySectionProps) {
  const { story } = report;
  const annualByFy = new Map(report.financialYears.map((year) => [year.fyStart, year]));
  const gap = story.gap;
  const maxGap = gap ? Math.max(...gap.rows.map((row) => Math.abs(row.pct)), 1) : 1;

  return (
    <section id="money" className="section money-section" aria-labelledby="money-heading">
      <div className="container">
        <header className="section-head section-head-split">
          <div>
            <p className="section-kicker">
              <span>02</span> The numbers
            </p>
            <h2 id="money-heading">How the money moved.</h2>
          </div>
          <p className="section-deck">
            Revenue and net profit, year by year, after our corrections and restatements. Missing years stay
            blank; every bar matches the figures in the table below.
          </p>
        </header>

        {story.hasFinancials ? (
          <>
            <div className="money-grid">
              <ColumnChart
                points={story.revenueSeries}
                kind="revenue"
                title="Revenue from operations"
                subtitle="What the company earned from its main business, before other income."
                selectedFy={selectedFy}
                onSelect={onSelectYear}
              />
              <ColumnChart
                points={story.profitSeries}
                kind="profit"
                title="Net profit"
                subtitle="What was left after expenses and tax. A loss would show below the line."
                selectedFy={selectedFy}
                onSelect={onSelectYear}
              />
            </div>

            {gap ? (
              <div className="gap-card" aria-labelledby="gap-title">
                <div className="gap-copy">
                  <p className="gap-kicker">The growth gap</p>
                  <h3 id="gap-title">{gap.title}</h3>
                  <p>{gap.body}</p>
                  <span className="gap-base">{gap.baseLabel}</span>
                </div>
                <div className="gap-bars" role="img" aria-label={gap.rows.map((row) => `${row.label} ${row.display}`).join(', ')}>
                  {gap.rows.map((row) => {
                    const width = (Math.abs(row.pct) / maxGap) * 50;
                    const left = row.pct >= 0 ? 50 : 50 - width;
                    return (
                      <div className="gap-row" key={row.label}>
                        <div className="gap-row-head">
                          <span>{row.label}</span>
                          <strong>{row.display}</strong>
                        </div>
                        <div className="gap-track" aria-hidden="true">
                          <span className="gap-zero" />
                          <span
                            className={`gap-fill gap-fill-${row.tone}${row.pct < 0 ? ' is-negative' : ''}`}
                            style={{ left: `${left}%`, width: `${Math.max(width, 1.2)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <details className="data-table">
              <summary>
                <span>See the exact figures as a table</span>
                <span className="data-table-hint">Accessible alternative to the charts</span>
              </summary>
              <div className="table-scroll">
                <table>
                  <caption>Revenue, net profit and net margin by financial year</caption>
                  <thead>
                    <tr>
                      <th scope="col">Financial year</th>
                      <th scope="col">Revenue</th>
                      <th scope="col">Net profit</th>
                      <th scope="col">Net margin</th>
                      <th scope="col">What to know</th>
                    </tr>
                  </thead>
                  <tbody>
                    {story.revenueSeries.map((revenuePoint) => {
                      const annual = annualByFy.get(revenuePoint.fyStart);
                      const profitPoint = story.profitSeries.find((point) => point.fyStart === revenuePoint.fyStart);
                      const notes: string[] = [];
                      if (!annual) notes.push('No AOC-4 on file — left blank');
                      if (annual?.restated) notes.push('Restated in a later filing');
                      if (annual?.unitCorrected) notes.push('Unit label corrected');
                      if (annual?.labelCorrected) notes.push('Period label corrected');
                      if (annual?.netProfitCorrected) notes.push('Net profit recomputed');
                      return (
                        <tr key={revenuePoint.fyStart} className={!annual ? 'is-missing-row' : ''}>
                          <th scope="row">{revenuePoint.fyLabel}</th>
                          <td>{annual ? formatCompactRupees(annual.revenue) : '—'}</td>
                          <td className={annual?.netProfit !== null && annual?.netProfit !== undefined && annual.netProfit < 0 ? 'is-loss' : ''}>
                            {annual ? formatCompactRupees(profitPoint?.value ?? null) : '—'}
                          </td>
                          <td>{annual ? formatUnsignedPct(annual.netMarginPct, 1) : '—'}</td>
                          <td>{notes.length > 0 ? notes.join(' · ') : 'As filed'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {story.missingYears.length > 0 ? (
                <p className="table-footnote">
                  <AlertIcon size={14} />
                  {story.missingYears.length === 1 ? 'One year has' : `${story.missingYears.length} years have`} no
                  audited financial statements on file. Nothing was estimated or filled in.
                </p>
              ) : null}
            </details>
          </>
        ) : (
          <div className="money-empty">
            <span className="money-empty-icon" aria-hidden="true">
              <AlertIcon size={22} />
            </span>
            <div>
              <h3>No revenue or profit figures to chart</h3>
              <p>
                This pack has no AOC-4 with financial statements. The year-by-year timeline still shows the other
                filings, and the findings section explains what is missing.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
