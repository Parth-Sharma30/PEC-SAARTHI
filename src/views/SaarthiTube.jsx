import { useEffect, useMemo, useState } from 'react';
import {
  Youtube,
  Sparkles,
  BookOpen,
  Layers,
  HelpCircle,
  GitBranch,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCw,
  Copy,
  Check,
  BookmarkPlus,
  Loader2,
  Send,
  ChevronLeft,
  ChevronRight,
  Puzzle,
  History,
  FileText,
  ArrowLeft,
  AlertCircle,
  X,
} from 'lucide-react';
import ConceptDiagram from '../components/ConceptDiagram';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  analyzeYoutubeVideo,
  askYoutubeVideo,
  fetchYoutubeHistory,
  saveYoutubeToVault,
} from '../api/client';

// Live-verified educational YouTube lectures mapped across Sem 1–8 & all 8 PEC branches
const VERIFIED_LECTURES = {
  maxwell: {
    label: 'Maxwell Equations',
    videoId: 'rB83DpBJQsE',
    title: "Divergence and curl: The language of Maxwell's equations",
  },
  thevenin: {
    label: "Thevenin's Theorem",
    videoId: 'veAFVTIpKyM',
    title: "Thevenin's Theorem — Network Theory (Neso Academy)",
  },
  pointers: {
    label: 'Pointers & Memory',
    videoId: 'zuegQmMdy8M',
    title: 'Pointers in C / C++ — Complete Course (freeCodeCamp)',
  },
  eigenvalues: {
    label: 'Eigenvalues & Linear Algebra',
    videoId: 'PFDu9oVAE-g',
    title: 'Eigenvectors and eigenvalues — Essence of Linear Algebra',
  },
  fourier: {
    label: 'Fourier Transform',
    videoId: 'spUNpyF58BY',
    title: 'But what is the Fourier Transform? A visual introduction',
  },
  electrochem: {
    label: 'Electrochemistry',
    videoId: 'IV4IUsholjg',
    title: 'Electrochemistry — Crash Course Chemistry',
  },
  diffeq: {
    label: 'Differential Equations',
    videoId: 'gd1FYn86P0c',
    title: 'First Order Linear Differential Equations',
  },
  stressStrain: {
    label: 'Stress & Strain',
    videoId: 'aQf6Q8t1FQE',
    title: 'An Introduction to Stress and Strain (Efficient Engineer)',
  },
  dsa: {
    label: 'Data Structures & Algos',
    videoId: '8hly31xKli0',
    title: 'Algorithms and Data Structures — Full Course (freeCodeCamp)',
  },
  os: {
    label: 'Operating Systems',
    videoId: 'vBURTt97EkA',
    title: 'Introduction to Operating Systems (Neso Academy)',
  },
  dbms: {
    label: 'SQL & Databases',
    videoId: 'HXV3zeQKqGY',
    title: 'SQL Tutorial — Full Database Course (freeCodeCamp)',
  },
  neuralNets: {
    label: 'Neural Networks',
    videoId: 'aircAruvnKk',
    title: 'But what is a neural network? | Deep Learning Ch. 1',
  },
  toc: {
    label: 'Theory of Computation',
    videoId: '58N2N7zJGrQ',
    title: 'Introduction to Theory of Computation (Neso Academy)',
  },
  networks: {
    label: 'Computer Networks',
    videoId: 'VwN91x5i25g',
    title: 'Introduction to Computer Networks (Neso Academy)',
  },
  transformers: {
    label: 'Attention & Transformers',
    videoId: 'eMlx5fFNoYc',
    title: 'Attention in transformers, step-by-step (3Blue1Brown)',
  },
  llms: {
    label: 'Deep Dive into LLMs',
    videoId: '7xTGNNLPyMI',
    title: 'Deep Dive into LLMs like ChatGPT (Andrej Karpathy)',
  },
  signals: {
    label: 'Signals & Systems',
    videoId: 's8rsR_TStaA',
    title: 'Introduction to Signals and Systems (Neso Academy)',
  },
  controls: {
    label: 'Control Systems',
    videoId: 'HcLYoCmWOjI',
    title: 'Introduction to Control Systems (Neso Academy)',
  },
  motors: {
    label: '3-Phase Induction Motors',
    videoId: '59HBoIXzX_c',
    title: 'How Electric Motors Work — 3 Phase AC Induction Motors',
  },
  aerodynamics: {
    label: 'Aerodynamics (MIT)',
    videoId: 'lTmFaYV8joA',
    title: 'Aerodynamics (MIT 16.100) — Lecture 01',
  },
  concrete: {
    label: 'Concrete & Materials (NPTEL)',
    videoId: 'NNlslLBag5U',
    title: 'Cement & Concrete — Basic Construction Materials (NPTEL)',
  },
};

