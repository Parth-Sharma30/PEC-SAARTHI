import { useMemo, useState } from 'react';
import {
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  BookOpenCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { PEC_STUDY_DATA } from '../data/pecStudyData';
import { useApp } from '../context/AppContext';

const SUBJECT_FILTERS = ['All Subjects', 'PH-101', 'ES-2305', 'CS-101', 'MA-101'];
const EXAM_FILTERS = ['All', 'End-Sem', 'Mid-Sem'];

function extractUnitTag(unitLabel = '') {
  const parts = unitLabel.split('•');
  return parts[0]?.trim() || unitLabel;
}

function isHighFrequency(badge = '') {
  return /\b([3-9]x|\d{2}x)\b/i.test(badge);
}

export default function PYQBank() {
  const { solvedPyqIds, toggleSolvedPyq, openStudyTopic } = useApp();

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [examFilter, setExamFilter] = useState('All');
  const [highFreqOnly, setHighFreqOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState({});

  const allPyqs = useMemo(() => {
    return Object.values(PEC_STUDY_DATA).flatMap((pack) =>
      pack.pyqs.map((pyq) => ({
        ...pyq,
        subjectCode: pack.code,
        subjectName: pack.name,
        unitLabel: pack.unitLabel,
        unitShort: extractUnitTag(pack.unitLabel),
      }))
    );
  }, []);

  const filteredPyqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPyqs.filter((pyq) => {
      if (subjectFilter !== 'All Subjects' && pyq.subjectCode !== subjectFilter) return false;
      if (examFilter !== 'All' && pyq.examType !== examFilter) return false;
      if (highFreqOnly && !isHighFrequency(pyq.frequencyBadge)) return false;
      if (!q) return true;
      return (
        pyq.question.toLowerCase().includes(q) ||
        pyq.shortTopic.toLowerCase().includes(q) ||
        pyq.subjectCode.toLowerCase().includes(q) ||
        pyq.subjectName.toLowerCase().includes(q)
      );
    });
  }, [allPyqs, search, subjectFilter, examFilter, highFreqOnly]);

  function toggleScheme(id) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[32px]">
            PEC Previous Year Questions Bank
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Curated Mid-Sem &amp; End-Sem questions synced live with Exam Radar &amp; your CGPA
            predictor.
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] sm:self-auto">
          <BookOpenCheck className="h-3.5 w-3.5 text-[var(--warning)]" />
          <span className="font-mono">{filteredPyqs.length} Questions</span>
          <span className="text-[var(--border-strong)]">•</span>
          <span className="font-mono font-medium text-[var(--success)]">
            {solvedPyqIds.length} Solved
          </span>
        </span>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions, topics, or course codes..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-4 text-[13.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Subject Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SUBJECT_FILTERS.map((code) => {
              const active = subjectFilter === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSubjectFilter(code)}
                  className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                    code === 'All Subjects' ? '' : 'font-mono'
                  } ${
                    active
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          {/* Exam Type + High Frequency Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              {EXAM_FILTERS.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setExamFilter(type)}
                  className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
                    examFilter === type
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setHighFreqOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors ${
                highFreqOnly
                  ? 'border-[var(--warning)]/40 bg-[var(--warning)]/12 text-[var(--warning)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--warning)]/35 hover:text-[var(--warning)]'
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-[var(--warning)]" />
              High Frequency Only
            </button>
          </div>
        </div>
      </div>

      {/* PYQ Cards List */}
      {filteredPyqs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] p-10 text-center">
          <p className="font-serif text-[18px] font-medium text-[var(--text-primary)]">
            No matching questions found
          </p>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Try clearing the search query or relaxing your active filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredPyqs.map((pyq) => {
            const isSolved = solvedPyqIds.includes(pyq.id);
            const isExpanded = Boolean(expandedIds[pyq.id]);

            return (
              <article
                key={pyq.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
              >
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-medium text-[var(--text-primary)]">
                      {pyq.subjectCode}
                    </span>
                    <span className="text-[var(--border-strong)]">•</span>
                    <span className="text-[12px] text-[var(--text-secondary)]">{pyq.unitShort}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--warning)]">
                      {pyq.frequencyBadge}
                    </span>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
                      {pyq.examType} {pyq.year}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSolvedPyq(pyq.id, `${pyq.subjectCode} PYQ Solved`)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        isSolved
                          ? 'border-[var(--success)]/35 bg-[var(--success)]/12 text-[var(--success)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--success)]/40 hover:text-[var(--success)]'
                      }`}
                    >
                      {isSolved ? (
                        <>
                          <Check className="h-3 w-3 stroke-[3]" />
                          Solved
                        </>
                      ) : (
                        'Unsolved'
                      )}
                    </button>
                  </div>
                </div>

                {/* Question Text */}
                <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-primary)]">
                  {pyq.question}
                </p>

                {/* Inline Marking Scheme */}
                {isExpanded && (
                  <div className="mt-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--success)]">
                      Step-by-Step Marking Scheme ({pyq.marks} Marks)
                    </p>
                    <ul className="space-y-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                      {pyq.markingScheme.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleScheme(pyq.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {isExpanded ? (
                      <>
                        Hide Marking Scheme <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        View Marking Scheme <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openStudyTopic(pyq.subjectCode, pyq.question)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Solve with AI
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
