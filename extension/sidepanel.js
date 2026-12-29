const API_BASE = 'https://pec-saarthi-api.onrender.com';
const MAIN_APP_URL = 'https://' + 'pec-saarthi.onrender.com';

let currentPack = null;
let activeTab = 'notes';
let cardIdx = 0;
let cardFlipped = false;
let quizAnswers = {};
let chatMessages = [];
let activeTabId = null;

const urlInput = document.getElementById('urlInput');
const detectedTitle = document.getElementById('detectedTitle');
const btnDetect = document.getElementById('btnDetect');
const btnAnalyze = document.getElementById('btnAnalyze');
const btnOpenMain = document.getElementById('btnOpenMain');
const btnSyncVault = document.getElementById('btnSyncVault');
const errorBox = document.getElementById('errorBox');
const syncBar = document.getElementById('syncBar');
const groundingBadge = document.getElementById('groundingBadge');
const syncMsg = document.getElementById('syncMsg');
const contentEl = document.getElementById('content');
const chatFooter = document.getElementById('chatFooter');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

function showError(msg) {
  if (!msg) {
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    return;
  }
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function detectActiveYouTubeTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    activeTabId = tab.id;
    const tabUrl = tab.url || '';
    if (tabUrl.includes('youtube.com/watch') || tabUrl.includes('youtu.be/')) {
      urlInput.value = tabUrl;
      detectedTitle.textContent = (tab.title || 'YouTube Video').replace(/\s*-\s*YouTube$/, '');
    } else {
      detectedTitle.textContent = 'Open a YouTube lecture or paste a URL below';
    }
  } catch (err) {
    detectedTitle.textContent = 'Paste a YouTube lecture URL below';
  }
}

async function extractBrowserTranscript(tabId) {
  if (!tabId) return '';
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: async () => {
        try {
          const scripts = Array.from(document.querySelectorAll('script'));
          let tracks = null;
          for (const s of scripts) {
            const txt = s.textContent || '';
            const idx = txt.indexOf('"captionTracks":');
            if (idx !== -1) {
              const slice = txt.slice(idx + '"captionTracks":'.length);
              const end = slice.indexOf(']');
              if (end !== -1) {
                tracks = JSON.parse(slice.slice(0, end + 1));
                break;
              }
            }
          }
          if (!tracks || !tracks.length) return '';
          const preferred =
            tracks.find((t) => (t.languageCode || '').startsWith('en')) || tracks[0];
          if (!preferred?.baseUrl) return '';
          const resp = await fetch(preferred.baseUrl + '&fmt=json3');
          const json = await resp.json();
          const lines = [];
          for (const ev of json.events || []) {
            if (!ev.segs) continue;
            const sec = Math.floor((ev.tStartMs || 0) / 1000);
            const m = String(Math.floor(sec / 60)).padStart(2, '0');
            const s = String(sec % 60).padStart(2, '0');
            const text = ev.segs.map((g) => g.utf8 || '').join('').replace(/\s+/g, ' ').trim();
            if (text) lines.push(`[${m}:${s}] ${text}`);
          }
          return lines.join('\n').slice(0, 24000);
        } catch {
          return '';
        }
      },
    });
    return results?.[0]?.result || '';
  } catch {
    return '';
  }
}

async function seekActiveVideo(seconds) {
  if (!activeTabId) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: activeTabId },
      args: [Math.max(0, Number(seconds) || 0)],
      func: (sec) => {
        const video = document.querySelector('video');
        if (video) {
          video.currentTime = sec;
          video.play().catch(() => {});
        }
      },
    });
  } catch {
    // Ignore if active tab is not YouTube
  }
}