const LECTURE_KEY_BY_CODE = {
  // Sem 1 & Sem 2 (Circuital + Core)
  'PH-101': 'maxwell',
  'ES-2305': 'thevenin',
  'CS-101': 'pointers',
  'MA-101': 'eigenvalues',
  'CH-101': 'electrochem',
  'MA-102': 'diffeq',
  'ES-2306': 'stressStrain',
  'HS-101': 'llms',
  'ES-2302': 'stressStrain',
  // CSE (Sem 3–8)
  'CSN-3001': 'dsa',
  'CSN-3004': 'pointers',
  'AIN-3003': 'neuralNets',
  'AIN-3004': 'eigenvalues',
  'AIN-4001': 'os',
  'AIN-4003': 'dsa',
  'AIN-4004': 'dbms',
  'AIN-4005': 'neuralNets',
  'CSN-5001': 'toc',
  'AIN-5002': 'neuralNets',
  'AIN-5004': 'networks',
  'AIN-5003': 'transformers',
  'AIE-1001': 'dbms',
  'AIE-1004': 'transformers',
  'AIE-1003': 'toc',
  'CSN-6002': 'toc',
  'AIE-1008': 'fourier',
  'AIE-1009': 'transformers',
  'AIE-1006': 'os',
  'AIE-1007': 'networks',
  'AIE-1015': 'llms',
  'CSP-8001': 'transformers',
  'CSN-8002': 'networks',
  'CSN-8003': 'toc',
  // ECE (Sem 3–8)
  'ECN-3001': 'thevenin',
  'ECN-3002': 'signals',
  'ECN-3003': 'toc',
  'ECN-3004': 'maxwell',
  'ECN-4001': 'fourier',
  'ECN-4002': 'os',
  'ECN-4003': 'thevenin',
  'ECN-4004': 'eigenvalues',
  'ECN-5001': 'fourier',
  'ECN-5002': 'thevenin',
  'ECN-5003': 'controls',
  'ECN-5004': 'maxwell',
  'ECN-6001': 'signals',
  'ECN-6002': 'maxwell',
  'ECN-6003': 'os',
  'ECN-6004': 'fourier',
  'ECN-7001': 'networks',
  'ECN-7002': 'controls',
  'ECN-7003': 'maxwell',
  'ECN-7004': 'thevenin',
  'ECN-8001': 'networks',
  'ECN-8002': 'thevenin',
  'ECN-8003': 'signals',
  'ECP-8004': 'llms',
  // EE (Sem 3–8)
  'EEN-3001': 'thevenin',
  'EEN-3002': 'motors',
  'EEN-3003': 'signals',
  'EEN-3004': 'controls',
  'EEN-4001': 'signals',
  'EEN-4002': 'maxwell',
  'EEN-4003': 'motors',
  'EEN-4004': 'os',
  'EEN-5001': 'motors',
  'EEN-5002': 'thevenin',
  'EEN-5003': 'controls',
  'EEN-5004': 'motors',
  'EEN-6001': 'motors',
  'EEN-6002': 'thevenin',
  'EEN-6003': 'fourier',
  'EEN-6004': 'controls',
  'EEN-7001': 'motors',
  'EEN-7002': 'controls',
  'EEN-7003': 'maxwell',
  'EEN-7004': 'thevenin',
  'EEN-8001': 'motors',
  'EEN-8002': 'thevenin',
  'EEN-8003': 'controls',
  'EEP-8004': 'llms',
};

