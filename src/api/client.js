const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const API_BASE = rawApiUrl.replace(/\/+$/, '');
export const WS_BASE = API_BASE.replace(/^http/i, 'ws');

async function requestJson(path, options = {}, timeoutMs = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody?.detail) detail = errBody.detail;
      } catch {
        // Keep status message
      }
      throw new Error(detail);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function checkHealth() {
  return requestJson('/api/health', { method: 'GET' }, 3500);
}

export function fetchDocuments(subjectCode = '') {
  const qs = subjectCode ? `?subject_code=${encodeURIComponent(subjectCode)}` : '';
  return requestJson(`/api/documents${qs}`, { method: 'GET' }, 6000);
}

export function uploadDocument(file, subjectCode = 'PH-101') {
  const form = new FormData();
  form.append('file', file);
  form.append('subject_code', subjectCode);
  return requestJson('/api/documents/upload', { method: 'POST', body: form }, 30000);
}

export function toggleDocument(docId) {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}/toggle`, {
    method: 'PATCH',
  }, 6000);
}

export function deleteDocument(docId) {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}`, {
    method: 'DELETE',
  }, 6000);
}

export function fetchRooms() {
  return requestJson('/api/rooms', { method: 'GET' }, 6000);
}

export function createRoom({ code, name, subjectCode }) {
  return requestJson('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name, subjectCode }),
  }, 6000);
}

export function aiExplain({ subjectCode, topic = '', query, imageFile = null, history = [] }) {
  const form = new FormData();
  form.append('subject_code', subjectCode || 'PH-101');
  form.append('topic', topic || '');
  form.append('query', query || topic || 'Explain this topic');
  form.append('history', JSON.stringify(Array.isArray(history) ? history.slice(-12) : []));
  if (imageFile) {
    form.append('image', imageFile);
  }
  return requestJson('/api/ai/explain', { method: 'POST', body: form }, 35000);
}

export function aiQuiz({ subjectCode, topic = '', count = 5 }) {
  return requestJson('/api/ai/quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject_code: subjectCode, topic, count }),
  }, 35000);
}

export function aiFlashcards({ subjectCode, topic = '', count = 5 }) {
  return requestJson('/api/ai/flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject_code: subjectCode, topic, count }),
  }, 35000);
}

export function aiCheatSheet({ subjectCode, topic = '' }) {
  return requestJson('/api/ai/cheatsheet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject_code: subjectCode, topic }),
  }, 35000);
}

export function aiSolveBoard({ subjectCode, roomName, imageDataUrl, question = '' }) {
  return requestJson('/api/ai/solve-board', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject_code: subjectCode,
      room_name: roomName,
      image_data_url: imageDataUrl,
      question,
    }),
  }, 35000);
}

export function aiRoomSummary({ roomCode, subjectCode, file = null }) {
  const form = new FormData();
  form.append('room_code', roomCode);
  form.append('subject_code', subjectCode);
  if (file) {
    form.append('file', file);
  }
  return requestJson('/api/ai/room-summary', { method: 'POST', body: form }, 35000);
}

export function aiTimetable({
  subjects = [],
  exams = [],
  targetCgpa = 9.0,
  dailyHours = 4,
  completedTitles = [],
}) {
  return requestJson(
    '/api/ai/timetable',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjects,
        exams,
        target_cgpa: Number(targetCgpa) || 9.0,
        daily_hours: Number(dailyHours) || 4.0,
        completed_titles: Array.isArray(completedTitles) ? completedTitles : [],
      }),
    },
    30000
  );
}

export function getRoomWsUrl(roomCode, userName = 'Student', subjectCode = 'PH-101') {
  const params = new URLSearchParams({
    user: userName || 'Student',
    subject: subjectCode || 'PH-101',
  });
  return `${WS_BASE}/ws/room/${encodeURIComponent(roomCode)}?${params.toString()}`;
}
