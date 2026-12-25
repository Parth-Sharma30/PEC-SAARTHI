import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  Sparkles,
  PlayCircle,
  Users,
  TrendingUp,
  CalendarCheck2,
  BookOpenCheck,
  FolderKanban,
  Settings,
  Sun,
  Moon,
  Palette,
  Maximize2,
  LogIn,
  CornerDownLeft,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

const MOOD_ITEMS = [
  { id: 'warm', label: 'Warm · Terracotta', swatch: '#C2410C' },
  { id: 'creative', label: 'Creative · Plum', swatch: '#8E3B63' },
  { id: 'minimal', label: 'Minimal · Graphite', swatch: '#52525B' },
  { id: 'astral', label: 'Astral · Starlight', swatch: 'linear-gradient(135deg, #0B132B, #8AB4FF)' },
];

export default function CommandPalette({ open, onClose }) {
  const {
    subjects = [],
    theme,
    toggleTheme,
    studyMood,
    setStudyMood,
    setActiveView,
    openStudyTopic,
    toggleFocusMode,
    authUser,
    openAuthModal,
  } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo(() => {
    const navItems = [
      { id: 'nav-dashboard', group: 'Navigate', label: 'Dashboard', hint: 'Home overview', icon: LayoutDashboard, run: () => setActiveView('dashboard') },
      { id: 'nav-study', group: 'Navigate', label: 'AI Study Room', hint: 'RAG chat, Mermaid & Whiteboard', icon: Sparkles, run: () => setActiveView('study-room') },
      { id: 'nav-tube', group: 'Navigate', label: 'SAARTHI TUBE', hint: 'YouTube lecture companion app', icon: PlayCircle, run: () => setActiveView('saarthi-tube') },
      { id: 'nav-group', group: 'Navigate', label: 'Group Study Rooms', hint: 'Live WebSocket study rooms', icon: Users, run: () => setActiveView('group-study') },
      { id: 'nav-cgpa', group: 'Navigate', label: 'CGPA Roadmap', hint: 'Grade predictor & marks calculator', icon: TrendingUp, run: () => setActiveView('cgpa-roadmap') },
      { id: 'nav-tracker', group: 'Navigate', label: 'Daily Tracker & 75% Attendance', hint: 'Study blocks & attendance guard', icon: CalendarCheck2, run: () => setActiveView('daily-tracker') },
      { id: 'nav-pyq', group: 'Navigate', label: 'PYQ Bank', hint: 'Previous year PEC questions', icon: BookOpenCheck, run: () => setActiveView('pyq-bank') },
      { id: 'nav-sources', group: 'Navigate', label: 'Sources & Vault', hint: 'PEC packs & synced YouTube notes', icon: FolderKanban, run: () => setActiveView('sources') },
      { id: 'nav-settings', group: 'Navigate', label: 'Settings', hint: 'Profile, exam date & subjects', icon: Settings, run: () => setActiveView('settings') },
    ];

    const subjectItems = subjects.map((sub) => ({
      id: `sub-${sub.code}`,
      group: 'Study Subject',
      label: `${sub.code} — ${sub.name}`,
      hint: `${sub.readiness}% ready · Open in AI Study Room`,
      icon: BookOpen,
      run: () => openStudyTopic(sub.code, `${sub.name} High-Yield Exam Revision`),
    }));

    const actionItems = [
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Toggle color theme',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => {
          toggleTheme();
          showToast(`Switched to ${theme === 'dark' ? 'Light' : 'Dark'} mode`, 'info');
        },
      },
      {
        id: 'act-focus',
        group: 'Quick Actions',
        label: 'Toggle Focus Mode',
        hint: 'Hide sidebar & panels',
        icon: Maximize2,
        run: () => {
          toggleFocusMode();
          showToast('Toggled Focus Mode', 'info');
        },
      },
      ...(!authUser
        ? [
            {
              id: 'act-auth',
              group: 'Quick Actions',
              label: 'Sign In / Create PEC Account',
              hint: 'Cloud sync with Email OTP',
              icon: LogIn,
              run: () => openAuthModal('login'),
            },
          ]
        : []),
      ...MOOD_ITEMS.map((m) => ({
        id: `mood-${m.id}`,
        group: 'Study Moods',
        label: m.label,
        hint: studyMood === m.id ? 'Active mood' : 'Apply study atmosphere',
        icon: Palette,
        swatch: m.swatch,
        run: () => {
          setStudyMood(m.id);
          showToast(`Study Mood: ${m.label}`, 'info');
        },
      })),
    ];

    return [...navItems, ...subjectItems, ...actionItems];
  }, [
    subjects,
    theme,
    studyMood,
    authUser,
    setActiveView,
    openStudyTopic,
    toggleTheme,
    toggleFocusMode,
    openAuthModal,
    setStudyMood,
    showToast,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Command Palette"
        className="animate-fade-up w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[var(--shadow-float)]"
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view, PEC subject, SAARTHI TUBE, or mood..."
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
          <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">
              No matching commands for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIdx;
              const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <p className="px-2.5 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.swatch ? (
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-[4px] border border-black/15 dark:border-white/20"
                          style={{ background: item.swatch }}
                        />
                      ) : (
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                          {item.label}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {item.hint}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/70 px-3.5 py-2 text-[11px] text-[var(--text-muted)]">
          <span>Use ↑↓ to navigate · ↵ to select</span>
          <span className="font-mono">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
