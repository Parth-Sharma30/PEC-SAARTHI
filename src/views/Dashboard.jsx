import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, ShieldCheck, Sparkles, Youtube } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

import { getDefaultSemesterForYear } from '../data/pecStudyData';

const SEM1_PYQ_ALERTS = {
  'PH-101': {
    topic: "Maxwell's Equations",
    frequency: '75% • Unit 2',
    note: 'Asked in 4 of the last 5 End-Sem papers (8–10 marks derivation).',
  },
  'ES-2305': {
    topic: 'Network Theorems',
    frequency: '68% • Unit 1',
    note: "Thevenin's & Norton's equivalent numericals appear nearly every year.",
  },
  'CS-101': {
    topic: 'Python, Recursion & Sorting',
    frequency: '72% • Unit 3',
    note: 'Recursive tracing, sorting dry-runs, and Python GUI/NumPy problems carry high weight.',
  },
  'MA-101': {
    topic: 'Eigenvalues & Multiple Integrals',
    frequency: '70% • Unit 2',
    note: 'Diagonalization and double/triple integral order-change appear regularly.',
  },
};

function getDaysUntilExam(examDate) {
  if (!examDate || typeof examDate !== 'string' || !examDate.trim()) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${examDate.trim()}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.max(0, Math.round((target - todayMidnight) / (1000 * 60 * 60 * 24)));
}

function getDisplayTitle(block) {
  const prefix = `${block.subjectCode} `;
  return block.title.startsWith(prefix) ? block.title.slice(prefix.length) : block.title;
}