const KEYWORD_LECTURE_RULES = [
  [/llm|language model|gpt/i, 'llms'],
  [/transformer|generative|nlp|natural language/i, 'transformers'],
  [/neural|deep learning|machine learning|artificial intelligence/i, 'neuralNets'],
  [/data struct|algorithm|oop|object oriented/i, 'dsa'],
  [/operating system|microprocessor|architecture/i, 'os'],
  [/database|sql|web tech/i, 'dbms'],
  [/network|wireless|5g|mobile|distributed|cloud/i, 'networks'],
  [/computation|compiler|automata|cyber|crypto/i, 'toc'],
  [/signal|dsp|fourier|vision|image/i, 'fourier'],
  [/control|robotics|automation|avionics|guidance|mechatron|stability/i, 'controls'],
  [/motor|machine|power|drive|grid|ev|electric/i, 'motors'],
  [/aero|flight|propulsion|fluid|cfd|hypersonic|compressible|space|satellite|uav/i, 'aerodynamics'],
  [/concrete|cement|soil|geotech|building|bridge|civil|highway|foundation|earthquake|irrigation|hydrology/i, 'concrete'],
  [/stress|strain|solid|strength|struct|mechanics|vibrat|elastic|fracture|forming|material|metallurg|weld|heat|thermo|manufactur|machin|lean|quality|design|cad|foundry|casting/i, 'stressStrain'],
  [/chem|corros|electro|polymer|battery|bio/i, 'electrochem'],
  [/differential|ode|calculus|probability/i, 'diffeq'],
  [/linear algebra|math|matrix|operations research|simulation/i, 'eigenvalues'],
  [/electromag|maxwell|physics|antenna|microwave|radar|quantum|wave|high voltage/i, 'maxwell'],
  [/circuit|thevenin|analog|vlsi|asic|cmos|electronics|ieee/i, 'thevenin'],
  [/program|python|c\+\+|pointer/i, 'pointers'],
];

const FALLBACK_KEYS = ['maxwell', 'thevenin', 'pointers', 'eigenvalues', 'dsa', 'neuralNets', 'stressStrain', 'controls'];

function pickLectureKeyForSubject(subject, usedIds) {
  const code = subject?.code || '';
  const name = subject?.name || '';
  const candidates = [];

  if (LECTURE_KEY_BY_CODE[code]) {
    candidates.push(LECTURE_KEY_BY_CODE[code]);
  }
  for (const [regex, key] of KEYWORD_LECTURE_RULES) {
    if (regex.test(name) || regex.test(code)) {
      candidates.push(key);
    }
  }
  candidates.push(...FALLBACK_KEYS);

  for (const key of candidates) {
    const item = VERIFIED_LECTURES[key];
    if (item && !usedIds.has(item.videoId)) {
      return item;
    }
  }
  return VERIFIED_LECTURES.maxwell;
}

function buildSemesterSampleLectures(subjects = []) {
  const list = Array.isArray(subjects) && subjects.length > 0
    ? subjects.slice(0, 4)
    : [
        { code: 'PH-101', name: 'Engineering Physics' },
        { code: 'ES-2305', name: 'Intro to Electrical & Electronics Engineering' },
        { code: 'CS-101', name: 'Computer Programming' },
        { code: 'MA-101', name: 'Calculus' },
      ];
  const usedIds = new Set();
  return list.map((sub) => {
    const picked = pickLectureKeyForSubject(sub, usedIds);
    usedIds.add(picked.videoId);
    return {
      label: picked.label,
      subject: sub.code,
      videoId: picked.videoId,
      title: picked.title,
    };
  });
}