async function analyzeCurrentVideo() {
  const url = urlInput.value.trim();
  if (!url) {
    showError('Paste a YouTube lecture URL or open a YouTube video tab.');
    return;
  }
  showError('');
  syncMsg.classList.add('hidden');
  btnAnalyze.disabled = true;
  btnAnalyze.textContent = 'Analyzing...';
  contentEl.innerHTML =
    '<div class="empty-state"><p><strong>Building your study pack...</strong></p><p>Extracting transcript, short notes, flashcards &amp; quiz.</p></div>';

  try {
    const browserTranscript = await extractBrowserTranscript(activeTabId);
    const resp = await fetch(`${API_BASE}/api/youtube/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        transcript: browserTranscript,
        subjectCode: 'GENERAL',
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.detail || `HTTP ${resp.status}`);
    currentPack = data;
    cardIdx = 0;
    cardFlipped = false;
    quizAnswers = {};
    chatMessages = [
      {
        role: 'ai',
        text: `Ready for "${data.title}". Ask anything about this lecture!`,
      },
    ];
    const baseLabel = data.transcriptUsed
      ? 'Transcript Grounded'
      : 'Topic-Guided Pack';
    const usageSuffix = data.cached
      ? ' · ⚡ DB Cache (0 tokens)'
      : data.estimatedTokens > 0
        ? ` · ~${(data.estimatedTokens / 1000).toFixed(1)}k tokens`
        : '';
    groundingBadge.textContent = `${baseLabel}${usageSuffix}`;
    syncBar.classList.remove('hidden');
    renderActiveTab();
  } catch (err) {
    showError(err?.message || 'Could not reach SAARTHI TUBE backend.');
    contentEl.innerHTML =
      '<div class="empty-state"><p>Could not analyze video. Please try again.</p></div>';
  } finally {
    btnAnalyze.disabled = false;
    btnAnalyze.textContent = 'Generate';
  }
}

function renderActiveTab() {
  chatFooter.classList.toggle('hidden', activeTab !== 'chat' || !currentPack);
  if (!currentPack) return;

  if (activeTab === 'notes') {
    const tldrHtml = currentPack.tldr
      ? `<div class="card"><div class="card-title">TL;DR</div><p style="margin:4px 0 0;color:#d6d2c9;line-height:1.45;">${escapeHtml(currentPack.tldr)}</p></div>`
      : '';
    const notesHtml = (currentPack.shortNotes || [])
      .map(
        (sec) => `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${escapeHtml(sec.heading)}</span>
            <button class="ts-btn" data-seek="${sec.seconds || 0}">${escapeHtml(sec.timestamp || '00:00')}</button>
          </div>
          <ul class="bullets">
            ${(sec.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        </div>`
      )
      .join('');
    contentEl.innerHTML = tldrHtml + notesHtml;
    contentEl.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.addEventListener('click', () => seekActiveVideo(btn.dataset.seek));
    });
    return;
  }

  if (activeTab === 'flashcards') {
    const cards = currentPack.flashcards || [];
    if (!cards.length) {
      contentEl.innerHTML = '<div class="empty-state">No flashcards available.</div>';
      return;
    }
    const card = cards[cardIdx];
    contentEl.innerHTML = `
      <div class="card-head">
        <span style="color:var(--muted);font-size:11.5px;">Card ${cardIdx + 1} / ${cards.length}</span>
        <button class="ts-btn" data-seek="${card.seconds || 0}">${escapeHtml(card.timestamp || '00:00')}</button>
      </div>
      <div id="fcBox" class="flashcard">
        <div class="flashcard-label">${cardFlipped ? 'Answer' : 'Question · Click to flip'}</div>
        <div>${escapeHtml(cardFlipped ? card.back : card.front)}</div>
      </div>
      <div class="flashcard-nav">
        <button id="fcPrev" class="btn-ghost">← Prev</button>
        <button id="fcNext" class="btn-ghost">Next →</button>
      </div>
    `;
    contentEl.querySelector('.ts-btn')?.addEventListener('click', (e) => seekActiveVideo(e.target.dataset.seek));
    document.getElementById('fcBox')?.addEventListener('click', () => {
      cardFlipped = !cardFlipped;
      renderActiveTab();
    });
    document.getElementById('fcPrev')?.addEventListener('click', () => {
      cardIdx = cardIdx > 0 ? cardIdx - 1 : cards.length - 1;
      cardFlipped = false;
      renderActiveTab();
    });
    document.getElementById('fcNext')?.addEventListener('click', () => {
      cardIdx = (cardIdx + 1) % cards.length;
      cardFlipped = false;
      renderActiveTab();
    });
    return;
  }

  if (activeTab === 'quiz') {
    const qs = currentPack.quiz || [];
    if (!qs.length) {
      contentEl.innerHTML = '<div class="empty-state">No quiz available.</div>';
      return;
    }
    contentEl.innerHTML = qs
      .map((q, qi) => {
        const picked = quizAnswers[qi];
        const answered = picked !== undefined;
        return `
          <div class="card">
            <div class="card-head">
              <span class="card-title">Q${qi + 1}. ${escapeHtml(q.question)}</span>
              <button class="ts-btn" data-seek="${q.seconds || 0}">${escapeHtml(q.timestamp || '00:00')}</button>
            </div>
            ${q.options
              .map((opt, oi) => {
                let cls = 'quiz-opt';
                if (answered) {
                  if (oi === q.correctIndex) cls += ' correct';
                  else if (oi === picked) cls += ' wrong';
                }
                return `<button class="${cls}" data-q="${qi}" data-o="${oi}" ${answered ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
              })
              .join('')}
            ${answered && q.explanation ? `<p style="margin:8px 0 0;font-size:11.5px;color:var(--muted);">${escapeHtml(q.explanation)}</p>` : ''}
          </div>
        `;
      })
      .join('');
    contentEl.querySelectorAll('.ts-btn').forEach((btn) => {
      btn.addEventListener('click', () => seekActiveVideo(btn.dataset.seek));
    });
    contentEl.querySelectorAll('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizAnswers[Number(btn.dataset.q)] = Number(btn.dataset.o);
        renderActiveTab();
      });
    });
    return;
  }

  if (activeTab === 'chat') {
    contentEl.innerHTML = chatMessages
      .map((m) => `<div class="chat-msg ${m.role}">${escapeHtml(m.text)}</div>`)
      .join('');
    contentEl.scrollTop = contentEl.scrollHeight;
  }
}

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    renderActiveTab();
  });
});

