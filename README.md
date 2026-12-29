<div align="center">

# PEC-SAARTHI & SAARTHI TUBE — 2-App AI Study Ecosystem

### Built by **Team XXXTEAMXXX** · Ideathon 6.0 (PEC Chandigarh)

**An institute-wide, syllabus-aware, multimodal AI Study Platform + Always-On YouTube Study Companion built for Punjab Engineering College (PEC), Chandigarh.**

`Team XXXTEAMXXX` · `2-App Ecosystem` · `SAARTHI TUBE + Chrome Side Panel` · `Neon PostgreSQL` · `6-Digit Email OTP` · `Gemini Multimodal + RAG` · `Mermaid.js Diagrams` · `Excalidraw Whiteboard`

[Key Features](#key-features) · [System Architecture](#system-architecture) · [Build Journey](#our-build-journey) · [Tech Stack](#tech-stack) · [Local Setup](#local-development) · [Team Repo](https://github.com/Ideathon-6-0/XXXTeamXXX)

</div>

---

## Try It Live (60-Second Judge Walkthrough)

PEC-SAARTHI is **live in production**, backed by **Neon PostgreSQL** and **real 6-digit Email OTP verification**:

- **Frontend PWA:** [https://pec-saarthi.onrender.com](https://pec-saarthi.onrender.com)
- **Backend API:** [https://pec-saarthi-api.onrender.com](https://pec-saarthi-api.onrender.com) *(check `/api/health` for live `"database": "postgresql"`, `"email_otp_configured": true`, and `"documents_count": 198`, and `/docs` for interactive Swagger API docs)*

### Quick 5-Step Demo Flow
1. **Create a Verified Account with Real Email OTP:** Click **Create Account** → enter your email and a strong password (live 5-segment strength meter) → receive a **real 6-digit PEC-SAARTHI OTP** in your inbox within seconds → verify and sign in.
2. **Switch to SAARTHI TUBE (1-Click Topbar Switcher):** Click **`▶ SAARTHI TUBE`** in the top bar → paste any YouTube lecture URL (or click a dynamic per-semester PEC lecture pill) → get **clickable `[MM:SS]` timestamped short notes**, **flip flashcards**, **5-question MCQ quiz**, **Mermaid diagram**, **video-level DB caching (`⚡ Instant DB Cache · 0 tokens`)**, and **Ask-the-Video AI chat** → click **Sync to PEC-SAARTHI Vault** to save directly into your RAG vault *(or load `extension/` in Chrome to pin it beside YouTube as a real Side Panel!)*.
3. **Ask a Syllabus Question + Technical Diagram:** Switch back to **PEC-SAARTHI** → open **AI Study Room** → ask *"Explain Maxwell's displacement current with a diagram"* or *"How does a B-Tree split work?"* → inspect the **grounded syllabus citation**, **theme-aware Mermaid.js SVG diagram** (zoom, copy, 1-click SVG download), and test **Listen Aloud** (live 5-bar sound-wave equalizer).
4. **Collaborate on the Excalidraw-Style Whiteboard:** Open **Group Study** → toggle **Fullscreen**, draw shapes/arrows/text or sketch an equation → click **Ask @Saarthi AI** to let Gemini Vision solve directly from your whiteboard snapshot.
5. **Switch Study Moods & `Ctrl+K` Command Palette:** Use the **Topbar Palette Popover** to switch between **Warm · Terracotta**, **Creative · Plum**, **Minimal · Graphite**, and **✦ Astral · Starlight** (live parallax starfield sky + toggleable stardust comet cursor trail), or press **`Ctrl+K` / `⌘K`** anywhere to jump across views and subjects instantly.

---

## The Problem & Our Solution

Engineering students at PEC juggle scattered syllabus PDFs, handwritten notes, PYQs, 75% attendance cutoffs, and credit-weighted SGPA calculations — while generic AI chatbots hallucinate off-syllabus answers, lose course context, and offer no exam-oriented structure.

**PEC-SAARTHI** brings everything into one calm, institute-wide study workspace:
- **Institute-Wide PEC Coverage:** Pre-seeded with **64 PEC Year × Semester × Branch combinations** and **198 official PEC syllabus documents**.
- **Grounded, Transparent AI:** Hybrid Semantic Vector RAG (`gemini-embedding-001` + cosine similarity + keyword fusion) retrieves exact syllabus & uploaded-note pages and labels every response clearly (`In Uploaded Sources` vs. `General AI Knowledge`).
- **Production-Grade Engineering:** Permanent **Neon PostgreSQL** cloud persistence, **PBKDF2-HMAC-SHA256** password hashing, **HMAC-SHA256** session tokens, and **live 6-digit Email OTP verification** over HTTPS.

---

## Key Features

### 1. Syllabus-Aware Multimodal AI Study Room
- **Hybrid Semantic Vector RAG (`backend/rag_engine.py`):** Embeds uploaded PDFs and official syllabus pages with `gemini-embedding-001`, caches page vectors in PostgreSQL/SQLite, and ranks passages using `0.75 * semantic + 0.25 * keyword + 0.05 personal-note boost`.
- **Interactive Mermaid.js Technical Diagrams (`ConceptDiagram.jsx`):** Lazy-loaded, theme-aware SVG flowcharts, architectures, circuits, and state diagrams with **Diagram / Steps toggle**, **Zoom In/Out**, **Copy Code**, **1-Click SVG Download**, and crash-proof fallback cards.
- **Photo Doubt Solver:** Upload handwritten derivations, textbook problems, or circuit photos (`≤ 5 MB`) for step-by-step Gemini Vision explanations.
- **Voice Input & Read-Aloud AI:** Hands-free speech-to-text doubt asking and natural text-to-speech playback with a live 5-bar animated sound-wave equalizer.
- **1-Click Study Artifacts:** Instantly generate **MCQs**, **Flashcards (5–25)**, and **End-Sem Cheat Sheets** tailored to your PEC branch, year, and subject.

### 2. Real-Time Group Study Rooms & Excalidraw-Style Whiteboard
- **Live WebSocket Rooms (`/ws/room/{code}`):** Real-time multi-user sync for room chat, `@Saarthi` AI mentions, shared PDF summaries, live presence, and quiz leaderboards persisted in PostgreSQL.
- **Collaborative Excalidraw-Style Whiteboard (`GroupStudy.jsx`):**
  - **Fullscreen Mode** (Fullscreen API + fixed-overlay fallback + `Esc` exit)
  - **Complete Toolset:** Pen, Eraser, Line, Arrow, Rectangle, Circle/Ellipse, and inline **Text** (`Enter` commits, `Shift+Enter` newline, `Esc` cancels)
  - **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z`) with normalized `[0..1]` HiDPI coordinates
  - **Gemini Vision Board Solver:** Composites all strokes, shapes, and text onto an opaque theme-matched background for crisp AI problem-solving.

### 3. Academic Command Center (Tailored for PEC)
- **Credit-Weighted SGPA Predictor:** Computes $\text{SGPA} = \frac{\sum (C_i \times G_i)}{\sum C_i}$ from syllabus readiness (45%), quiz accuracy (30%), and PYQ coverage (25%).
- **Live Timed Mock Exam & AI Answer Evaluator:** Generate PEC-style mock papers, write answers under a real countdown timer, and receive rubric-based AI grading and improvement tips.
- **75% Attendance Guard & Marks-to-Grade Calculator:** Track safe skips vs. classes needed to stay above PEC's 75% attendance rule, and project grades from internal + end-sem marks.
- **Exam Radar, Daily Study Tracker, PYQ Bank & Community Hub:** Animated countdown radar, AI-generated daily study blocks, solved PYQ tracker, and peer-shared notes/formula sheets with upvotes and 1-click import into your personal RAG vault.

### 4. Calm Editorial Design & 4 Study Moods
- **Day & Night Editorial Typography:** `Newsreader` serif headings, `Inter` UI copy, and `JetBrains Mono` for formulas, roll numbers, and OTPs.
- **4 Persistent Study Moods:**
  - `Warm · Terracotta` — calm academic paper aesthetic
  - `Creative · Plum` — deep studio focus
  - `Minimal · Graphite` — distraction-free monochrome
  - **`✦ Astral · Starlight`** — exclusive translucent observatory UI over a live twinkling parallax starfield canvas with shooting stars and a toggleable stardust comet cursor trail.

### 5. Production Security, Auth & Cloud Persistence
- **Dual Database Engine (`backend/database.py`):** Automatically connects to **Neon PostgreSQL** (`psycopg[binary]`) when `DATABASE_URL` is configured, with seamless **SQLite** fallback for zero-config local development.
- **Hardened Authentication:**
  - RFC-style email validation + strong password rules (8+ chars, uppercase, lowercase, number, special char) with a live 5-segment strength meter
  - **PBKDF2-HMAC-SHA256** (120,000 iterations + per-user random salt) and **HMAC-SHA256** signed session tokens
  - **Live 6-Digit Email OTP Verification:** Salted SHA-256 hashed OTPs stored in `email_otps` with 10-minute expiry, max 5 attempts, and 30-second resend cooldown — delivered over HTTPS via **Brevo API** (with **Resend API** and **SMTP** fallbacks).

### 6. SAARTHI TUBE — 2nd Companion App & Chrome Side Panel Extension
- **1-Click Ecosystem Switcher (`PEC-SAARTHI ⇄ ▶ SAARTHI TUBE`):** Switch seamlessly between the main study workspace and the YouTube Lecture Companion from the topbar — sharing one login, one Neon PostgreSQL database, and one FastAPI backend.
- **Web Split-Screen Studio (`src/views/SaarthiTube.jsx`):** Embedded YouTube player on the left + 5-tab live AI companion on the right (**Timestamped Short Notes**, **Interactive Flip Flashcards**, **5-MCQ Self-Check Quiz**, **Mermaid Concept Diagram**, and **Ask-the-Video Chat**). Clicking any `[MM:SS]` chip jumps the video straight to that second.
- **1-Click Sync to PEC-SAARTHI RAG Vault:** Saves any video's timestamped notes & formulas directly into your `documents` vault and indexes embeddings so you can query them inside **AI Study Room**.
- **Always-On Chrome Side Panel Extension (`extension/` — Manifest V3):** Docks on the right side of Chrome while watching YouTube, auto-detects the active video tab, extracts captions directly in-browser (immune to cloud IP rate limits), seeks the live `<video>` element on timestamp click, and syncs to PEC-SAARTHI.

---

## System Architecture

```mermaid
flowchart LR
    U["PEC Student Browser / PWA"] -->|"1-Click Switcher"| FE["PEC-SAARTHI + SAARTHI TUBE Web (Render)"]
    EXT["SAARTHI TUBE Chrome Side Panel (Manifest V3)"] -->|"In-Browser Captions + REST"| API["Shared FastAPI Backend (Render)"]
    FE -->|"REST API + Bearer Token"| API
    FE -->|"WebSocket /ws/room/{code}"| WS["Real-Time Room Manager"]
    WS --> API

    API --> RAG["Hybrid Vector RAG Engine"]
    API --> AI["Multimodal AI + YouTube Engine"]
    API --> AUTH["PBKDF2 + HMAC + Email OTP"]

    RAG -->|"Embeddings + Cosine Similarity"| GEM["Google Gemini API"]
    AI -->|"Study Cards, Mermaid, Vision, YT Kits"| GEM
    AUTH -->|"HTTPS Port 443"| MAIL["Brevo / Resend OTP Delivery"]
    API -->|"psycopg[binary] Pooled"| DB["Neon PostgreSQL (SQLite Local Fallback)"]
```

---

## Our Build Journey

How **PEC-SAARTHI** evolved from an initial prototype into a full production platform for **Ideathon 6.0**:

| Phase | Milestone | What We Built & Solved |
| :--- | :--- | :--- |
| **Phase 1** | **Core Foundation & Editorial UI** | Built the Formal Editorial Day/Night React + Vite + Tailwind frontend, FastAPI backend, SQLite schema, credit-weighted SGPA predictor, and onboarding wizard. |
| **Phase 2** | **Hybrid Vector RAG & Multimodal AI** | Implemented `rag_engine.py` (`gemini-embedding-001` page vectors + cosine/keyword fusion) and `ai_engine.py` with Photo Doubt Vision, Flashcards, Cheat Sheets, and transparent grounding badges. |
| **Phase 3** | **Institute-Wide PEC Scale** | Expanded curriculum coverage to **64 PEC Year × Semester × Branch combinations** and **198 official syllabus documents**, plus Live Timed Mock Evaluator, Community Notes Hub, 75% Attendance Guard, and Marks-to-Grade Calculator. |
| **Phase 4** | **Study Experience & Visual Polish** | Added **4 Study Moods** (including the custom HTML5 Canvas **`✦ Astral · Starlight`** sky), **Voice Input & Read-Aloud** with live sound-wave bars, **Exam Radar**, and lazy-loaded theme-aware **Mermaid.js SVG technical diagrams** (zoom + download). |
| **Phase 5** | **Mentor Review & Hardening** | Acted on mentor feedback: hardened Auth with strict email/password rules + strength meter, upgraded Gemini Vision error diagnostics, removed seeded demo clutter from Group Study chat, and upgraded the whiteboard into an **Excalidraw-style canvas** (Fullscreen, Shapes, Text, Undo/Redo). |
| **Phase 6** | **Cloud Production Launch** | Migrated from ephemeral disk storage to **Neon PostgreSQL (Singapore)** via a dual Postgres/SQLite adapter, and launched **live 6-digit Email OTP verification** over **Brevo HTTPS API** (overcoming Render free-tier outbound SMTP port restrictions). |
| **Phase 7** | **2-App Ecosystem: SAARTHI TUBE** | Launched **SAARTHI TUBE** with a 1-click topbar app switcher (`PEC-SAARTHI ⇄ SAARTHI TUBE`), split-screen YouTube study studio (timestamped notes, flashcards, quiz, Mermaid diagram, Ask-the-Video chat, RAG Vault sync), and a real **Chrome Manifest V3 Side Panel Extension** (`extension/`). |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `18.3`, Vite `6.3`, Tailwind CSS `3.4`, Mermaid.js `13.0`, Recharts `2.15`, Lucide Icons `0.511`, HTML5 Canvas, Web Speech API |
| **Chrome Extension** | Chrome Manifest V3 (`sidePanel`, `tabs`, `scripting`, `storage`) — Vanilla HTML/CSS/JS, zero build dependencies |
| **Backend** | Python 3, FastAPI, Uvicorn, Pydantic, WebSockets, `pypdf`, `google-genai`, `psycopg[binary]`, `youtube-transcript-api` |
| **AI & RAG** | Google Gemini (`gemini-3.1-flash-lite` + `gemini-embedding-001`), Hybrid Semantic + Keyword Vector Search, Gemini Vision |
| **Database** | **Neon PostgreSQL** (Production, pooled TLS) with automatic **SQLite (WAL mode)** local fallback |
| **Email OTP** | **Brevo Transactional HTTPS API** (`BREVO_API_KEY`) with **Resend HTTPS API** and **SMTP** fallbacks |
| **Hosting** | Render (Static Site PWA + Python Web Service + `/api/health` monitoring) |

---

## Project Structure

```text
PEC-SAARTHI/
├── backend/
│   ├── main.py              # FastAPI routes, Auth, Email OTP, WebSockets, SAARTHI TUBE, Health API
│   ├── database.py          # Dual PostgreSQL (Neon) / SQLite adapter + schema & CRUD
│   ├── ai_engine.py         # Multimodal Gemini engine (RAG Q&A, Mermaid, Vision, Mocks)
│   ├── youtube_engine.py    # SAARTHI TUBE transcript extraction & Gemini study-pack engine
│   ├── rag_engine.py        # Hybrid semantic vector + keyword retrieval
│   ├── ws_rooms.py          # Real-time WebSocket Group Study room manager
│   ├── pdf_parser.py        # PDF text extraction & page chunking
│   ├── seed_data.py         # 64 PEC combos + 198 official syllabus documents seeder
│   └── requirements.txt     # Python dependencies (psycopg[binary], youtube-transcript-api, etc.)
├── src/
│   ├── views/               # Code-split views (Dashboard, AIStudyRoom, SaarthiTube, GroupStudy, etc.)
│   ├── components/          # Layout (2-app switcher), AuthModal (2-step OTP), ConceptDiagram, AstralSkyCanvas
│   ├── context/             # Global AppContext (auth, profile, 4 study moods, syllabus state)
│   ├── api/                 # API + WebSocket client (src/api/client.js)
│   └── data/                # PEC branches, semesters, credits, and curriculum mappings
├── extension/               # SAARTHI TUBE Chrome Side Panel Extension (Manifest V3)
│   ├── manifest.json        # Side Panel permissions & service worker config
│   ├── background.js        # Opens side panel on toolbar icon click
│   └── sidepanel.{html,css,js} # Auto-detect YouTube tab, browser captions, live seek, Vault sync
├── render.yaml              # Render deployment blueprint
└── package.json             # Frontend scripts & dependencies
```

---

## Environment Variables

Configure these in `backend/.env` for local development or in your **Render Web Service → Environment** for production:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Yes | Google Gemini API key for RAG answers, diagrams, Vision, and mocks |
| `GEMINI_MODEL` | No | Defaults to `gemini-3.1-flash-lite` |
| `DATABASE_URL` | Prod | Neon/Supabase `postgresql://...` connection string *(auto-falls back to local SQLite if unset)* |
| `AUTH_SECRET` | Prod | Secret key for signing HMAC-SHA256 session tokens |
| `BREVO_API_KEY` | OTP | Brevo Transactional HTTPS API key for live 6-digit Email OTPs (works over HTTPS port 443 on Render) |
| `OTP_FROM_EMAIL` | OTP | Verified sender email address in Brevo/Resend |
| `RESEND_API_KEY` | Alt OTP | Optional alternative HTTPS OTP provider (used if `BREVO_API_KEY` is unset) |
| `SMTP_USER` / `SMTP_PASS` | Alt OTP | Optional SMTP fallback (for local/VPS hosts) |
| `VITE_API_URL` | Frontend | Deployed backend HTTPS URL (`https://pec-saarthi-api.onrender.com`); `wss://` derives automatically |

---

## Local Development

### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
copy .env.example .env   # Add GEMINI_API_KEY (DATABASE_URL & BREVO_API_KEY optional locally)
.\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```
- API Root: `http://127.0.0.1:8000/`
- Health Check: `http://127.0.0.1:8000/api/health`
- Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite)
```powershell
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. SAARTHI TUBE Chrome Side Panel Extension
1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder from this repository.
3. Open any YouTube study lecture and click the **SAARTHI TUBE** icon to dock the AI companion right beside YouTube.

---

## Ideathon 6.0 — Team XXXTEAMXXX

Built by **Team XXXTEAMXXX** for **Ideathon 6.0** at **Punjab Engineering College (PEC), Chandigarh**.

- **Team Name:** **XXXTEAMXXX**
- **Official Ideathon Repo:** [`Ideathon-6-0/XXXTeamXXX`](https://github.com/Ideathon-6-0/XXXTeamXXX)
- **Live App:** `pec-saarthi.onrender.com`
- **Mentor:** Kanavpreet Singh
