import { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  TrendingUp,
  Zap,
  Calendar,
  Target,
  Clock,
  GraduationCap,
  Sun,
  Moon,
} from 'lucide-react';
import SaarthiLogo from './SaarthiLogo';
import { DEFAULT_SUBJECTS, useApp } from '../context/AppContext';

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const BRANCHES = [
  'CSE',
  'CSE-DS',
  'ECE',
  'EE',
  'Mechanical',
  'Civil',
  'Aerospace',
  'Metallurgy',
  'Production',
];
const CUSTOM_COLORS = ['#0F766E', '#9333EA', '#C2410C', '#2563EB', '#4D7C0F'];

const STEPS = [
  { id: 1, title: 'Profile' },
  { id: 2, title: 'Subjects' },
  { id: 3, title: 'Target & Rhythm' },
];

const READINESS_LEVELS = [
  { label: 'Starting', value: 10 },
  { label: 'Basics', value: 35 },
  { label: 'Mid-Way', value: 60 },
  { label: 'Strong', value: 85 },
];

export default function OnboardingWizard() {
  const { profile, subjects, theme, toggleTheme, completeOnboarding, loadDemoProfile } = useApp();

  const isFreshUser = !profile.onboardingComplete;
  const [step, setStep] = useState(1);
  const [name, setName] = useState(isFreshUser ? '' : profile.name || '');
  const [rollNo, setRollNo] = useState(isFreshUser ? '' : profile.rollNo || '');
  const [year, setYear] = useState(profile.year || '1st Year');
  const [branch, setBranch] = useState(profile.branch || 'CSE');

  const initialList = subjects.length > 0 ? subjects : DEFAULT_SUBJECTS;
  const [subjectItems, setSubjectItems] = useState(
    initialList.map((s) => ({ ...s, readiness: 35, selected: true }))
  );
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');

  const [targetCgpa, setTargetCgpa] = useState(Number(profile.targetCgpa ?? 9.0));
  const [currentCgpa, setCurrentCgpa] = useState(Number(profile.currentCgpa ?? 7.8));
  const [examType, setExamType] = useState(profile.examType || 'End-Sem');
  const [examDate, setExamDate] = useState(profile.examDate || '2027-01-08');
  const [dailyHours, setDailyHours] = useState(Number(profile.dailyHours ?? 4));

  const selectedCount = subjectItems.filter((s) => s.selected).length;

  function toggleSubject(code) {
    setSubjectItems((prev) =>
      prev.map((item) => (item.code === code ? { ...item, selected: !item.selected } : item))
    );
  }

  function setSubjectReadiness(code, readinessValue) {
    setSubjectItems((prev) =>
      prev.map((item) => (item.code === code ? { ...item, readiness: readinessValue } : item))
    );
  }

  function handleAddCustomSubject(e) {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) return;
    const code =
      customCode.trim().toUpperCase() || `EL-${Math.floor(200 + Math.random() * 700)}`;
    if (subjectItems.some((s) => s.code.toLowerCase() === code.toLowerCase())) return;

    const color = CUSTOM_COLORS[subjectItems.length % CUSTOM_COLORS.length];
    setSubjectItems((prev) => [
      ...prev,
      {
        code,
        name: trimmedName,
        credits: 4,
        readiness: 35,
        quizScorePct: 0,
        pyqCoveragePct: 0,
        currentGrade: 'D',
        predictedGrade: 'A-',
        cgpaImpact: 0.25,
        pecPackActive: true,
        pdfCount: 2,
        pyqYears: 3,
        color,
        selected: true,
        isCustom: true,
      },
    ]);
    setCustomCode('');
    setCustomName('');
  }

  function handleLaunch() {
    const chosenSubjects = subjectItems
      .filter((s) => s.selected)
      .map(({ selected, ...rest }) => rest);

    completeOnboarding({
      name: name.trim() || 'Student',
      rollNo: rollNo.trim(),
      year,
      branch,
      subjects:
        chosenSubjects.length > 0
          ? chosenSubjects
          : DEFAULT_SUBJECTS.map((s) => ({ ...s, readiness: 35 })),
      targetCgpa,
      currentCgpa,
      examType,
      examDate,
      dailyHours,
    });
  }

  const cgpaGap = Math.max(0, targetCgpa - currentCgpa).toFixed(1);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-[var(--bg-app)] px-4 py-8 text-[var(--text-primary)] transition-colors duration-200">
      {/* Main Centered Editorial Card */}
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[0_12px_36px_-12px_rgba(25,25,24,0.12)]">
        {/* Card Header: Logo + Demo Shortcut + Theme Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
          <SaarthiLogo size="md" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDemoProfile}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
            >
              <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
              Load Demo Profile (1st Yr CSE)
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              aria-label={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[var(--warning)]" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* 3-Step Progress Indicator */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-6 py-3.5">
          <div className="flex items-center justify-between gap-2">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id;
              const isCurrent = step === s.id;
              return (
                <div key={s.id} className="flex flex-1 items-center gap-2 last:flex-none">
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="flex items-center gap-2 text-left focus:outline-none"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium transition-colors ${
                        isCompleted
                          ? 'bg-[var(--success)] text-white dark:text-[#151413]'
                          : isCurrent
                          ? 'bg-[var(--accent)] text-white'
                          : 'border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : s.id}
                    </span>
                    <span
                      className={`hidden whitespace-nowrap text-[12px] font-medium sm:inline ${
                        isCurrent
                          ? 'text-[var(--text-primary)]'
                          : isCompleted
                          ? 'text-[var(--success)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div className="h-px flex-1 bg-[var(--border-subtle)]">
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: step > s.id ? '100%' : '0%' }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Body */}
        <div className="px-6 py-6">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-serif text-[26px] font-semibold leading-tight tracking-tight text-[var(--text-primary)]">
                  Welcome to PEC-SAARTHI
                </h1>
                <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
                  Personalize your academic workspace for Punjab Engineering College.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                    Roll No. <span className="text-[var(--text-muted)]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="e.g. 25103042"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-mono text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Academic Year
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {YEARS.map((y) => {
                    const active = year === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setYear(y)}
                        className={`rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {y}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
                  <GraduationCap className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Branch
                </label>
                <div className="flex flex-wrap gap-2">
                  {BRANCHES.map((b) => {
                    const active = branch === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBranch(b)}
                        className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-[24px] font-semibold tracking-tight text-[var(--text-primary)]">
                    Your PEC Subjects
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                    Select active courses for {year} • {branch}. Official syllabus packs are
                    pre-indexed.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
                  {selectedCount} selected
                </span>
              </div>

              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {subjectItems.map((sub) => (
                  <div
                    key={sub.code}
                    className={`rounded-xl border p-3 transition-colors ${
                      sub.selected
                        ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubject(sub.code)}
                      className="flex w-full items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          sub.selected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-card)]'
                        }`}
                      >
                        {sub.selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] font-medium text-[var(--text-primary)]">
                            {sub.code}
                          </span>
                          <span className="truncate text-[13px] font-medium text-[var(--text-secondary)]">
                            {sub.name}
                          </span>
                        </div>
                        <div className="mt-1 inline-flex items-center rounded-full border border-[var(--success)]/25 bg-[var(--success)]/10 px-2 py-0.5 text-[10.5px] font-medium text-[var(--success)]">
                          {sub.isCustom
                            ? 'Custom Subject Ready for Your PDFs'
                            : 'PEC Official Notes & PYQs Ready'}
                        </div>
                      </div>
                    </button>

                    {sub.selected && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 pl-8">
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          Current prep:
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {READINESS_LEVELS.map((lvl) => {
                            const active = sub.readiness === lvl.value;
                            return (
                              <button
                                key={lvl.label}
                                type="button"
                                onClick={() => setSubjectReadiness(sub.code, lvl.value)}
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                                  active
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddCustomSubject}
                className="flex flex-col gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-sidebar)] p-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  placeholder="Code (e.g. HS-101)"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-mono text-[12.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] sm:w-36"
                />
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Add a custom subject name..."
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[12.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-[12.5px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-[24px] font-semibold tracking-tight text-[var(--text-primary)]">
                  CGPA Target &amp; Study Rhythm
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Calibrate your daily blocks and grade projections around your goal.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)]">
                    <Target className="h-4 w-4 text-[var(--warning)]" />
                    Target CGPA
                  </span>
                  <span className="font-serif text-xl font-semibold text-[var(--warning)]">
                    {targetCgpa.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="6.5"
                  max="10.0"
                  step="0.1"
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(parseFloat(e.target.value))}
                  className="saarthi-slider saarthi-slider-gold w-full cursor-pointer"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-[var(--text-muted)]">
                  <span>6.5</span>
                  <span>Gap to close: +{cgpaGap}</span>
                  <span>10.0</span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)]">
                    <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                    Current Estimated CGPA
                  </span>
                  <span className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                    {currentCgpa.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="6.0"
                  max="9.5"
                  step="0.1"
                  value={currentCgpa}
                  onChange={(e) => setCurrentCgpa(parseFloat(e.target.value))}
                  className="saarthi-slider w-full cursor-pointer"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-[var(--text-muted)]">
                  <span>6.0</span>
                  <span className="font-sans">Based on quizzes &amp; mid-sem</span>
                  <span>9.5</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[12px] font-medium text-[var(--text-secondary)]">
                    Upcoming Exam Type
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-1">
                    {['Mid-Sem', 'End-Sem'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setExamType(t)}
                        className={`rounded-lg py-2 text-[12.5px] font-medium transition-colors ${
                          examType === t
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
                    <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Exam Date
                  </label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)]">
                    <Clock className="h-4 w-4 text-[var(--success)]" />
                    Daily Study Commitment
                  </span>
                  <span className="font-serif text-xl font-semibold text-[var(--success)]">
                    {dailyHours} hrs / day
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="8"
                  step="1"
                  value={dailyHours}
                  onChange={(e) => setDailyHours(parseInt(e.target.value, 10))}
                  className="saarthi-slider w-full cursor-pointer"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-[var(--text-muted)]">
                  <span>1 hr</span>
                  <span className="font-sans">Balanced pace</span>
                  <span>8 hrs</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : (
            <span className="font-mono text-[11.5px] text-[var(--text-muted)]">Step 1 of 3</span>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Launch PEC-SAARTHI
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
