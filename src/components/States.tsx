import type { FilingPack, LoadedError } from '../domain/types';
import type { SourceInfo } from '../source';
import { formatDate } from '../domain/format';
import { AlertIcon, CheckIcon, FileIcon, FolderOpenIcon, ShieldCheckIcon } from './Icons';

export function LoadingState() {
  return (
    <main id="main" className="state-loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the filing pack and building the story…</span>
      <div className="container" aria-hidden="true">
        <div className="skeleton skeleton-eyebrow" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-title skeleton-title-short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line skeleton-line-short" />
        <div className="skeleton-grid">
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
        </div>
        <div className="skeleton skeleton-block" />
      </div>
    </main>
  );
}

interface EmptyStateProps {
  pack: FilingPack;
  source: SourceInfo;
  onLoadClick: () => void;
  onRestoreDemo: () => void;
  onDownload: () => void;
}

export function EmptyState({ pack, source, onLoadClick, onRestoreDemo, onDownload }: EmptyStateProps) {
  const { company } = pack;
  return (
    <main id="main" className="state-page">
      <div className="container state-grid">
        <div className="state-main">
          <div className="eyebrow-row">
            <span className="eyebrow">Empty pack</span>
            <span className="eyebrow-dot" aria-hidden="true" />
            <span className="source-tag">{source.badge}</span>
          </div>
          <h1 className="state-title">No filings in this pack — yet.</h1>
          <p className="state-lead">
            We found the company record for <strong>{company.name}</strong>
            {company.cin ? <> (CIN {company.cin})</> : null}, but its <code>filings</code> list is empty. There is
            no year-by-year story to tell until at least one filing is added.
          </p>
          <p className="state-body">
            Nothing has been guessed or filled in. Add audited financial statements (AOC-4) and the other filings
            to the JSON file, then load it again.
          </p>
          <div className="state-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onLoadClick}>
              <FolderOpenIcon size={18} />
              <span>Load another JSON file</span>
            </button>
            <button type="button" className="btn btn-ghost btn-lg" onClick={onRestoreDemo}>
              Restore the demo company
            </button>
          </div>
          <button type="button" className="text-link state-download" onClick={onDownload}>
            Download this empty pack (JSON)
          </button>
        </div>

        <aside className="state-aside" aria-label="What this pack contains and what a usable pack needs">
          <div className="aside-card">
            <p className="aside-kicker">What this pack has</p>
            <dl className="aside-list">
              <div>
                <dt>Company</dt>
                <dd>{company.name}</dd>
              </div>
              {company.cin ? (
                <div>
                  <dt>CIN</dt>
                  <dd className="mono">{company.cin}</dd>
                </div>
              ) : null}
              {company.incorporatedOn ? (
                <div>
                  <dt>Incorporated</dt>
                  <dd>{formatDate(company.incorporatedOn)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Filings</dt>
                <dd>0</dd>
              </div>
            </dl>
          </div>
          <div className="aside-card aside-card-soft">
            <p className="aside-kicker">A usable pack needs</p>
            <ul className="aside-checklist">
              <li>
                <CheckIcon size={14} />A <code>filings</code> array with at least one record
              </li>
              <li>
                <CheckIcon size={14} />
                One AOC-4 with <code>periodEnd</code> and a <code>financials</code> object
              </li>
              <li>
                <CheckIcon size={14} />
                <code>unit</code> set to <code>INR</code>, <code>INR_THOUSAND</code> or <code>INR_LAKH</code>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}

interface ErrorStateProps {
  error: LoadedError;
  source: SourceInfo;
  onLoadClick: () => void;
  onRestoreDemo: () => void;
}

export function ErrorState({ error, source, onLoadClick, onRestoreDemo }: ErrorStateProps) {
  const problems = error.problems ?? [];
  return (
    <main id="main" className="state-page">
      <div className="container state-grid">
        <div className="state-main">
          <div className="eyebrow-row">
            <span className="eyebrow eyebrow-warn">Input needs attention</span>
            <span className="eyebrow-dot" aria-hidden="true" />
            <span className="source-tag">{source.badge}</span>
          </div>
          <div className="state-icon" aria-hidden="true">
            <AlertIcon size={26} />
          </div>
          <h1 className="state-title">{error.title}</h1>
          <p className="state-lead">{error.message}</p>

          {problems.length > 0 ? (
            <div className="problem-box">
              <p className="problem-head">
                <FileIcon size={16} />
                {problems.length} field{problems.length === 1 ? '' : 's'} to fix
              </p>
              <ul className="problem-list">
                {problems.map((problem, index) => (
                  <li key={`${problem.path}-${index}`}>
                    <code>{problem.path}</code>
                    <span>{problem.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {error.details ? (
            <details className="error-details">
              <summary>Technical details</summary>
              <pre>{error.details}</pre>
            </details>
          ) : null}

          <div className="state-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onLoadClick}>
              <FolderOpenIcon size={18} />
              <span>Choose another file</span>
            </button>
            <button type="button" className="btn btn-ghost btn-lg" onClick={onRestoreDemo}>
              Restore the demo company
            </button>
          </div>
        </div>

        <aside className="state-aside" aria-label="Help with fixing the file">
          <div className="aside-card aside-card-soft">
            <p className="aside-kicker">What a valid pack has</p>
            <ul className="aside-checklist">
              <li>
                <CheckIcon size={14} />
                A <code>company</code> object with a <code>name</code>
              </li>
              <li>
                <CheckIcon size={14} />
                A <code>filings</code> array
              </li>
              <li>
                <CheckIcon size={14} />
                Each filing has <code>id</code>, <code>srn</code>, <code>form</code> and <code>filedAt</code>{' '}
                (YYYY-MM-DD)
              </li>
              <li>
                <CheckIcon size={14} />
                An AOC-4 also has <code>periodEnd</code> and a <code>financials</code> object
              </li>
            </ul>
          </div>
          <div className="aside-card">
            <p className="aside-kicker">Shortcuts</p>
            <p className="aside-note">
              Open <strong>Load JSON</strong> to pick a file, or try the clean, empty, broken and long sample packs
              from the same dialog. Files are read in this browser only.
            </p>
            <p className="aside-privacy">
              <ShieldCheckIcon size={15} /> Nothing is uploaded anywhere.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
