import { useEffect, useRef, useState } from 'react';
import { analyzePack } from './domain/analyze';
import type { FilingPack, LoadedError, Report } from './domain/types';
import { loadPackFromText } from './domain/validation';
import { ErrorBoundary } from './ErrorBoundary';
import { Footer } from './components/Footer';
import { ReportView } from './components/ReportView';
import { EmptyState, ErrorState, LoadingState } from './components/States';
import { TopBar } from './components/TopBar';
import { UploadDialog } from './components/UploadDialog';
import {
  DEMO_FILE,
  MAX_FILE_BYTES,
  findSample,
  type SampleInfo,
} from './samples';
import { safeDownloadName, type SourceInfo } from './source';

type AppState =
  | { status: 'loading'; key: number; source?: SourceInfo }
  | {
      status: 'ready';
      key: number;
      source: SourceInfo;
      rawText: string;
      pack: FilingPack;
      report: Report | null;
    }
  | { status: 'error'; key: number; source: SourceInfo; error: LoadedError };

const BASE = import.meta.env.BASE_URL;

const DEMO_SOURCE: SourceInfo = {
  kind: 'demo',
  badge: DEMO_FILE.badge,
  stamp: DEMO_FILE.stamp,
  downloadName: DEMO_FILE.downloadName,
  label: 'Built-in demo company',
};

function sampleSource(sample: SampleInfo): SourceInfo {
  return {
    kind: 'sample',
    badge: sample.badge,
    stamp: sample.stamp,
    downloadName: sample.downloadName,
    label: `${sample.label} test pack`,
  };
}

function uploadSource(fileName: string): SourceInfo {
  return {
    kind: 'upload',
    badge: 'Imported file',
    stamp: 'Loaded from your file · nothing left this browser',
    downloadName: safeDownloadName(fileName),
    label: `Imported file ${fileName}`,
  };
}

function buildStateFromText(text: string, source: SourceInfo, key: number): AppState {
  const loaded = loadPackFromText(text);
  if (!loaded.ok) {
    return { status: 'error', key, source, error: loaded.error };
  }
  const pack = loaded.pack;
  if (pack.filings.length === 0) {
    return { status: 'ready', key, source, rawText: text, pack, report: null };
  }
  try {
    const report = analyzePack(pack);
    return { status: 'ready', key, source, rawText: text, pack, report };
  } catch (caught) {
    return {
      status: 'error',
      key,
      source,
      error: {
        title: "We couldn't build the story from this pack",
        message:
          'The file is valid JSON, but something in its contents stopped the analysis. Try another file or restore the demo company.',
        details: caught instanceof Error ? caught.stack ?? caught.message : String(caught),
      },
    };
  }
}

function syncUrl(sampleId: string | null): void {
  const url = new URL(window.location.href);
  if (sampleId) url.searchParams.set('pack', sampleId);
  else url.searchParams.delete('pack');
  window.history.replaceState({}, '', url);
}