btnDetect.addEventListener('click', detectActiveYouTubeTab);
btnAnalyze.addEventListener('click', analyzeCurrentVideo);
btnOpenMain.addEventListener('click', () => chrome.tabs.create({ url: MAIN_APP_URL }));

btnSyncVault.addEventListener('click', async () => {
  if (!currentPack) return;
  btnSyncVault.disabled = true;
  btnSyncVault.textContent = 'Syncing...';
  try {
    const resp = await fetch(`${API_BASE}/api/youtube/save-to-vault`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId: currentPack.videoId,
        title: currentPack.title,
        channel: currentPack.channel || 'YouTube',
        subjectCode: 'PH-101',
        tldr: currentPack.tldr || '',
        shortNotes: currentPack.shortNotes || [],
        keyFormulas: currentPack.keyFormulas || [],
        examTips: currentPack.examTips || [],
      }),
    });
    if (!resp.ok) throw new Error('Sync failed');
    syncMsg.textContent = 'Synced to PEC-SAARTHI RAG Vault!';
    syncMsg.classList.remove('hidden');
  } catch {
    showError('Could not sync notes to PEC-SAARTHI Vault.');
  } finally {
    btnSyncVault.disabled = false;
    btnSyncVault.textContent = 'Save to PEC-SAARTHI';
  }
});

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = chatInput.value.trim();
  if (!q || !currentPack) return;
  chatMessages.push({ role: 'user', text: q });
  chatInput.value = '';
  renderActiveTab();
  try {
    const resp = await fetch(`${API_BASE}/api/youtube/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId: currentPack.videoId,
        title: currentPack.title,
        question: q,
        notesSummary: currentPack.tldr || '',
        transcriptSnippet: currentPack.transcriptPreview || '',
      }),
    });
    const data = await resp.json();
    chatMessages.push({ role: 'ai', text: data.answer || 'No reply.' });
  } catch {
    chatMessages.push({ role: 'ai', text: 'Could not reach AI right now.' });
  }
  renderActiveTab();
});

chrome.tabs.onActivated.addListener(() => {
  detectActiveYouTubeTab();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) {
    detectActiveYouTubeTab();
  }
});

detectActiveYouTubeTab();
