import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileText,
  Layers,
  ListChecks,
  BookOpen,
  Paperclip,
  Send,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Copy,
  Lightbulb,
  RotateCw,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  Image as ImageIcon,
  FileUp,
  Mic,
  MicOff,
  Printer,
  Download,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getStudyPack, generateExplanationForQuery } from '../data/pecStudyData';
import {
  aiExplain,
  aiQuiz,
  aiFlashcards,
  aiCheatSheet,
} from '../api/client';

function ModeBadge({ mode }) {
  const isLive = mode === 'live';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
        isLive
          ? 'border-[var(--success)]/35 bg-[var(--success)]/10 text-[var(--success)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isLive ? 'bg-[var(--success)]' : 'bg-[var(--text-muted)]'
        }`}
      />
      {isLive ? 'Live • Gemini 3.1' : 'Local Preview'}
    </span>
  );
}

function normalizeCheatSheet(raw) {
  return {
    title: raw.title || 'High-Yield Cheat Sheet',
    formulas: (raw.formulas || []).map((f) => ({
      label: f.label || f.name || 'Formula',
      expr: f.expr || '',
      note: f.note || '',
    })),
    definitions: (raw.definitions || raw.keyDefinitions || []).map((d) =>
      typeof d === 'string' ? d : `${d.term}: ${d.def}`
    ),
    mistakes: (raw.mistakes || raw.commonMistakes || []).map((m) => String(m)),
  };
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0.5 MB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function estimatePages(bytes) {
  if (!bytes || bytes <= 0) return 8;
  return Math.max(2, Math.min(120, Math.round(bytes / 95000)));
}

/* -------------------- Sub-Card: Conversational AI Bubble -------------------- */
function ChatReplyBubble({ text, mode = 'local', inUploadedSources = true }) {
  return (
    <article className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-[var(--accent)]">
            PEC-SAARTHI
          </span>
        </div>
        <ModeBadge mode={mode} />
      </div>
      {inUploadedSources === false && (
        <div className="mb-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-3 py-1.5 text-[12px] text-[var(--warning)]">
          Not in your syllabus / uploaded files — answered via Gemini AI
        </div>
      )}
      <p className="whitespace-pre-line text-[14px] leading-relaxed text-[var(--text-primary)]">
        {text}
      </p>
    </article>
  );
}

/* -------------------- Sub-Card: Explanation -------------------- */
function ExplanationCard({ data, subjectCode, mode = 'local' }) {
  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--accent)]">
            PEC-SAARTHI • {subjectCode}
          </span>
        </div>
        <ModeBadge mode={mode} />
      </div>

      {data.inUploadedSources === false && (
        <div className="mt-3 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-3 py-1.5 text-[12px] text-[var(--warning)]">
          Not in your syllabus / uploaded files — answered via Gemini AI
        </div>
      )}

      <h2 className="mt-2.5 font-serif text-[23px] font-semibold leading-snug tracking-tight text-[var(--text-primary)] sm:text-[26px]">
        {data.title}
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
        {data.summary}
      </p>

      <div className="mt-6 space-y-4">
        {data.sections.map((sec, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-serif text-[16.5px] font-medium text-[var(--text-primary)]">
                {sec.heading}
              </h3>
              {sec.citation && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)]">
                  <FileText className="h-2.5 w-2.5 text-[var(--accent)]" />
                  {sec.citation}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {sec.body}
            </p>
            {sec.formula && (
              <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 font-mono text-[12.5px] font-medium text-[var(--text-primary)]">
                {sec.formula}
              </div>
            )}
          </div>
        ))}
      </div>

      {data.examTip && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/8 p-4">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
          <div className="text-[13px] leading-relaxed text-[var(--text-primary)]">
            <span className="font-semibold text-[var(--warning)]">Exam Tip: </span>
            {data.examTip}
          </div>
        </div>
      )}
    </article>
  );
}

/* -------------------- Sub-Card: Interactive 5-Q Quiz -------------------- */
function QuizCard({ subjectCode, quiz, mode = 'local', onCompleteBoost }) {
  const [answers, setAnswers] = useState({});
  const [boosted, setBoosted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const score = quiz.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.correctIndex ? 1 : 0),
    0
  );
  const finished = answeredCount === quiz.length;

  useEffect(() => {
    if (finished && score >= 3 && !boosted) {
      setBoosted(true);
      onCompleteBoost(subjectCode);
    }
  }, [finished, score, boosted, onCompleteBoost, subjectCode]);

  function selectOption(qIdx, optIdx) {
    if (answers[qIdx] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  }

  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-[var(--success)]" />
          <h2 className="font-serif text-[19px] font-medium text-[var(--text-primary)]">
            <span className="font-mono text-[14px]">{subjectCode}</span> Quick Diagnostic Quiz
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <ModeBadge mode={mode} />
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-[11.5px] font-medium text-[var(--text-secondary)]">
            Score: <span className="text-[var(--success)]">{score}</span> / {quiz.length}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {quiz.map((q, qIdx) => {
          const picked = answers[qIdx];
          const hasAnswered = picked !== undefined;
          return (
            <div
              key={qIdx}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-4"
            >
              <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
                <span className="mr-1.5 font-mono text-[12px] text-[var(--text-muted)]">
                  {qIdx + 1}.
                </span>
                {q.question}
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isCorrect = optIdx === q.correctIndex;
                  let btnStyle =
                    'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)]';

                  if (hasAnswered) {
                    if (isCorrect) {
                      btnStyle =
                        'border-[var(--success)]/50 bg-[var(--success)]/12 text-[var(--success)]';
                    } else if (isPicked && !isCorrect) {
                      btnStyle = 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400';
                    } else {
                      btnStyle =
                        'border-[var(--border-subtle)] bg-[var(--bg-card)]/50 text-[var(--text-muted)]';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={hasAnswered}
                      onClick={() => selectOption(qIdx, optIdx)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {hasAnswered && isCorrect && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                      )}
                      {hasAnswered && isPicked && !isCorrect && (
                        <X className="h-3.5 w-3.5 shrink-0 text-red-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasAnswered && (
                <p className="mt-2.5 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">Why: </span>
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {finished && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          <div>
            <p className="font-serif text-[16px] font-semibold text-[var(--text-primary)]">
              Quiz Complete — {score} / {quiz.length} Correct
            </p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {score >= 3
                ? 'Solid mastery verified. Your live CGPA trajectory has been updated.'
                : 'Review the explanations above and retry to unlock a CGPA boost.'}
            </p>
          </div>
          {boosted && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--warning)]/35 bg-[var(--warning)]/12 px-3.5 py-1.5 font-mono text-[11.5px] font-medium text-[var(--warning)]">
              Live CGPA Boosted +0.15
            </span>
          )}
        </div>
      )}
    </article>
  );
}

/* -------------------- Sub-Card: Flip Flashcards -------------------- */
function FlashcardsCard({ subjectCode, topicCards, chapterCards, mode = 'local' }) {
  const [deckMode, setDeckMode] = useState('topic');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastered, setMastered] = useState({ topic: new Set(), chapter: new Set() });

  const cards = deckMode === 'topic' ? topicCards : chapterCards;
  const safeIndex = index < cards.length ? index : 0;
  const currentCard = cards[safeIndex];
  const masteredSet = mastered[deckMode];
  const isCurrentMastered = masteredSet.has(safeIndex);

  function switchDeck(mode) {
    setDeckMode(mode);
    setIndex(0);
    setFlipped(false);
  }

  function handlePrev() {
    setFlipped(false);
    setIndex((i) => (i - 1 + cards.length) % cards.length);
  }

  function handleNext() {
    setFlipped(false);
    setIndex((i) => (i + 1) % cards.length);
  }

  function toggleMastered() {
    setMastered((prev) => {
      const next = new Set(prev[deckMode]);
      if (next.has(safeIndex)) next.delete(safeIndex);
      else next.add(safeIndex);
      return { ...prev, [deckMode]: next };
    });
  }

  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="font-serif text-[19px] font-medium text-[var(--text-primary)]">
            <span className="font-mono text-[14px]">{subjectCode}</span> Active Recall Flashcards
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode={mode} />
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
          <button
            type="button"
            onClick={() => switchDeck('topic')}
            className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              deckMode === 'topic'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            5 Topic Cards
          </button>
          <button
            type="button"
            onClick={() => switchDeck('chapter')}
            className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              deckMode === 'chapter'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            20 Chapter Cards
          </button>
          </div>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div className="mt-4" style={{ perspective: '1200px' }}>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="relative block h-[210px] w-full text-left focus:outline-none"
          style={{
            transformStyle: 'preserve-3d',
            transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front Face */}
          <div
            className="absolute inset-0 flex flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wider text-[var(--accent)]">
                Prompt
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <RotateCw className="h-3 w-3" /> Click to flip
              </span>
            </div>
            <p className="text-center font-serif text-[21px] font-medium leading-snug text-[var(--text-primary)]">
              {currentCard?.front}
            </p>
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
              <span>{currentCard?.source}</span>
              <span>
                {safeIndex + 1} / {cards.length}
              </span>
            </div>
          </div>

          {/* Back Face */}
          <div
            className="absolute inset-0 flex flex-col justify-between rounded-xl border border-[var(--success)]/45 bg-[var(--bg-card)] p-5"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[var(--success)]/12 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wider text-[var(--success)]">
                Answer / Formula
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <RotateCw className="h-3 w-3" /> Click to flip back
              </span>
            </div>
            <p className="text-center font-mono text-[13.5px] font-medium leading-relaxed text-[var(--text-primary)]">
              {currentCard?.back}
            </p>
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
              <span>{currentCard?.source}</span>
              <span>
                {safeIndex + 1} / {cards.length}
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <span className="min-w-[54px] text-center font-mono text-[12px] font-medium text-[var(--text-secondary)]">
            {safeIndex + 1} / {cards.length}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11.5px] text-[var(--text-muted)]">
            Mastered: <span className="font-medium text-[var(--success)]">{masteredSet.size}</span>{' '}
            / {cards.length}
          </span>
          <button
            type="button"
            onClick={toggleMastered}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              isCurrentMastered
                ? 'border-[var(--success)]/45 bg-[var(--success)]/12 text-[var(--success)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--success)]/40 hover:text-[var(--success)]'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {isCurrentMastered ? 'Mastered ✓' : 'Mark Mastered'}
          </button>
        </div>
      </div>
    </article>
  );
}

/* -------------------- Sub-Card: Exam Cheat Sheet -------------------- */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFilename(title) {
  const slug = String(title || 'exam')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'exam';
}

function buildCheatSheetMarkdown(sheet) {
  const formulas = (sheet.formulas || []).map((f) => {
    const notePart = f.note ? ` — *${f.note}*` : '';
    return `- **${f.label}:** \`${f.expr}\`${notePart}`;
  });
  const definitions = (sheet.definitions || []).map((d) => `- ${d}`);
  const mistakes = (sheet.mistakes || []).map((m) => `- ${m}`);

  return [
    `# ${sheet.title}`,
    '',
    '## Key Formulas',
    ...(formulas.length ? formulas : ['- No formulas listed.']),
    '',
    '## Key Definitions',
    ...(definitions.length ? definitions : ['- No definitions listed.']),
    '',
    '## Common Exam Mistakes',
    ...(mistakes.length ? mistakes : ['- No common mistakes listed.']),
    '',
    '---',
    '',
    'Generated by PEC-SAARTHI',
    '',
  ].join('\n');
}

