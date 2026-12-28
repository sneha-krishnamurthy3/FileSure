import { BrandMark, DownloadIcon, UploadIcon } from './Icons';
import type { SourceInfo } from '../source';

interface TopBarProps {
  source?: SourceInfo;
  canDownload: boolean;
  onLoadClick: () => void;
  onDownload: () => void;
}

export function TopBar({ source, canDownload, onLoadClick, onDownload }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#top" aria-label="FileSure Company Stories — back to the top">
          <span className="brand-mark">
            <BrandMark size={34} />
          </span>
          <span className="brand-word">FileSure</span>
          <span className="brand-slash" aria-hidden="true">
            /
          </span>
          <span className="brand-sub">Company Stories</span>
        </a>

        <div className="topbar-actions">
          {source ? (
            <span className={`source-pill source-${source.kind}`} title={source.label}>
              <span className="source-dot" aria-hidden="true" />
              <span className="source-pill-text">{source.badge}</span>
            </span>
          ) : null}
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLoadClick}>
            <UploadIcon size={16} />
            <span>Load JSON</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onDownload}
            disabled={!canDownload}
            title={canDownload ? 'Download the raw filings JSON for this pack' : 'No pack to download yet'}
          >
            <DownloadIcon size={16} />
            <span>
              Download<span className="hide-xs"> JSON</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
