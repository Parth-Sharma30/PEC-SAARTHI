import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Save, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';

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

export default function Settings() {
  const { profile, updateProfile, resetOnboarding, loadDemoProfile } = useApp();

  const [form, setForm] = useState({
    name: profile.name || '',
    rollNo: profile.rollNo || '',
    year: profile.year || '1st Year',
    branch: profile.branch || 'CSE',
    examType: profile.examType || 'End-Sem',
    examDate: profile.examDate || '2027-01-08',
    dailyHours: Number(profile.dailyHours ?? 4),
    targetCgpa: Number(profile.targetCgpa ?? 9.0),
  });
  const [saved, setSaved] = useState(false);
  const savedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setForm({
      name: profile.name || '',
      rollNo: profile.rollNo || '',
      year: profile.year || '1st Year',
      branch: profile.branch || 'CSE',
      examType: profile.examType || 'End-Sem',
      examDate: profile.examDate || '2027-01-08',
      dailyHours: Number(profile.dailyHours ?? 4),
      targetCgpa: Number(profile.targetCgpa ?? 9.0),
    });
  }, [
    profile.name,
    profile.rollNo,
    profile.year,
    profile.branch,
    profile.examType,
    profile.examDate,
    profile.dailyHours,
    profile.targetCgpa,
  ]);

  function handleSave(e) {
    e.preventDefault();
    updateProfile({
      name: form.name.trim() || profile.name,
      rollNo: form.rollNo.trim(),
      year: form.year,
      branch: form.branch,
      examType: form.examType,
      examDate: form.examDate,
      dailyHours: Number(form.dailyHours),
      targetCgpa: Number(form.targetCgpa),
    });
    setSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2200);
  }

  return (
    <div className="max-w-2xl space-y-6 pb-4">
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[32px]">
          Settings
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
          Update your PEC profile, exam target, and daily study goal. Changes persist in{' '}
          <code className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[11.5px] text-[var(--accent)]">
            pec_saarthi_v1
          </code>
          .
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13.5px] text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Roll Number
            </label>
            <input
              type="text"
              value={form.rollNo}
              onChange={(e) => setForm((f) => ({ ...f, rollNo: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-mono text-[13px] text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Academic Year
            </label>
            <select
              value={form.year}
              onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[13.5px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Branch
            </label>
            <select
              value={form.branch}
              onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[13.5px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Exam Type
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-1">
              {['Mid-Sem', 'End-Sem'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, examType: t }))}
                  className={`rounded-lg py-2 text-[12.5px] font-medium transition-colors ${
                    form.examType === t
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
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Exam Date
            </label>
            <input
              type="date"
              value={form.examDate}
              onChange={(e) => setForm((f) => ({ ...f, examDate: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[13.5px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                Target CGPA
              </span>
              <span className="font-serif text-[18px] font-semibold text-[var(--warning)]">
                {Number(form.targetCgpa).toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min="6.5"
              max="10.0"
              step="0.1"
              value={form.targetCgpa}
              onChange={(e) =>
                setForm((f) => ({ ...f, targetCgpa: parseFloat(e.target.value) }))
              }
              className="saarthi-slider saarthi-slider-gold w-full cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                Daily Study Goal
              </span>
              <span className="font-serif text-[18px] font-semibold text-[var(--success)]">
                {form.dailyHours} hrs / day
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="8"
              step="1"
              value={form.dailyHours}
              onChange={(e) =>
                setForm((f) => ({ ...f, dailyHours: parseInt(e.target.value, 10) }))
              }
              className="saarthi-slider w-full cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" />
                Saved ✓
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>

          {saved && (
            <span className="text-[12px] font-medium text-[var(--success)]">
              Profile &amp; projections updated!
            </span>
          )}
        </div>
      </form>

      {/* Reset Actions */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <button
          type="button"
          onClick={resetOnboarding}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
        >
          <RotateCcw className="h-4 w-4 text-[var(--warning)]" />
          Re-run Onboarding Wizard
        </button>

        <button
          type="button"
          onClick={loadDemoProfile}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-2 text-[13px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Reset to Default Demo Data
        </button>
      </div>
    </div>
  );
}