function buildPrintableCheatSheetHtml(sheet) {
  const formulaCards = (sheet.formulas || [])
    .map(
      (f) => `
        <div class="formula-card">
          <div class="formula-head">
            <span class="formula-label">${escapeHtml(f.label)}</span>
            ${f.note ? `<span class="formula-note">${escapeHtml(f.note)}</span>` : ''}
          </div>
          <div class="formula-expr">${escapeHtml(f.expr)}</div>
        </div>`
    )
    .join('');

  const defItems = (sheet.definitions || [])
    .map((d) => `<li>${escapeHtml(d)}</li>`)
    .join('');

  const mistakeItems = (sheet.mistakes || [])
    .map((m) => `<li>${escapeHtml(m)}</li>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(sheet.title)} — PEC-SAARTHI</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #191918;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet { max-width: 100%; }
    .header {
      border-bottom: 2px solid #C2410C;
      padding-bottom: 10px;
      margin-bottom: 18px;
    }
    .kicker {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #C2410C;
      margin: 0 0 6px;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.2;
      margin: 0;
      color: #191918;
    }
    h2 {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #C2410C;
      margin: 18px 0 10px;
      padding-bottom: 4px;
      border-bottom: 1px solid #E5E2D9;
    }
    .formula-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .formula-card {
      border: 1px solid #D6D2C7;
      border-radius: 8px;
      padding: 10px 12px;
      background: #FAF9F6;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .formula-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 5px;
    }
    .formula-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #C2410C;
    }
    .formula-note {
      font-size: 9.5px;
      color: #57554F;
      text-align: right;
    }
    .formula-expr {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.45;
      color: #191918;
      word-break: break-word;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin-top: 6px;
    }
    .panel {
      border: 1px solid #D6D2C7;
      border-radius: 8px;
      padding: 12px 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .panel.warn {
      border-color: #E7C9B8;
      background: #FDF8F5;
    }
    .panel-title {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      margin: 0 0 8px;
      color: #15803D;
    }
    .panel.warn .panel-title {
      color: #C2410C;
    }
    ul {
      margin: 0;
      padding-left: 16px;
      font-size: 11.5px;
      line-height: 1.55;
      color: #191918;
    }
    li + li { margin-top: 5px; }
    .footer {
      margin-top: 22px;
      padding-top: 8px;
      border-top: 1px solid #E5E2D9;
      font-size: 10px;
      color: #57554F;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <p class="kicker">PEC-SAARTHI &bull; EXAM CHEAT SHEET</p>
      <h1>${escapeHtml(sheet.title)}</h1>
    </div>

    <h2>Key Formulas</h2>
    <div class="formula-grid">${formulaCards}</div>

    <div class="two-col">
      <div class="panel">
        <p class="panel-title">Key Definitions</p>
        <ul>${defItems}</ul>
      </div>
      <div class="panel warn">
        <p class="panel-title">Common Exam Mistakes</p>
        <ul>${mistakeItems}</ul>
      </div>
    </div>

    <div class="footer">
      <span>Generated by PEC-SAARTHI</span>
      <span>Punjab Engineering College &bull; Exam Revision Sheet</span>
    </div>
  </div>
</body>
</html>`;
}

function CheatSheetCard({ sheet, mode = 'local' }) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const printCleanupRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (printCleanupRef.current) {
        printCleanupRef.current();
        printCleanupRef.current = null;
      }
    };
  }, []);

  async function handleCopy() {
    const text = [
      sheet.title,
      '',
      'FORMULAS:',
      ...sheet.formulas.map((f) => `- ${f.label}: ${f.expr} (${f.note})`),
      '',
      'KEY DEFINITIONS:',
      ...sheet.definitions.map((d) => `- ${d}`),
      '',
      'COMMON MISTAKES:',
      ...sheet.mistakes.map((m) => `- ${m}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadMd() {
    const markdown = buildCheatSheetMarkdown(sheet);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFilename(sheet.title)}-cheat-sheet.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handlePrintPdf() {
    if (printCleanupRef.current) {
      printCleanupRef.current();
      printCleanupRef.current = null;
    }

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    let removed = false;
    let fallbackTimer = null;

    const cleanup = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (!removed) {
        removed = true;
        iframe.remove();
      }
      if (printCleanupRef.current === cleanup) {
        printCleanupRef.current = null;
      }
    };
    printCleanupRef.current = cleanup;

    const win = iframe.contentWindow;
    const doc = iframe.contentDocument || win?.document;
    if (!win || !doc) {
      cleanup();
      return;
    }

    doc.open();
    doc.write(buildPrintableCheatSheetHtml(sheet));
    doc.close();

    win.addEventListener('afterprint', cleanup, { once: true });
    fallbackTimer = setTimeout(cleanup, 60000);

    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch {
          cleanup();
        }
      }, 60);
    });
  }

  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--warning)]" />
          <h2 className="font-serif text-[19px] font-medium text-[var(--text-primary)]">
            {sheet.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode={mode} />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)]/60"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Formula Grid */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {sheet.formulas.map((f, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                {f.label}
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)]">{f.note}</span>
            </div>
            <p className="mt-1.5 font-mono text-[12.5px] font-medium text-[var(--text-primary)]">
              {f.expr}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--success)]">
            Key Definitions
          </p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            {sheet.definitions.map((d, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-[var(--warning)]/25 bg-[var(--warning)]/6 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--warning)]">
            Common Exam Mistakes
          </p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--text-primary)]">
            {sheet.mistakes.map((m, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

const MAX_PERSISTED_STREAM = 24;

function getChatStorageKey(code) {
  return `pec_saarthi_chat_${(code || 'PH-101').trim().toUpperCase()}`;
}

function createDefaultStream(code, topic, activeFileNames = []) {
  const initialPack = getStudyPack(code);
  return [
    {
      id: 'init-explanation',
      kind: 'explanation',
      subjectCode: code,
      data: generateExplanationForQuery(code, topic || initialPack.explanation.title, activeFileNames),
      unitLabel: initialPack.unitLabel,
    },
  ];
}

function sanitizeStreamForStorage(items) {
  return (Array.isArray(items) ? items : []).slice(-MAX_PERSISTED_STREAM).map((item) => {
    if (!item?.photo) return item;
    const { previewUrl: _strip, ...photoMeta } = item.photo;
    return { ...item, photo: photoMeta };
  });
}

function loadPersistedStream(code, topic, activeFileNames = []) {
  try {
    const raw = window.localStorage.getItem(getChatStorageKey(code));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(-MAX_PERSISTED_STREAM);
      }
    }
  } catch {
    // Fall back cleanly if localStorage is unavailable or corrupt
  }
  return createDefaultStream(code, topic, activeFileNames);
}

function savePersistedStream(code, items) {
  try {
    window.localStorage.setItem(
      getChatStorageKey(code),
      JSON.stringify(sanitizeStreamForStorage(items))
    );
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

/* ==================== Main AIStudyRoom View ==================== */
export default function AIStudyRoom() {
  const {
    subjects,
    personalFiles,
    activeStudyContext,
    openStudyTopic,
    setExamRadarOpen,
    setActiveView,
    addPersonalFile,
    boostCgpa,
  } = useApp();

  const [prompt, setPrompt] = useState('');
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachedPhoto, setAttachedPhoto] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [composerHint, setComposerHint] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [stream, setStream] = useState(() => {
    const code = activeStudyContext.subjectCode || 'PH-101';
    const activeNames = personalFiles.filter((f) => f.active).map((f) => f.name);
    return loadPersistedStream(code, activeStudyContext.topic, activeNames);
  });

  const streamSubjectRef = useRef(activeStudyContext.subjectCode || 'PH-101');
  const lastContextRef = useRef(`${activeStudyContext.subjectCode}::${activeStudyContext.topic}`);
  const sourcesRef = useRef(null);
  const attachMenuRef = useRef(null);
  const photoInputRef = useRef(null);
  const studyFileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const voiceBaseTextRef = useRef('');
  const hintTimerRef = useRef(null);
  const endRef = useRef(null);
  const timerRef = useRef(null);

  const pack = getStudyPack(activeStudyContext.subjectCode);
  const activePacks = subjects.filter((s) => s.pecPackActive);
  const activeFiles = personalFiles.filter((f) => f.active);
  const activeSourceCount =
    activePacks.reduce((sum, s) => sum + (s.pdfCount || 0), 0) + activeFiles.length;

  useEffect(() => {
    if (!sourcesOpen) return;
    function onDocClick(e) {
      if (sourcesRef.current && !sourcesRef.current.contains(e.target)) {
        setSourcesOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [sourcesOpen]);

  useEffect(() => {
    if (!attachMenuOpen) return;
    function onDocClick(e) {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target)) {
        setAttachMenuOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setAttachMenuOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [attachMenuOpen]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    savePersistedStream(streamSubjectRef.current, stream);
  }, [stream]);

  useEffect(() => {
    const key = `${activeStudyContext.subjectCode}::${activeStudyContext.topic}`;
    if (key === lastContextRef.current) return;
    lastContextRef.current = key;

    const code = activeStudyContext.subjectCode || 'PH-101';
    const activeNames = personalFiles.filter((f) => f.active).map((f) => f.name);
    const nextTopic = activeStudyContext.topic;

    if (timerRef.current) clearTimeout(timerRef.current);

    if (code !== streamSubjectRef.current) {
      streamSubjectRef.current = code;
      setThinking(false);
      setStream(loadPersistedStream(code, nextTopic, activeNames));
      return;
    }

    setStream((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, kind: 'user', text: `${code}: ${nextTopic}` },
    ]);
    setThinking(true);
    timerRef.current = setTimeout(() => {
      setStream((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          kind: 'explanation',
          subjectCode: code,
          data: generateExplanationForQuery(code, nextTopic, activeNames),
        },
      ]);
      setThinking(false);
    }, 380);
  }, [activeStudyContext.subjectCode, activeStudyContext.topic, personalFiles]);

  useEffect(() => {
    if (stream.length > 1 || thinking) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [stream.length, thinking]);

  function handleSubjectChange(e) {
    const nextCode = e.target.value;
    const nextPack = getStudyPack(nextCode);
    openStudyTopic(nextCode, nextPack.explanation.title);
  }

  function handleClearChat() {
    const code = activeStudyContext.subjectCode || 'PH-101';
    try {
      window.localStorage.removeItem(getChatStorageKey(code));
    } catch {
      // Ignore storage removal errors
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setThinking(false);
    const activeNames = personalFiles.filter((f) => f.active).map((f) => f.name);
    setStream(createDefaultStream(code, activeStudyContext.topic, activeNames));
  }

  function showComposerHint(msg) {
    setComposerHint(msg);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = setTimeout(() => setComposerHint(''), 3500);
  }

  function stopVoiceListening() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  }

  function handleToggleVoice() {
    if (isListening) {
      stopVoiceListening();
      return;
    }

    const SpeechRec =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRec) {
      showComposerHint('Voice typing works in Chrome / Edge');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;

      voiceBaseTextRef.current = prompt.trim() ? `${prompt.trim()} ` : '';

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }
        setPrompt(`${voiceBaseTextRef.current}${transcript}`);
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showComposerHint('Microphone permission denied');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setComposerHint('');
      setIsListening(true);
    } catch {
      setIsListening(false);
      showComposerHint('Voice typing works in Chrome / Edge');
    }
  }

  function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_PHOTO_BYTES) {
      showComposerHint('Photo must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachedPhoto({
        file, // Raw File object ready for FastAPI + Gemini multimodal FormData POST
        name: file.name,
        size: formatBytes(file.size),
        previewUrl: typeof reader.result === 'string' ? reader.result : '',
      });
      setAttachMenuOpen(false);
      setComposerHint('');
    };
    reader.readAsDataURL(file);
  }

  function handleStudyFileSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const savedFile = addPersonalFile(
      {
        id: `file-${Date.now()}`,
        name: file.name,
        pages: estimatePages(file.size),
        subjectCode: activeStudyContext.subjectCode || 'PH-101',
        size: formatBytes(file.size),
      },
      file
    );

    setAttachedFile(savedFile);
    setAttachMenuOpen(false);
    setComposerHint('');
  }

  async function appendExplanation(text, options = {}) {
    const { photo = null, file = null } = options;
    const trimmed =
      (text || '').trim() ||
      (photo ? 'Solve this uploaded question step-by-step' : '') ||
      (file ? `Summarize key exam points from ${file.name}` : '');
    if (!trimmed) return;

    const code = activeStudyContext.subjectCode || 'PH-101';
    const activeNames = [
      ...(file ? [file.name] : []),
      ...activeFiles.map((f) => f.name).filter((n) => n !== file?.name),
    ];

    // Compact last 12 turns (6 full exchanges) so Gemini retains active session memory
    const recentHistory = stream
      .filter((item) => item.kind === 'user' || item.kind === 'chat' || item.kind === 'explanation')
      .slice(-12)
      .map((item) => {
        if (item.kind === 'user') return { role: 'user', content: item.text || '' };
        if (item.kind === 'chat') return { role: 'assistant', content: item.text || '' };
        const headings = Array.isArray(item.data?.sections)
          ? item.data.sections.map((s) => s?.heading).filter(Boolean).join(', ')
          : '';
        return {
          role: 'assistant',
          content: [
            item.data?.title ? `${item.data.title}:` : '',
            item.data?.summary || '',
            headings ? `Sections: ${headings}` : '',
          ]
            .filter(Boolean)
            .join(' ')
            .trim(),
        };
      });

    setStream((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        kind: 'user',
        text: trimmed,
        photo: photo
          ? { name: photo.name, size: photo.size, previewUrl: photo.previewUrl }
          : null,
        file: file ? { name: file.name, subjectCode: file.subjectCode, size: file.size } : null,
      },
    ]);
    setPrompt('');
    setAttachedPhoto(null);
    setAttachedFile(null);
    if (isListening) stopVoiceListening();
    setThinking(true);

    try {
      const res = await aiExplain({
        subjectCode: code,
        topic: activeStudyContext.topic || '',
        query: trimmed,
        imageFile: photo?.file || null,
        history: recentHistory,
      });

      if (
        res &&
        !photo &&
        (res.responseType === 'chat' || (res.replyText && (!Array.isArray(res.sections) || res.sections.length === 0)))
      ) {
        setStream((prev) => [
          ...prev,
          {
            id: `chat-${Date.now()}`,
            kind: 'chat',
            text: res.replyText || res.summary || 'How can I help with your study session?',
            inUploadedSources: res.inUploadedSources !== false,
            mode: res.mode === 'live' ? 'live' : 'local',
          },
        ]);
        setThinking(false);
        return;
      }

      if (res && Array.isArray(res.sections) && res.sections.length > 0) {
        setStream((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            kind: 'explanation',
            subjectCode: code,
            data: res,
            mode: res.mode === 'live' ? 'live' : 'local',
          },
        ]);
        setThinking(false);
        return;
      }
      throw new Error('Empty AI explanation');
    } catch {
      // Seamless local fallback if backend is offline or unreachable
      const isGreeting =
        !photo &&
        /^\s*(hi+|hello+|hey+|helo+|hola|namaste|sup|yo+|thanks?|thank you|ok+|cool|nice|who are you|what should i study|help me plan)\s*[!?.]*\s*$/i.test(
          trimmed
        );

      if (isGreeting) {
        setStream((prev) => [
          ...prev,
          {
            id: `chat-${Date.now()}`,
            kind: 'chat',
            text: `Hey! I'm ready to help with ${code}. Ask me to explain any topic, derive an equation, solve a numerical, or drop a photo of a question — or use the quick buttons below for PYQs, a 5-Q quiz, flashcards, or a cheat sheet.`,
            mode: 'local',
          },
        ]);
        setThinking(false);
        return;
      }

      const baseExplanation = generateExplanationForQuery(code, trimmed, activeNames);
      const responseData = photo
        ? {
            ...baseExplanation,
            title: `Photo Doubt Solution: ${photo.name}`,
            summary: `Analyzed uploaded image "${photo.name}" (${photo.size}) against your ${code} PEC syllabus pack. ${baseExplanation.summary}`,
            sections: [
              {
                heading: '1. Uploaded Image Received',
                body: `Question prompt: "${trimmed}". Start the FastAPI backend with GEMINI_API_KEY for live Gemini Vision solving.`,
                citation: `${photo.name} • Image`,
              },
              ...baseExplanation.sections.map((sec, idx) => ({
                ...sec,
                heading: sec.heading.replace(/^\d+\.\s*/, `${idx + 2}. `),
              })),
            ],
          }
        : baseExplanation;

      setStream((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          kind: 'explanation',
          subjectCode: code,
          data: responseData,
          mode: 'local',
        },
      ]);
      setThinking(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (thinking) return;
    appendExplanation(prompt, { photo: attachedPhoto, file: attachedFile });
  }

  function handleShowPyqs() {
    setExamRadarOpen(true);
    window.dispatchEvent(new CustomEvent('saarthi:radar-tab', { detail: 'pyqs' }));
  }

  async function handleSpawnQuiz() {
    if (thinking) return;
    setThinking(true);
    try {
      const res = await aiQuiz({
        subjectCode: pack.code,
        topic: activeStudyContext.topic || pack.explanation.title,
        count: 5,
      });
      if (res && Array.isArray(res.questions) && res.questions.length > 0) {
        setStream((prev) => [
          ...prev,
          {
            id: `q-${Date.now()}`,
            kind: 'quiz',
            subjectCode: pack.code,
            quiz: res.questions,
            mode: res.mode === 'live' ? 'live' : 'local',
          },
        ]);
        return;
      }
      throw new Error('Fallback');
    } catch {
      setStream((prev) => [
        ...prev,
        {
          id: `q-${Date.now()}`,
          kind: 'quiz',
          subjectCode: pack.code,
          quiz: pack.quiz,
          mode: 'local',
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  async function handleSpawnFlashcards() {
    if (thinking) return;
    setThinking(true);
    try {
      const topic = activeStudyContext.topic || pack.explanation.title;
      const [topicRes, chapterRes] = await Promise.all([
        aiFlashcards({ subjectCode: pack.code, topic, count: 5 }),
        aiFlashcards({ subjectCode: pack.code, topic: `${pack.name} full chapter`, count: 20 }),
      ]);
      const isLive = topicRes?.mode === 'live' || chapterRes?.mode === 'live';
      setStream((prev) => [
        ...prev,
        {
          id: `f-${Date.now()}`,
          kind: 'flashcards',
          subjectCode: pack.code,
          topicCards: topicRes?.cards?.length ? topicRes.cards : pack.topicFlashcards,
          chapterCards: chapterRes?.cards?.length ? chapterRes.cards : pack.chapterFlashcards,
          mode: isLive ? 'live' : 'local',
        },
      ]);
    } catch {
      setStream((prev) => [
        ...prev,
        {
          id: `f-${Date.now()}`,
          kind: 'flashcards',
          subjectCode: pack.code,
          topicCards: pack.topicFlashcards,
          chapterCards: pack.chapterFlashcards,
          mode: 'local',
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  async function handleSpawnCheatSheet() {
    if (thinking) return;
    setThinking(true);
    try {
      const res = await aiCheatSheet({
        subjectCode: pack.code,
        topic: activeStudyContext.topic || pack.explanation.title,
      });
      if (res && Array.isArray(res.formulas) && res.formulas.length > 0) {
        setStream((prev) => [
          ...prev,
          {
            id: `c-${Date.now()}`,
            kind: 'cheatsheet',
            sheet: normalizeCheatSheet(res),
            mode: res.mode === 'live' ? 'live' : 'local',
          },
        ]);
        return;
      }
      throw new Error('Fallback');
    } catch {
      setStream((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          kind: 'cheatsheet',
          sheet: pack.cheatSheet,
          mode: 'local',
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  const handleQuizBoost = useCallback(
    (subjectCode) => {
      boostCgpa(0.15, `${subjectCode} Quiz Completed`, subjectCode);
    },
    [boostCgpa]
  );

  return (
    <div className="mx-auto flex min-h-[calc(100vh-104px)] w-full max-w-3xl flex-col">
      {/* Top Context Strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              value={activeStudyContext.subjectCode}
              onChange={handleSubjectChange}
              aria-label="Switch active subject"
              className="appearance-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] py-1.5 pl-3 pr-8 font-mono text-[12px] font-medium text-[var(--text-primary)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent)]"
            >
              {subjects.map((sub) => (
                <option key={sub.code} value={sub.code}>
                  {sub.code}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          </div>

          <h1 className="truncate font-serif text-[19px] font-medium text-[var(--text-primary)]">
            {activeStudyContext.topic}
          </h1>
        </div>

        {/* Right Controls: Clear Chat + Source Transparency Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearChat}
            title="Clear chat history for this subject"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Trash2 className="h-3 w-3" />
            <span>Clear Chat</span>
          </button>

          {/* Source Transparency Pill + Popover */}
          <div className="relative" ref={sourcesRef}>
          <button
            type="button"
            onClick={() => setSourcesOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
              sourcesOpen
                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Database className="h-3 w-3 text-[var(--accent)]" />
            <span>
              Using <strong className="font-mono text-[var(--text-primary)]">{activeSourceCount}</strong>{' '}
              sources: PEC Official + Your Notes
            </span>
            <ChevronDown
              className={`h-3 w-3 text-[var(--text-muted)] transition-transform ${
                sourcesOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {sourcesOpen && (
            <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[0_12px_32px_-8px_rgba(25,25,24,0.16)]">
              <div className="border-b border-[var(--border-subtle)] px-3.5 py-2.5">
                <p className="font-serif text-[14.5px] font-medium text-[var(--text-primary)]">
                  Active Grounding Sources
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Responses cite only enabled PEC packs &amp; notes.
                </p>
              </div>
              <div className="max-h-60 space-y-2 overflow-y-auto p-3">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--warning)]">
                    PEC Official Packs ({activePacks.length})
                  </p>
                  <div className="space-y-1">
                    {activePacks.map((s) => (
                      <div
                        key={s.code}
                        className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11.5px]"
                      >
                        <span className="truncate text-[var(--text-primary)]">
                          <span className="font-mono font-medium">{s.code}</span> • {s.name}
                        </span>
                        <span className="shrink-0 font-mono text-[var(--text-muted)]">
                          {s.pdfCount} PDFs
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Your Uploaded Notes ({activeFiles.length})
                  </p>
                  {activeFiles.length === 0 ? (
                    <p className="text-[11.5px] text-[var(--text-muted)]">
                      No personal files enabled.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {activeFiles.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11.5px]"
                        >
                          <span className="truncate font-mono text-[var(--text-primary)]">
                            {f.name}
                          </span>
                          <span className="shrink-0 font-mono text-[var(--success)]">
                            {f.pages}p
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2">
                <button
                  type="button"
                  onClick={() => {
                    setSourcesOpen(false);
                    setActiveView('sources');
                  }}
                  className="flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  Manage Sources <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Main Scrollable Study Stream */}
      <div className="flex-1 space-y-5 pb-6">
        {stream.map((item) => {
          if (item.kind === 'user') {
            return (
              <div key={item.id} className="flex justify-end">
                <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tr-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[13.5px] font-medium text-[var(--text-primary)]">
                  {item.photo && (
                    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                      {item.photo.previewUrl && (
                        <img
                          src={item.photo.previewUrl}
                          alt={item.photo.name}
                          className="max-h-56 w-full object-contain bg-[var(--bg-app)]"
                        />
                      )}
                      <div className="flex items-center gap-1.5 border-t border-[var(--border-subtle)] px-2.5 py-1.5 font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                        <ImageIcon className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        <span className="truncate">{item.photo.name}</span>
                        <span className="text-[var(--text-muted)]">• {item.photo.size}</span>
                      </div>
                    </div>
                  )}
                  {item.file && (
                    <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                      <FileText className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                      <span className="truncate">{item.file.name}</span>
                      <span className="text-[var(--text-muted)]">• {item.file.size}</span>
                    </div>
                  )}
                  <p>{item.text}</p>
                </div>
              </div>
            );
          }

          if (item.kind === 'chat') {
            return (
              <ChatReplyBubble
                key={item.id}
                text={item.text}
                inUploadedSources={item.inUploadedSources !== false}
                mode={item.mode || 'local'}
              />
            );
          }

          if (item.kind === 'explanation') {
            return (
              <ExplanationCard
                key={item.id}
                data={item.data}
                subjectCode={item.subjectCode}
                mode={item.mode || 'local'}
              />
            );
          }

          if (item.kind === 'quiz') {
            return (
              <QuizCard
                key={item.id}
                subjectCode={item.subjectCode}
                quiz={item.quiz}
                mode={item.mode || 'local'}
                onCompleteBoost={handleQuizBoost}
              />
            );
          }

          if (item.kind === 'flashcards') {
            return (
              <FlashcardsCard
                key={item.id}
                subjectCode={item.subjectCode}
                topicCards={item.topicCards}
                chapterCards={item.chapterCards}
                mode={item.mode || 'local'}
              />
            );
          }

          if (item.kind === 'cheatsheet') {
            return (
              <CheatSheetCard
                key={item.id}
                sheet={item.sheet}
                mode={item.mode || 'local'}
              />
            );
          }

          return null;
        })}

        {/* Brief Thinking Indicator */}
        {thinking && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--accent)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Searching PEC syllabus &amp; your notes...
            </div>
            <div className="mt-3 space-y-2 animate-pulse">
              <div className="h-3 w-2/3 rounded bg-[var(--bg-elevated)]" />
              <div className="h-2.5 w-11/12 rounded bg-[var(--bg-elevated)]" />
              <div className="h-2.5 w-4/5 rounded bg-[var(--bg-elevated)]" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Bottom Sticky Action Bar & Prompt Input */}
      <div className="sticky bottom-0 -mx-2 bg-gradient-to-t from-[var(--bg-app)] via-[var(--bg-app)]/95 to-transparent px-2 pb-1 pt-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShowPyqs}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--warning)]/35 bg-[var(--warning)]/10 px-3 py-1.5 text-[12px] font-medium text-[var(--warning)] transition-colors hover:bg-[var(--warning)]/18"
          >
            <FileText className="h-3.5 w-3.5" />
            Show PYQs
          </button>

          <button
            type="button"
            onClick={handleSpawnQuiz}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ListChecks className="h-3.5 w-3.5 text-[var(--success)]" />
            5-Q Quiz
          </button>

          <button
            type="button"
            onClick={handleSpawnFlashcards}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
            Flashcards (5/20)
          </button>

          <button
            type="button"
            onClick={handleSpawnCheatSheet}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--warning)]" />
            Cheat Sheet
          </button>
        </div>

        {/* Attachment Previews & Live Status Pills above Prompt Bar */}
        {(attachedPhoto || attachedFile || isListening || composerHint) && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {attachedPhoto && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 pr-2.5">
                {attachedPhoto.previewUrl && (
                  <img
                    src={attachedPhoto.previewUrl}
                    alt={attachedPhoto.name}
                    className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="max-w-[180px] truncate font-mono text-[11.5px] font-medium text-[var(--text-primary)]">
                    {attachedPhoto.name}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">
                    Photo • {attachedPhoto.size}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedPhoto(null)}
                  aria-label="Remove attached photo"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {attachedFile && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2">
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0">
                  <p className="max-w-[200px] truncate font-mono text-[11.5px] font-medium text-[var(--text-primary)]">
                    {attachedFile.name}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--success)]">
                    Added to Sources • {attachedFile.size}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  aria-label="Dismiss attached file chip"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isListening && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--accent)]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                Listening...
              </span>
            )}

            {composerHint && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-secondary)]">
                <AlertCircle className="h-3 w-3 text-[var(--warning)]" />
                {composerHint}
              </span>
            )}
          </div>
        )}

        {/* Hidden File Inputs */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handlePhotoSelected}
        />
        <input
          ref={studyFileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.pptx"
          className="hidden"
          onChange={handleStudyFileSelected}
        />

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-2 shadow-[0_2px_12px_-4px_rgba(25,25,24,0.08)] transition-colors focus-within:border-[var(--accent)]"
        >
          {/* Paperclip Popover Menu */}
          <div className="relative" ref={attachMenuRef}>
            <button
              type="button"
              onClick={() => setAttachMenuOpen((o) => !o)}
              aria-expanded={attachMenuOpen}
              title="Upload photo or study file"
              aria-label="Upload photo or study file"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                attachMenuOpen
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Paperclip className="h-4 w-4" />
            </button>

            {attachMenuOpen && (
              <div className="absolute bottom-full left-0 z-40 mb-2 w-64 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-[0_12px_32px_-8px_rgba(25,25,24,0.16)]">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent)]">
                    <ImageIcon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--text-primary)]">
                      Upload Photo
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Doubt, circuit, or numerical • JPG/PNG
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => studyFileInputRef.current?.click()}
                  className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent)]">
                    <FileUp className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--text-primary)]">
                      Upload Study File
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      PDF, notes, or slides
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Live Voice Typing Button (Web Speech API) */}
          <button
            type="button"
            onClick={handleToggleVoice}
            title={isListening ? 'Stop voice typing' : 'Voice typing (en-IN)'}
            aria-label={isListening ? 'Stop voice typing' : 'Start voice typing'}
            aria-pressed={isListening}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
              isListening
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              attachedPhoto
                ? "Add a hint or press Ask AI to solve step-by-step..."
                : "Ask PEC-SAARTHI... e.g., 'Explain displacement current derivation'"
            }
            className="min-w-0 flex-1 bg-transparent px-1 text-[13.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />

          <button
            type="submit"
            disabled={(!prompt.trim() && !attachedPhoto && !attachedFile) || thinking}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            Ask AI
          </button>
        </form>
      </div>
    </div>
  );
}
