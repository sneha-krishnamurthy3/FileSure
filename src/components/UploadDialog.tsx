import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { SAMPLES, type SampleInfo } from '../samples';
import { CloseIcon, FileIcon, LockIcon, UploadIcon } from './Icons';

interface UploadDialogProps {
  open: boolean;
  onClose: () => void;
  onFile: (file: File) => void;
  onSample: (sample: SampleInfo) => void;
}

export function UploadDialog({ open, onClose, onFile, onSample }: UploadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setDragOver(false);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    setDragOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget || !event.currentTarget.contains(nextTarget)) setDragOver(false);
  };

  const handleBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="upload-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdrop}
      onClose={() => {
        if (open) onClose();
      }}
    >
      <div
        className={`modal-card${dragOver ? ' is-dragover' : ''}`}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <header className="modal-head">
          <div>
            <p className="modal-kicker">Bring your own filings</p>
            <h2 id="upload-title">Load a filing pack</h2>
            <p className="modal-sub">
              Choose a JSON file with a company and its filings. We build the story in this browser tab.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="dropzone-wrap">
          <button
            type="button"
            className={`dropzone${dragOver ? ' is-dragover' : ''}`}
            onClick={() => inputRef.current?.click()}
            autoFocus
          >
            <span className="dropzone-icon" aria-hidden="true">
              <UploadIcon size={24} />
            </span>
            <strong>{dragOver ? 'Drop the file to load it' : 'Drop a JSON filing pack here'}</strong>
            <span className="dropzone-or">or choose a file from your device</span>
          </button>
          <input
            ref={inputRef}
            className="sr-only"
            type="file"
            accept=".json,application/json,text/plain"
            aria-label="Choose a JSON filing pack"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) onFile(file);
            }}
          />
        </div>

        <ul className="modal-notes">
          <li>
            <LockIcon size={14} />
            Read in this tab only — never uploaded.
          </li>
          <li>
            <FileIcon size={14} />
            Up to 5 MB. Each filing needs <code>id</code>, <code>srn</code>, <code>form</code> and{' '}
            <code>filedAt</code>.
          </li>
        </ul>

        <section className="modal-samples" aria-labelledby="sample-heading">
          <div className="modal-samples-head">
            <h3 id="sample-heading" className="aside-kicker">
              No file handy? Try a test pack
            </h3>
            <span>Loads instantly</span>
          </div>
          <div className="sample-grid">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className={`sample-chip sample-${sample.id}`}
                onClick={() => onSample(sample)}
              >
                <span className="sample-chip-top">
                  <strong>{sample.label}</strong>
                  <span>{sample.meta}</span>
                </span>
                <span className="sample-chip-blurb">{sample.blurb}</span>
              </button>
            ))}
          </div>
        </section>

        <p className="modal-foot">
          Built-in data stays untouched. Your original file is never edited, and the download button always
          returns it exactly as you loaded it.
        </p>
      </div>
    </dialog>
  );
}
