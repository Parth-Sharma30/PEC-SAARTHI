import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  GitBranch,
  RotateCw,
} from 'lucide-react';

const TYPE_LABELS = {
  flow: 'Flowchart',
  cycle: 'Cycle',
  hierarchy: 'Concept Tree',
};

export default function ConceptDiagram({ diagram }) {
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!diagram || !Array.isArray(diagram.nodes)) return null;

  const nodes = diagram.nodes
    .filter((n) => n && typeof n.label === 'string' && n.label.trim())
    .slice(0, 6);

  if (nodes.length < 2) return null;

  const rawType = String(diagram.type || 'flow').toLowerCase();
  const type = rawType === 'cycle' || rawType === 'hierarchy' ? rawType : 'flow';
  const title = (diagram.title || 'Visual Concept Map').trim();
  const rootLabel = (diagram.root || title).trim();

  async function handleCopyFlow() {
    const connector = type === 'hierarchy' ? '\n  ├─ ' : ' → ';
    const lines =
      type === 'hierarchy'
        ? [
            rootLabel,
            ...nodes.map((n) => `  ├─ ${n.label}${n.detail ? ` (${n.detail})` : ''}`),
          ].join('\n')
        : `${title}\n${nodes
            .map((n, i) => `${i + 1}. ${n.label}${n.detail ? ` [${n.detail}]` : ''}`)
            .join(connector)}${type === 'cycle' ? ` → (Loops to ${nodes[0].label})` : ''}`;

    try {
      await navigator.clipboard.writeText(lines);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55">
      {/* Diagram Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate font-serif text-[14.5px] font-medium text-[var(--text-primary)]">
            {title}
          </span>
          <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
            {TYPE_LABELS[type]}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopyFlow}
            title={copied ? 'Copied diagram steps' : 'Copy diagram steps'}
            className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[var(--success)]" />
                <span className="text-[var(--success)]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand visual diagram' : 'Collapse visual diagram'}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Diagram Body */}
      {!collapsed && (
        <div className="p-4">
          {type === 'hierarchy' ? (
            <div className="flex flex-col items-center">
              {/* Root Node */}
              <div className="rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-4 py-2 text-center shadow-sm">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                  Core Concept
                </p>
                <p className="mt-0.5 font-serif text-[14.5px] font-semibold text-[var(--text-primary)]">
                  {rootLabel}
                </p>
              </div>

              {/* Vertical stem + horizontal branch rail */}
              <div className="h-4 w-[1.5px] bg-[var(--border-strong)]" />
              <div className="hidden h-[1.5px] w-3/4 bg-[var(--border-strong)] sm:block" />

              {/* Child Nodes Grid */}
              <div
                className={`mt-2 grid w-full grid-cols-1 gap-2.5 sm:mt-3 ${
                  nodes.length === 2
                    ? 'sm:grid-cols-2'
                    : nodes.length === 3
                    ? 'sm:grid-cols-3'
                    : 'sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {nodes.map((node, idx) => (
                  <div
                    key={`${node.label}-${idx}`}
                    className={`rounded-xl border p-3 transition-colors ${
                      node.highlight
                        ? 'border-[var(--accent)]/45 bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono text-[10px] font-semibold ${
                          node.highlight ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="text-[13px] font-semibold leading-snug text-[var(--text-primary)]">
                        {node.label}
                      </p>
                    </div>
                    {node.detail && (
                      <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                        {node.detail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {/* Connected Flow / Cycle Nodes */}
              <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {nodes.map((node, idx) => (
                  <div
                    key={`${node.label}-${idx}`}
                    className="flex flex-col items-center gap-2 sm:flex-row"
                  >
                    <div
                      className={`w-full rounded-xl border px-3.5 py-2.5 sm:w-auto sm:min-w-[140px] sm:max-w-[210px] ${
                        node.highlight
                          ? 'border-[var(--accent)]/45 bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9.5px] font-semibold ${
                            node.highlight
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <p className="text-[12.5px] font-semibold leading-snug text-[var(--text-primary)]">
                          {node.label}
                        </p>
                      </div>
                      {node.detail && (
                        <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                          {node.detail}
                        </p>
                      )}
                    </div>

                    {idx < nodes.length - 1 && (
                      <>
                        <ArrowRight className="hidden h-4 w-4 shrink-0 text-[var(--accent)]/75 sm:block" />
                        <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]/75 sm:hidden" />
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* Cycle Loop-Back Footer */}
              {type === 'cycle' && (
                <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--accent)]/40 bg-[var(--accent-soft)]/60 px-3 py-1.5 text-[11.5px] font-medium text-[var(--accent)]">
                  <RotateCw className="h-3 w-3 shrink-0" />
                  <span>
                    Closed cycle — loops back to Step 1 ({nodes[0].label})
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