function extractVideoId(input = '') {
  const raw = input.trim();
  const match = raw.match(/(?:v=|\/v\/|\/embed\/|\/shorts\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (match) return match[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  return '';
}

function buildEmbedUrl(videoId, startSec = 0) {
  const host = 'https://' + 'www.youtube.com/embed/';
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
  });
  if (startSec > 0) {
    params.set('start', String(Math.floor(startSec)));
    params.set('autoplay', '1');
  }
  return `${host}${videoId}?${params.toString()}`;
}

export default function SaarthiTube() {
  const { profile, subjects, setActiveView, refreshDocuments } = useApp();
  const { showToast } = useToast();

  const sampleLectures = useMemo(() => buildSemesterSampleLectures(subjects), [subjects]);

  const [urlInput, setUrlInput] = useState('');
  const [subjectCode, setSubjectCode] = useState(subjects?.[0]?.code || 'GENERAL');
  const [showTranscriptBox, setShowTranscriptBox] = useState(false);
  const [customTranscript, setCustomTranscript] = useState('');

  useEffect(() => {
    if (subjectCode === 'GENERAL') return;
    const stillExists = (subjects || []).some((s) => s.code === subjectCode);
    if (!stillExists) {
      setSubjectCode(subjects?.[0]?.code || 'GENERAL');
    }
  }, [subjects, subjectCode]);

  const [analyzing, setAnalyzing] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState('');
  const [pack, setPack] = useState(null);

  useEffect(() => {
    if (!analyzing) {
      setLoadingStage(0);
      return undefined;
    }
    const timers = [
      setTimeout(() => setLoadingStage(1), 1200),
      setTimeout(() => setLoadingStage(2), 2800),
      setTimeout(() => setLoadingStage(3), 4800),
    ];
    return () => timers.forEach(clearTimeout);
  }, [analyzing]);

  const [activeTab, setActiveTab] = useState('notes');
  const [seekSeconds, setSeekSeconds] = useState(0);
  const [embedNonce, setEmbedNonce] = useState(0);

  // Flashcards state
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState({});

  // Ask-the-Video Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Sync to Vault + Copy + Extension modal + History
  const [savingVault, setSavingVault] = useState(false);
  const [savedVaultMsg, setSavedVaultMsg] = useState('');
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [showExtModal, setShowExtModal] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchYoutubeHistory(10)
      .then((rows) => {
        if (Array.isArray(rows)) setHistory(rows);
      })
      .catch(() => {});
  }, []);

  const activeVideoId = pack?.videoId || extractVideoId(urlInput);

  const notesSummaryText = useMemo(() => {
    if (!pack) return '';
    const lines = [pack.tldr || ''];
    for (const sec of pack.shortNotes || []) {
      lines.push(`[${sec.timestamp}] ${sec.heading}: ${(sec.bullets || []).join(' ')}`);
    }
    return lines.join('\n');
  }, [pack]);

  function jumpToSeconds(secs) {
    setSeekSeconds(Math.max(0, Number(secs) || 0));
    setEmbedNonce((n) => n + 1);
  }

  async function runAnalyze(targetUrl = urlInput, targetSubject = subjectCode) {
    const cleanUrl = (targetUrl || '').trim();
    if (!extractVideoId(cleanUrl)) {
      setError('Please paste a valid YouTube video URL or 11-character video ID.');
      return;
    }
    setError('');
    setSavedVaultMsg('');
    setAnalyzing(true);
    try {
      const res = await analyzeYoutubeVideo({
        url: cleanUrl,
        transcript: customTranscript.trim(),
        subjectCode: targetSubject || 'GENERAL',
        studentYear: profile.year || '1st Year',
        studentBranch: profile.branch || 'CSE',
      });
      setPack(res);
      setActiveTab('notes');
      setSeekSeconds(0);
      setEmbedNonce((n) => n + 1);
      setCardIdx(0);
      setCardFlipped(false);
      setSelectedAnswers({});
      setChatMessages([
        {
          role: 'ai',
          text: `Loaded "${res.title}". Ask me anything about this lecture — derivations, intuition, or what a timestamp means!`,
        },
      ]);
      fetchYoutubeHistory(10)
        .then((rows) => Array.isArray(rows) && setHistory(rows))
        .catch(() => {});
    } catch (err) {
      setError(err?.message || 'Could not analyze this YouTube video right now.');
    } finally {
      setAnalyzing(false);
    }
  }

  function loadHistoryItem(item) {
    if (!item?.summary) return;
    setUrlInput(item.videoUrl || item.videoId || '');
    setSubjectCode(item.subjectCode || 'GENERAL');
    setPack(item.summary);
    setActiveTab('notes');
    setSeekSeconds(0);
    setEmbedNonce((n) => n + 1);
    setCardIdx(0);
    setCardFlipped(false);
    setSelectedAnswers({});
    setSavedVaultMsg('');
    setChatMessages([
      {
        role: 'ai',
        text: `Loaded saved study pack for "${item.title}". Ask any follow-up question!`,
      },
    ]);
  }

  async function handleAskVideo(e) {
    e.preventDefault();
    const q = chatInput.trim();
    if (!q || !pack || chatLoading) return;
    setChatMessages((prev) => [...prev, { role: 'user', text: q }]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await askYoutubeVideo({
        videoId: pack.videoId,
        title: pack.title,
        question: q,
        notesSummary: notesSummaryText,
        transcriptSnippet: pack.transcriptPreview || '',
        currentSeconds: seekSeconds,
        studentYear: profile.year || '1st Year',
        studentBranch: profile.branch || 'CSE',
      });
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: res.answer || 'No response received.',
          takeaway: res.keyTakeaway || '',
          timestamp: res.suggestedTimestamp || '',
        },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'ai', text: err?.message || 'Could not reach AI right now. Try again.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleSyncToVault() {
    if (!pack || savingVault) return;
    setSavingVault(true);
    setSavedVaultMsg('');
    try {
      const targetSub =
        subjectCode && subjectCode !== 'GENERAL'
          ? subjectCode
          : subjects?.[0]?.code || 'PH-101';
      await saveYoutubeToVault({
        videoId: pack.videoId,
        title: pack.title,
        channel: pack.channel || 'YouTube',
        subjectCode: targetSub,
        tldr: pack.tldr || '',
        shortNotes: pack.shortNotes || [],
        keyFormulas: pack.keyFormulas || [],
        examTips: pack.examTips || [],
      });
      setSavedVaultMsg(`Synced to PEC-SAARTHI Vault (${targetSub})`);
      showToast(`Synced lecture notes to PEC-SAARTHI Vault (${targetSub})`, 'success');
      if (typeof refreshDocuments === 'function') {
        refreshDocuments().catch(() => {});
      }
    } catch (err) {
      setError(err?.message || 'Could not save notes to PEC-SAARTHI Vault.');
    } finally {
      setSavingVault(false);
    }
  }

  function handleCopyNotes() {
    if (!pack) return;
    const md = [
      `# ${pack.title}`,
      `Channel: ${pack.channel}`,
      '',
      `## TL;DR`,
      pack.tldr,
      '',
      `## Timestamped Short Notes`,
      ...(pack.shortNotes || []).flatMap((s) => [
        `### [${s.timestamp}] ${s.heading}`,
        ...(s.bullets || []).map((b) => `- ${b}`),
        '',
      ]),
      ...(pack.keyFormulas?.length
        ? [
            `## Key Formulas`,
            ...pack.keyFormulas.map((f) => `- **${f.name}**: \`${f.formula}\` — ${f.note}`),
          ]
        : []),
    ].join('\n');
    navigator.clipboard?.writeText(md).then(() => {
      setCopiedNotes(true);
      showToast('Copied Markdown study notes to clipboard', 'success');
      setTimeout(() => setCopiedNotes(false), 2000);
    });
  }

  const quizScore = useMemo(() => {
    if (!pack?.quiz?.length) return { answered: 0, correct: 0 };
    let answered = 0;
    let correct = 0;
    pack.quiz.forEach((q, idx) => {
      if (selectedAnswers[idx] !== undefined) {
        answered += 1;
        if (selectedAnswers[idx] === q.correctIndex) correct += 1;
      }
    });
    return { answered, correct };
  }, [pack, selectedAnswers]);

  const TABS = [
    { id: 'notes', label: 'Notes', icon: BookOpen, count: pack?.shortNotes?.length || 0 },
    { id: 'flashcards', label: 'Flashcards', icon: Layers, count: pack?.flashcards?.length || 0 },
    { id: 'quiz', label: 'Quiz', icon: HelpCircle, count: pack?.quiz?.length || 0 },
    { id: 'diagram', label: 'Diagram', icon: GitBranch },
    { id: 'chat', label: 'Ask Video', icon: MessageSquare },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 sm:px-6">
      {/* SAARTHI TUBE Header Banner */}
      <div className="saarthi-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C81E3A] text-white shadow-sm">
            <Youtube className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
                SAARTHI TUBE
              </h1>
              <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-red-600 dark:text-red-400">
                COMPANION APP
              </span>
            </div>
            <p className="text-[12.5px] text-[var(--text-muted)]">
              Watch any YouTube lecture → get timestamped short notes, flashcards, quiz, Mermaid diagram &amp; 1-click sync to PEC-SAARTHI.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowExtModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)]"
          >
            <Puzzle className="h-3.5 w-3.5 text-[var(--accent)]" />
            Chrome Side Panel Extension
          </button>
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to PEC-SAARTHI
          </button>
        </div>
      </div>

      {/* URL Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalyze();
        }}
        className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 shadow-sm"
      >
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C81E3A]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste any YouTube lecture URL (youtube.com/watch?v=... or youtu.be/...)"
              className="w-full min-w-[200px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-3.5 text-[13.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[#C81E3A]"
            />
          </div>

          <select
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value)}
            aria-label="Link to PEC Subject"
            className="w-full shrink-0 truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[12.5px] font-medium text-[var(--text-primary)] outline-none focus:border-[#C81E3A] md:w-48"
          >
            <option value="GENERAL">General / Any Subject</option>
            {(subjects || []).map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C81E3A] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#A8162F] disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building Study Pack...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Notes &amp; Kit
              </>
            )}
          </button>
        </div>

        {/* Sample lectures + optional transcript toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11.5px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--text-muted)]">
              Try a {profile?.semester || 'Sem 1'} lecture:
            </span>
            {sampleLectures.map((sample) => (
              <button
                key={`${sample.subject}-${sample.videoId}`}
                type="button"
                onClick={() => {
                  const full = 'https://' + 'www.youtube.com/watch?v=' + sample.videoId;
                  setUrlInput(full);
                  setSubjectCode(sample.subject);
                  runAnalyze(full, sample.subject);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-2.5 py-1 text-[var(--text-secondary)] transition-colors hover:border-red-500/40 hover:text-[var(--text-primary)]"
              >
                {sample.label} ({sample.subject})
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowTranscriptBox((v) => !v)}
            className="inline-flex items-center gap-1 text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
          >
            <FileText className="h-3.5 w-3.5" />
            {showTranscriptBox ? 'Hide custom transcript' : 'Paste transcript manually (optional)'}
          </button>
        </div>

        {showTranscriptBox && (
          <textarea
            rows={3}
            value={customTranscript}
            onChange={(e) => setCustomTranscript(e.target.value)}
            placeholder="Optional: paste YouTube transcript here if the video has captions restricted..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[12.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-red-500"
          />
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-600 dark:text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Main Split-Screen Studio: Left Video Player | Right Live AI Companion */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANE: Video Player + Sync Controls + Saved History */}
        <div className="space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
            {activeVideoId ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  key={`${activeVideoId}-${embedNonce}`}
                  src={buildEmbedUrl(activeVideoId, seekSeconds)}
                  title={pack?.title || 'SAARTHI TUBE Player'}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[var(--bg-sidebar)]/70 p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
                  <Youtube className="h-7 w-7" />
                </div>
                <div className="max-w-md space-y-1">
                  <p className="font-serif text-[18px] font-medium text-[var(--text-primary)]">
                    Paste any YouTube lecture to launch SAARTHI TUBE
                  </p>
                  <p className="text-[12.5px] text-[var(--text-muted)]">
                    Watch on the left while AI builds timestamped short notes, flashcards, MCQs, and a Mermaid concept diagram on the right.
                  </p>
                </div>
              </div>
            )}

            {pack && (
              <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
                <div className="flex flex-col gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-serif text-[17px] font-semibold leading-snug text-[var(--text-primary)]">
                      {pack.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--text-muted)]">
                      <span>{pack.channel}</span>
                      <span>·</span>
                      <span
                        className={
                          pack.transcriptUsed
                            ? 'font-medium text-emerald-600 dark:text-emerald-400'
                            : 'text-[var(--text-muted)]'
                        }
                      >
                        {pack.transcriptUsed ? 'Transcript Grounded' : 'Topic-Guided Study Pack'}
                      </span>
                      {pack.cached ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          ⚡ Instant DB Cache · 0 tokens
                        </span>
                      ) : pack.estimatedTokens > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-sidebar)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                          ~{(pack.estimatedTokens / 1000).toFixed(1)}k tokens · Gemini Flash
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyNotes}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {copiedNotes ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy MD
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleSyncToVault}
                      disabled={savingVault}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                    >
                      {savingVault ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      Sync to PEC-SAARTHI Vault
                    </button>
                  </div>
                </div>

                {savedVaultMsg && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-700 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      {savedVaultMsg} — now searchable in AI Study Room!
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveView('sources')}
                      className="font-semibold underline"
                    >
                      Open Vault
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Saved SAARTHI TUBE History (persisted in Neon PostgreSQL) */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm">
              <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)]">
                <History className="h-4 w-4 text-[var(--accent)]" />
                Recent SAARTHI TUBE Study Packs (Cloud Synced)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {history.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadHistoryItem(item)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                      pack?.videoId === item.videoId
                        ? 'border-red-500/50 bg-red-500/5'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                      <Youtube className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {item.channel} · {item.subjectCode}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Side Companion Panel (Notes | Flashcards | Quiz | Diagram | Ask Video) */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm lg:col-span-5 lg:max-h-[760px]">
          {/* Companion Tabs */}
          <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/70 p-2">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                  {typeof t.count === 'number' && t.count > 0 && (
                    <span className="rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.2 text-[10px] text-[var(--text-muted)]">
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Companion Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {!pack && !analyzing && (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 text-center text-[var(--text-muted)]">
                <Sparkles className="h-7 w-7 text-[var(--accent)] opacity-75" />
                <p className="text-[13.5px] font-medium text-[var(--text-secondary)]">
                  Your live YouTube Study Companion awaits
                </p>
                <p className="max-w-xs text-[12px]">
                  Paste a video URL above or pick a sample lecture to generate timestamped notes, flashcards, MCQs, and diagrams.
                </p>
              </div>
            )}

            {analyzing && (
              <div className="space-y-4 py-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5">
                  <div className="mb-2.5 flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#C81E3A]" />
                    <span>Building your SAARTHI TUBE Study Kit</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      'Fetching YouTube captions & lecture timestamps',
                      'Structuring exam-focused short notes & key formulas',
                      'Generating flip flashcards, 5-MCQ quiz & Mermaid map',
                      'Finalizing interactive companion workspace',
                    ].map((stepLabel, idx) => {
                      const done = loadingStage > idx;
                      const active = loadingStage === idx;
                      return (
                        <div
                          key={stepLabel}
                          className={`flex items-center gap-2 text-[12px] transition-opacity ${
                            done || active ? 'opacity-100' : 'opacity-45'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                              done
                                ? 'bg-[var(--success)] text-white'
                                : active
                                ? 'border border-[#C81E3A] bg-[#C81E3A]/15 text-[#C81E3A]'
                                : 'border border-[var(--border-strong)]'
                            }`}
                          >
                            {done ? '✓' : idx + 1}
                          </span>
                          <span className={active ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}>
                            {stepLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Shimmer Preview Cards */}
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="space-y-2 rounded-xl border border-[var(--border-subtle)] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="animate-shimmer h-3.5 w-2/5 rounded-md" />
                        <div className="animate-shimmer h-5 w-12 rounded-md" />
                      </div>
                      <div className="animate-shimmer h-2.5 w-full rounded-md" />
                      <div className="animate-shimmer h-2.5 w-4/5 rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 1: TIMESTAMPED SHORT NOTES */}
            {pack && !analyzing && activeTab === 'notes' && (
              <div className="space-y-4">
                {pack.tldr && (
                  <div className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 p-3">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                      TL;DR Summary
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-primary)]">
                      {pack.tldr}
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {(pack.shortNotes || []).map((sec, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                          {sec.heading}
                        </h3>
                        <button
                          type="button"
                          onClick={() => jumpToSeconds(sec.seconds)}
                          title="Jump video to this timestamp"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white dark:text-red-400"
                        >
                          <Clock className="h-3 w-3" />
                          {sec.timestamp}
                        </button>
                      </div>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                        {(sec.bullets || []).map((b, bi) => (
                          <li key={bi} className="flex gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {pack.keyFormulas?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Key Formulas &amp; Rules
                    </p>
                    {pack.keyFormulas.map((f, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2.5"
                      >
                        <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                          {f.name}
                        </div>
                        <div className="mt-1 font-mono text-[12.5px] text-[var(--accent)]">
                          {f.formula}
                        </div>
                        {f.note && (
                          <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                            {f.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {pack.examTips?.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      PEC Exam Tips
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12.5px] text-[var(--text-primary)]">
                      {pack.examTips.map((tip, i) => (
                        <li key={i}>• {tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: INTERACTIVE FLASHCARDS */}
            {pack && !analyzing && activeTab === 'flashcards' && (
              <div className="space-y-4">
                {pack.flashcards?.length ? (
                  <>
                    <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
                      <span>
                        Card {cardIdx + 1} of {pack.flashcards.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => jumpToSeconds(pack.flashcards[cardIdx]?.seconds || 0)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-600 dark:text-red-400"
                      >
                        <Clock className="h-3 w-3" />
                        {pack.flashcards[cardIdx]?.timestamp || '00:00'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCardFlipped((f) => !f)}
                      className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center transition-all hover:border-[var(--accent)]"
                    >
                      <span className="mb-3 rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {cardFlipped ? 'Answer' : 'Question · Click to flip'}
                      </span>
                      <p className="text-[15px] font-medium leading-relaxed text-[var(--text-primary)]">
                        {cardFlipped
                          ? pack.flashcards[cardIdx]?.back
                          : pack.flashcards[cardIdx]?.front}
                      </p>
                    </button>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCardIdx((i) => (i > 0 ? i - 1 : pack.flashcards.length - 1));
                          setCardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardFlipped((f) => !f)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--accent)]"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Flip Card
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCardIdx((i) => (i + 1) % pack.flashcards.length);
                          setCardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-center text-[13px] text-[var(--text-muted)]">
                    No flashcards generated for this video.
                  </p>
                )}
              </div>
            )}

            {/* TAB 3: VIDEO QUIZ */}
            {pack && !analyzing && activeTab === 'quiz' && (
              <div className="space-y-4">
                {pack.quiz?.length ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-2 text-[12px]">
                      <span className="font-medium text-[var(--text-secondary)]">
                        Video Self-Check Quiz
                      </span>
                      <span className="font-mono font-semibold text-[var(--accent)]">
                        Score: {quizScore.correct} / {pack.quiz.length}
                      </span>
                    </div>

                    {pack.quiz.map((q, qi) => {
                      const picked = selectedAnswers[qi];
                      const isAnswered = picked !== undefined;
                      return (
                        <div
                          key={qi}
                          className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                              Q{qi + 1}. {q.question}
                            </p>
                            <button
                              type="button"
                              onClick={() => jumpToSeconds(q.seconds)}
                              className="shrink-0 rounded-md bg-red-500/10 px-1.5 py-0.5 font-mono text-[10.5px] text-red-600 dark:text-red-400"
                            >
                              {q.timestamp}
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {q.options.map((opt, oi) => {
                              const isSelected = picked === oi;
                              const isCorrect = oi === q.correctIndex;
                              let cls =
                                'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)]/50';
                              if (isAnswered) {
                                if (isCorrect) {
                                  cls =
                                    'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
                                } else if (isSelected && !isCorrect) {
                                  cls =
                                    'border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300';
                                }
                              }
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  disabled={isAnswered}
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({ ...prev, [qi]: oi }))
                                  }
                                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors ${cls}`}
                                >
                                  <span>{opt}</span>
                                  {isAnswered && isCorrect && (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                                  )}
                                  {isAnswered && isSelected && !isCorrect && (
                                    <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {isAnswered && q.explanation && (
                            <p className="rounded-lg bg-[var(--bg-sidebar)] p-2 text-[12px] text-[var(--text-secondary)]">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </>
                ) : (
                  <p className="text-center text-[13px] text-[var(--text-muted)]">
                    No quiz generated for this video.
                  </p>
                )}
              </div>
            )}

            {/* TAB 4: MERMAID CONCEPT DIAGRAM */}
            {pack && !analyzing && activeTab === 'diagram' && (
              <div>
                {pack.diagram ? (
                  <ConceptDiagram diagram={pack.diagram} />
                ) : (
                  <p className="py-10 text-center text-[13px] text-[var(--text-muted)]">
                    No concept diagram generated for this video.
                  </p>
                )}
              </div>
            )}

            {/* TAB 5: ASK-THE-VIDEO CHAT */}
            {pack && !analyzing && activeTab === 'chat' && (
              <div className="flex h-full min-h-[420px] flex-col">
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {chatMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl p-3 text-[12.5px] leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-8 bg-[var(--accent)] text-white'
                          : 'mr-4 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      {m.takeaway && (
                        <p className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[11.5px] font-medium text-[var(--accent)]">
                          Takeaway: {m.takeaway}
                        </p>
                      )}
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[12px] text-[var(--text-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Thinking about this video...
                    </div>
                  )}
                </div>

                <form onSubmit={handleAskVideo} className="mt-3 flex gap-2 pt-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask anything about this lecture..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[12.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-red-500"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="inline-flex items-center justify-center rounded-xl bg-red-600 px-3.5 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chrome Side Panel Extension Modal */}
      {showExtModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowExtModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white">
                  <Puzzle className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-serif text-[17px] font-semibold text-[var(--text-primary)]">
                    SAARTHI TUBE Chrome Side Panel
                  </h3>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Always docked beside YouTube in Chrome (Manifest V3)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExtModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-[12.5px] text-[var(--text-secondary)]">
              <li>
                <strong className="text-[var(--text-primary)]">1.</strong> Open{' '}
                <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11.5px]">
                  chrome://extensions
                </code>{' '}
                in Chrome and turn on <strong>Developer mode</strong>.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">2.</strong> Click{' '}
                <strong>Load unpacked</strong> and select the{' '}
                <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11.5px]">
                  extension/
                </code>{' '}
                folder from this repository.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">3.</strong> Open any YouTube lecture and click the{' '}
                <strong>SAARTHI TUBE</strong> icon — it docks on the right side, auto-reads captions directly from your browser, jumps timestamps on click, and syncs notes to PEC-SAARTHI!
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowExtModal(false)}
              className="mt-5 w-full rounded-xl bg-[var(--accent)] py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
