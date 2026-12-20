import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  FolderKanban,
  Trash2,
  ArrowRight,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0.8 MB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function estimatePages(bytes) {
  if (!bytes || bytes <= 0) return 10;
  return Math.max(4, Math.min(120, Math.round(bytes / 95000)));
}

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
        checked
          ? 'border-[var(--success)]/40 bg-[var(--success)]'
          : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  );
}

export default function SourcesVault() {
  const {
    profile,
    subjects,
    personalFiles,
    togglePecPack,
    addPersonalFile,
    togglePersonalFile,
    removePersonalFile,
    openStudyTopic,
  } = useApp();

  const [uploadSubject, setUploadSubject] = useState(subjects[0]?.code || 'PH-101');
  const [dragging, setDragging] = useState(false);
  const [indexingName, setIndexingName] = useState('');
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.code === uploadSubject)) {
      setUploadSubject(subjects[0].code);
    }
  }, [subjects, uploadSubject]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function processFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const first = files[0];
    setIndexingName(
      files.length === 1 ? first.name : `${files.length} files (${first.name}...)`
    );

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      files.forEach((f, idx) => {
        addPersonalFile(
          {
            id: `file-${Date.now()}-${idx}`,
            name: f.name,
            pages: estimatePages(f.size),
            subjectCode: uploadSubject,
            size: formatBytes(f.size),
          },
          f
        );
      });
      setIndexingName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }, 600);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    processFiles(e.dataTransfer?.files);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (!dragging) setDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setDragging(false);
  }

  return (
    <div className="space-y-8 pb-4">
      {/* Page Title */}
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[32px]">
          Sources &amp; My Files Vault
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
          Toggle official PEC packs and upload your own notes to ground every AI Study Room
          response.
        </p>
      </div>

      {/* Section 1: PEC Official Pre-Loaded Vault */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FolderKanban className="h-4 w-4 text-[var(--warning)]" />
            <h2 className="font-serif text-[20px] font-medium text-[var(--text-primary)]">
              PEC Official Pre-Loaded Vault ({profile.year} • {profile.branch})
            </h2>
          </div>
          <span className="inline-flex items-center rounded-full border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-3 py-1 text-[11px] font-medium text-[var(--warning)]">
            ✓ Verified PEC Syllabus
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {subjects.map((sub) => (
            <div
              key={sub.code}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                sub.pecPackActive
                  ? 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                  </span>
                  <ToggleSwitch
                    checked={sub.pecPackActive}
                    onChange={() => togglePecPack(sub.code)}
                    label={`Toggle ${sub.code} official pack`}
                  />
                </div>

                <h3 className="mt-3 font-mono text-[13px] font-medium text-[var(--text-primary)]">
                  {sub.code} Pack
                </h3>
                <p className="mt-0.5 line-clamp-1 text-[12.5px] text-[var(--text-secondary)]">
                  {sub.name}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[11.5px]">
                <span className="font-mono text-[var(--text-muted)]">
                  {sub.pdfCount} PDFs + {sub.pyqYears}y PYQs
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      sub.pecPackActive ? 'bg-[var(--success)]' : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <span
                    className={
                      sub.pecPackActive
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-muted)]'
                    }
                  >
                    {sub.pecPackActive ? 'On' : 'Off'}
                  </span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Your Personal Uploads */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-serif text-[20px] font-medium text-[var(--text-primary)]">
              Your Personal Uploads ({personalFiles.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-[var(--text-secondary)]">
              Assign uploaded file to:
            </span>
            <select
              value={uploadSubject}
              onChange={(e) => setUploadSubject(e.target.value)}
              aria-label="Assign uploaded file subject"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono text-[12px] font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              {subjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Drag-and-Drop + Click-to-Browse Upload Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
            dragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-[var(--accent)]/60 hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.pptx"
            multiple
            className="hidden"
            onChange={(e) => processFiles(e.target.files)}
          />

          {indexingName ? (
            <div className="space-y-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
              </div>
              <p className="font-serif text-[16px] font-medium text-[var(--accent)]">
                Indexing into PEC-SAARTHI...
              </p>
              <p className="font-mono text-[12px] text-[var(--text-muted)]">{indexingName}</p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                <UploadCloud className="h-5 w-5 text-[var(--accent)]" />
              </div>
              <p className="font-serif text-[17px] font-medium text-[var(--text-primary)]">
                Drop your own PDFs, handwritten notes, or slides here to teach PEC-SAARTHI
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                Supports <span className="font-mono">.pdf, .txt, .md, .pptx</span> • Auto-tagged to{' '}
                <span className="font-mono font-medium text-[var(--accent)]">{uploadSubject}</span>
              </p>
            </>
          )}
        </div>

        {/* Uploaded Files List */}
        {personalFiles.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center text-[13px] text-[var(--text-muted)]">
            No personal files uploaded yet. Drop a PDF above to add your notes to the AI vault.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {personalFiles.map((file) => (
              <div
                key={file.id}
                className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-elevated)]/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    <FileText className="h-4 w-4 text-[var(--accent)]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`truncate font-mono text-[13px] font-medium ${
                          file.active
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {file.name}
                      </p>
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-secondary)]">
                        {file.subjectCode}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--success)]">
                        <CheckCircle2 className="h-3 w-3" />
                        Indexed
                      </span>
                      <span>•</span>
                      <span className="font-mono">{file.pages} pages</span>
                      <span>•</span>
                      <span className="font-mono">{file.size}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <ToggleSwitch
                    checked={file.active}
                    onChange={() => togglePersonalFile(file.id)}
                    label={`Toggle ${file.name} active state`}
                  />

                  <button
                    type="button"
                    onClick={() => openStudyTopic(file.subjectCode, file.name)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                  >
                    Study <ArrowRight className="h-3 w-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => removePersonalFile(file.id)}
                    title={`Delete ${file.name}`}
                    aria-label={`Delete ${file.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