export default function Dashboard() {
  const {
    profile,
    subjects,
    todayBlocks,
    personalFiles,
    attendance = {},
    toggleBlock,
    openStudyTopic,
    setActiveView,
  } = useApp();
  const { showToast } = useToast();

  function handleCardSpotlight(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  const [query, setQuery] = useState('');

  const firstName = (profile.name || 'Student').trim().split(/\s+/)[0];
  const daysRemaining = getDaysUntilExam(profile.examDate);

  const totalTasks = todayBlocks.length;
  const completedTasks = todayBlocks.filter((b) => b.completed).length;
  const completionPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const activeOfficialPacks = subjects.filter((s) => s.pecPackActive && !s.isCustom).length;
  const totalSourcesReady = activeOfficialPacks + personalFiles.length;
  const examLabel = profile.examName || profile.examType || 'Exam';

  const activeBlockId = (
    todayBlocks.find((b) => !b.completed && b.status === 'active') ||
    todayBlocks.find((b) => !b.completed && b.type === 'Active Now') ||
    todayBlocks.find((b) => !b.completed)
  )?.id;

  const scheduleRows = todayBlocks.slice(0, 4);

  const primarySub = subjects[0] || { code: 'PH-101', name: 'Engineering Physics' };
  const secondarySub = subjects[1] || primarySub;

  const quickSuggestions = [
    {
      label: `${primarySub.code} PYQs`,
      subjectCode: primarySub.code,
      topic: `${primarySub.code} Most Repeated PYQs`,
    },
    {
      label: `${primarySub.code} Formula Sheet`,
      subjectCode: primarySub.code,
      topic: `${primarySub.name} End-Sem Formula Sheet Summary`,
    },
    {
      label: `${secondarySub.code} High-Yield Topics`,
      subjectCode: secondarySub.code,
      topic: `${secondarySub.name} High-Yield Exam Topics Breakdown`,
    },
  ];

  const priorityAlerts = [...subjects]
    .sort((a, b) => a.readiness - b.readiness)
    .slice(0, 3)
    .map((sub, idx) => {
      const preset = SEM1_PYQ_ALERTS[sub.code];
      if (preset) {
        return {
          id: `alert-${sub.code}-${idx}`,
          subjectCode: sub.code,
          ...preset,
        };
      }
      return {
        id: `alert-${sub.code}-${idx}`,
        subjectCode: sub.code,
        topic: `${sub.name} High-Yield PYQs`,
        frequency: `${sub.readiness}% Ready • ${sub.credits || 4} Cr`,
        note: `Lowest readiness in your ${profile.year} ${profile.branch} stack — prioritize core derivations and numericals.`,
      };
    });

  const attendanceSummary = useMemo(() => {
    const tracked = [];
    let totalAttended = 0;
    let totalClasses = 0;
    for (const sub of subjects) {
      const rec = attendance[sub.code];
      if (rec && rec.total > 0) {
        const attended = Number(rec.attended || 0);
        const total = Number(rec.total || 0);
        const pct = (attended / total) * 100;
        totalAttended += attended;
        totalClasses += total;
        tracked.push({
          code: sub.code,
          name: sub.name,
          attended,
          total,
          pct,
          mustAttend: pct < 75 ? Math.max(1, Math.ceil(3 * total - 4 * attended)) : 0,
        });
      }
    }
    const below75 = tracked.filter((t) => t.pct < 75).sort((a, b) => a.pct - b.pct);
    return {
      trackedCount: tracked.length,
      below75,
      overallPct: totalClasses > 0 ? (totalAttended / totalClasses) * 100 : null,
    };
  }, [subjects, attendance]);

  const quickAskPlaceholder =
    subjects.length >= 2
      ? `What would you like to study today? (e.g., ${primarySub.name}, ${secondarySub.name}...)`
      : `What would you like to study in ${primarySub.name} today?`;

  function handleQuickAsk(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    openStudyTopic(subjects[0]?.code || 'PH-101', trimmed);
    setQuery('');
  }

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-11 py-6 pb-16">
      {/* 1. Calm Editorial Hero & Quick Study Bar */}
      <section>
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-secondary)] shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span>
            {profile.year} · {profile.semester || getDefaultSemesterForYear(profile.year)} ·{' '}
            {profile.branch}
          </span>
          <span className="text-[var(--border-strong)]">|</span>
          <span className="font-mono text-[11px] font-medium text-[var(--text-primary)]">
            {profile.streakDays}d streak
          </span>
        </div>

        <h1 className="mt-3.5 font-serif text-[32px] font-medium leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-[42px]">
          {getTimeGreeting()}, {firstName}
        </h1>
        <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
          {daysRemaining === null ? (
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
            >
              Set your exam date in Settings
            </button>
          ) : daysRemaining === 0 ? (
            <span className="font-semibold text-[var(--accent)]">Exam today — stay sharp!</span>
          ) : (
            <>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {daysRemaining}
              </span>{' '}
              {daysRemaining === 1 ? 'day' : 'days'} until {examLabel} ·{' '}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {totalSourcesReady}
              </span>{' '}
              study sources grounded in your vault
            </>
          )}
        </p>

        <form
          onSubmit={handleQuickAsk}
          className="saarthi-card mt-6 flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 pl-4 transition-all focus-within:border-[var(--accent)] focus-within:ring-4 focus-within:ring-[var(--accent-soft)]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={quickAskPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
          <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline">
            ↵
          </span>
          <button
            type="submit"
            disabled={!query.trim()}
            className="shrink-0 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Ask AI
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {quickSuggestions.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => openStudyTopic(item.subjectCode, item.topic)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] hover:shadow-sm"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveView('saarthi-tube')}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/8 px-3 py-1.5 text-[12px] font-semibold text-red-600 transition-all hover:border-red-500/50 hover:bg-red-500/15 dark:text-red-400"
          >
            <Youtube className="h-3.5 w-3.5" />
            Study a YouTube Lecture
          </button>
        </div>
      </section>

      {/* 1.5 Live 75% Attendance Alert Strip */}
      {attendanceSummary.below75.length > 0 ? (
        <button
          type="button"
          onClick={() => setActiveView('daily-tracker')}
          className="flex w-full flex-col gap-2 rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]/60 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <p className="text-[13px] text-[var(--text-primary)]">
              <span className="font-semibold text-[var(--accent)]">75% Attendance Alert:</span>{' '}
              <span className="font-mono text-[12px] font-semibold">
                {attendanceSummary.below75[0].code}
              </span>{' '}
              is at{' '}
              <span className="font-mono font-semibold">
                {attendanceSummary.below75[0].pct.toFixed(0)}%
              </span>{' '}
              — attend next {attendanceSummary.below75[0].mustAttend}{' '}
              {attendanceSummary.below75[0].mustAttend === 1 ? 'lecture' : 'lectures'} straight
              {attendanceSummary.below75.length > 1 && (
                <span className="ml-1.5 rounded-full bg-[var(--accent)]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
                  +{attendanceSummary.below75.length - 1} more &lt;75%
                </span>
              )}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent)]">
            Attendance Guard
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      ) : attendanceSummary.trackedCount > 0 ? (
        <button
          type="button"
          onClick={() => setActiveView('daily-tracker')}
          className="flex w-full flex-col gap-1.5 rounded-2xl border border-[var(--success)]/30 bg-[var(--success)]/8 px-4 py-2.5 text-left transition-colors hover:border-[var(--success)]/55 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--success)]" />
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--success)]">75% Attendance Safe</span> •{' '}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {attendanceSummary.overallPct?.toFixed(0)}%
              </span>{' '}
              overall across {attendanceSummary.trackedCount}{' '}
              {attendanceSummary.trackedCount === 1 ? 'subject' : 'subjects'}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--success)]">
            Manage
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setActiveView('daily-tracker')}
          className="flex w-full flex-col gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/60 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">75% Attendance Guard</span>{' '}
              — log your PEC lectures to see exact safe bunks or recovery classes needed
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent)]">
            Start tracking
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      {/* 2. Elevated 3-Column Metrics Strip with Micro Progress Bars */}
      <section
        onMouseMove={handleCardSpotlight}
        className="saarthi-card saarthi-spotlight grid grid-cols-1 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <button
          type="button"
          onClick={() => setActiveView('cgpa-roadmap')}
          className="p-5 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Projected CGPA
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-serif text-3xl font-medium tabular-nums text-[var(--text-primary)]">
              {profile.currentCgpa.toFixed(2)}
            </span>
            <span className="font-serif text-base tabular-nums text-[var(--text-muted)]">
              / {profile.targetCgpa.toFixed(1)}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round((profile.currentCgpa / Math.max(profile.targetCgpa, 1)) * 100))}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] text-[var(--text-secondary)]">
            Target {profile.targetCgpa.toFixed(1)} · View roadmap →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('daily-tracker')}
          className="p-5 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Today&apos;s Plan
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-serif text-3xl font-medium tabular-nums text-[var(--text-primary)]">
              {completionPct}%
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--success)] transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] text-[var(--text-secondary)]">
            {completedTasks} of {totalTasks} study blocks done
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('sources')}
          className="p-5 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            RAG Knowledge Vault
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-serif text-3xl font-medium tabular-nums text-[var(--text-primary)]">
              {totalSourcesReady}
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)]">active sources</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
            <span className="text-[11px] font-medium text-[var(--success)]">Grounded in AI Study Room</span>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[var(--text-secondary)]">
            {activeOfficialPacks} PEC {activeOfficialPacks === 1 ? 'pack' : 'packs'} +{' '}
            {personalFiles.length} {personalFiles.length === 1 ? 'upload' : 'uploads'}
          </p>
        </button>
      </section>

      {/* 3. Today's Schedule */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Today&apos;s Schedule
          </h2>
          <button
            type="button"
            onClick={() => setActiveView('daily-tracker')}
            className="text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
          >
            Full tracker →
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          {scheduleRows.map((block) => {
            const isActive = block.id === activeBlockId;
            const titleText = getDisplayTitle(block);

            return (
              <div
                key={block.id}
                className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isActive
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--bg-elevated)]/55'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      toggleBlock(block.id);
                      showToast(
                        block.completed ? `Reopened: ${titleText}` : `Completed: ${titleText} (+CGPA)`,
                        block.completed ? 'info' : 'success'
                      );
                    }}
                    aria-label={`Mark ${titleText} as ${
                      block.completed ? 'incomplete' : 'complete'
                    }`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      block.completed
                        ? 'border-[var(--success)] bg-[var(--success)] text-white dark:text-[#151413]'
                        : isActive
                        ? 'border-[var(--accent)] bg-[var(--bg-card)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {block.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] font-medium text-[var(--text-muted)]">
                        {block.subjectCode}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          block.completed
                            ? 'text-[var(--text-muted)] line-through'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {titleText}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-muted)]">
                      <span className="font-mono">{block.timeRange}</span>
                      <span>•</span>
                      {block.completed ? (
                        <span className="font-medium text-[var(--success)]">Completed</span>
                      ) : isActive ? (
                        <span className="font-medium text-[var(--accent)]">Active now</span>
                      ) : (
                        <span>Upcoming</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openStudyTopic(block.subjectCode, titleText)}
                  className={`inline-flex shrink-0 items-center gap-1 self-end text-xs font-medium transition-colors sm:self-center ${
                    isActive
                      ? 'rounded-lg bg-[var(--accent)] px-3 py-1.5 text-white hover:bg-[var(--accent-hover)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--accent)]'
                  }`}
                >
                  Study
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Subject Readiness & High-Yield PYQ Alerts */}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Subject Readiness */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--text-primary)]">
              Subjects
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('cgpa-roadmap')}
              className="text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              Impact breakdown →
            </button>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {subjects.map((sub) => (
              <button
                key={sub.code}
                type="button"
                onClick={() => openStudyTopic(sub.code, `${sub.name} Core Concepts`)}
                className="group block w-full px-5 py-4 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[11.5px] font-medium text-[var(--text-muted)]">
                      {sub.code}
                    </span>
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {sub.name}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-medium text-[var(--text-secondary)]">
                    {sub.readiness}%
                  </span>
                </div>
                <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, sub.readiness))}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* High-Yield PYQ Alerts */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--text-primary)]">
              Exam Radar Alerts
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('pyq-bank')}
              className="text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              All PYQs →
            </button>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {priorityAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => openStudyTopic(alert.subjectCode, alert.topic)}
                className="group block w-full px-5 py-4 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    <span className="mr-1.5 font-mono text-[11.5px] text-[var(--text-muted)]">
                      {alert.subjectCode}
                    </span>
                    {alert.topic}
                  </span>
                  <span className="font-mono text-[10.5px] font-medium text-[var(--warning)]">
                    {alert.frequency}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {alert.note}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