export default function App() {
  const [state, setState] = useState<AppState>({ status: 'loading', key: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const keyRef = useRef(0);
  const requestRef = useRef(0);

  const nextKey = () => {
    keyRef.current += 1;
    return keyRef.current;
  };

  const beginLoad = (source?: SourceInfo): number => {
    requestRef.current += 1;
    const requestId = requestRef.current;
    setState({ status: 'loading', key: nextKey(), source });
    return requestId;
  };

  const loadDemo = async (sync = true): Promise<void> => {
    if (sync) {
      syncUrl(null);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    const requestId = beginLoad(DEMO_SOURCE);
    try {
      const response = await fetch(`${BASE}${DEMO_FILE.path}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      if (requestRef.current !== requestId) return;
      setState(buildStateFromText(text, DEMO_SOURCE, nextKey()));
    } catch (caught) {
      if (requestRef.current !== requestId) return;
      setState({
        status: 'error',
        key: nextKey(),
        source: DEMO_SOURCE,
        error: {
          title: "We couldn't load the demo pack",
          message:
            'The built-in filing file did not load. Check your connection and try again, or open a test pack from Load JSON.',
          details: caught instanceof Error ? caught.message : String(caught),
        },
      });
    }
  };

  const loadSampleById = async (sample: SampleInfo, sync = true): Promise<void> => {
    if (sync) {
      syncUrl(sample.id);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    setModalOpen(false);
    const source = sampleSource(sample);
    const requestId = beginLoad(source);
    try {
      const response = await fetch(`${BASE}${sample.path}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      if (requestRef.current !== requestId) return;
      setState(buildStateFromText(text, source, nextKey()));
    } catch (caught) {
      if (requestRef.current !== requestId) return;
      setState({
        status: 'error',
        key: nextKey(),
        source,
        error: {
          title: "We couldn't load that test pack",
          message: 'The sample file did not load. Check your connection and try again.',
          details: caught instanceof Error ? caught.message : String(caught),
        },
      });
    }
  };

  const handleFile = async (file: File): Promise<void> => {
    setModalOpen(false);
    syncUrl(null);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const source = uploadSource(file.name);
    const requestId = beginLoad(source);

    if (file.size > MAX_FILE_BYTES) {
      const megabytes = (file.size / (1024 * 1024)).toFixed(1);
      setState({
        status: 'error',
        key: nextKey(),
        source,
        error: {
          title: 'That file is too large',
          message: `“${file.name}” is ${megabytes} MB. This page works best with packs under 5 MB; larger files can freeze a phone browser.`,
        },
      });
      return;
    }

    try {
      const text = await file.text();
      if (requestRef.current !== requestId) return;
      setState(buildStateFromText(text, source, nextKey()));
    } catch (caught) {
      if (requestRef.current !== requestId) return;
      setState({
        status: 'error',
        key: nextKey(),
        source,
        error: {
          title: "We couldn't open that file",
          message: 'Your browser could not read the file. Check that it is still available and try again.',
          details: caught instanceof Error ? caught.message : String(caught),
        },
      });
    }
  };

  const handleDownload = (): void => {
    if (state.status !== 'ready') return;
    const blob = new Blob([state.rawText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = state.source.downloadName;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sample = findSample(params.get('pack'));
    if (sample) {
      void loadSampleById(sample, false);
    } else {
      if (params.has('pack')) syncUrl(null);
      void loadDemo(false);
    }
    // Runs once on mount to restore the pack named in the URL, or the demo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canDownload = state.status === 'ready';
  const openDialog = () => setModalOpen(true);

  return (
    <div id="top" className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <ErrorBoundary>
        <TopBar
          source={state.source}
          canDownload={canDownload}
          onLoadClick={openDialog}
          onDownload={handleDownload}
        />

        {state.status === 'loading' ? <LoadingState /> : null}

        {state.status === 'error' ? (
          <ErrorState
            error={state.error}
            source={state.source}
            onLoadClick={openDialog}
            onRestoreDemo={() => void loadDemo()}
          />
        ) : null}

        {state.status === 'ready' && state.report === null ? (
          <EmptyState
            pack={state.pack}
            source={state.source}
            onLoadClick={openDialog}
            onRestoreDemo={() => void loadDemo()}
            onDownload={handleDownload}
          />
        ) : null}

        {state.status === 'ready' && state.report !== null ? (
          <main id="main">
            <ReportView
              key={state.key}
              report={state.report}
              source={state.source}
              onDownload={handleDownload}
              onLoadClick={openDialog}
            />
          </main>
        ) : null}

        {state.status !== 'loading' ? <Footer onLoadClick={openDialog} /> : null}

        <UploadDialog
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onFile={(file) => void handleFile(file)}
          onSample={(sample) => void loadSampleById(sample)}
        />
      </ErrorBoundary>
    </div>
  );
}
