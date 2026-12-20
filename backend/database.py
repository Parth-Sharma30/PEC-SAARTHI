"""SQLite database helpers for PEC-SAARTHI."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent
DB_PATH = BACKEND_DIR / "pec_saarthi.db"
UPLOADS_DIR = BACKEND_DIR / "uploads"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db() -> None:
    """Create database tables if they do not already exist."""
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                name TEXT NOT NULL,
                roll_no TEXT DEFAULT '',
                year TEXT NOT NULL,
                branch TEXT NOT NULL,
                target_cgpa REAL NOT NULL DEFAULT 9.0,
                current_cgpa REAL NOT NULL DEFAULT 7.8,
                exam_type TEXT NOT NULL DEFAULT 'End-Sem',
                exam_date TEXT NOT NULL DEFAULT '2027-01-08',
                daily_hours INTEGER NOT NULL DEFAULT 4,
                streak_days INTEGER NOT NULL DEFAULT 6,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                subject_code TEXT NOT NULL,
                filename TEXT NOT NULL,
                source_type TEXT NOT NULL CHECK (source_type IN ('pec_official', 'personal', 'community_import')),
                file_size TEXT NOT NULL,
                page_count INTEGER NOT NULL DEFAULT 1,
                pages_json TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
                uploaded_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_documents_subject_active
                ON documents (subject_code, active);

            CREATE TABLE IF NOT EXISTS study_blocks (
                id TEXT PRIMARY KEY,
                subject_code TEXT NOT NULL,
                title TEXT NOT NULL,
                time_range TEXT NOT NULL,
                duration_mins INTEGER NOT NULL DEFAULT 60,
                block_type TEXT NOT NULL DEFAULT 'Study Session',
                status TEXT NOT NULL DEFAULT 'upcoming',
                completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
                impact TEXT NOT NULL DEFAULT '+0.08 CGPA'
            );

            CREATE TABLE IF NOT EXISTS pyq_progress (
                pyq_id TEXT PRIMARY KEY,
                subject_code TEXT NOT NULL,
                solved INTEGER NOT NULL DEFAULT 1 CHECK (solved IN (0, 1)),
                solved_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_rooms (
                code TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                subject_code TEXT NOT NULL,
                shared_pdf_name TEXT DEFAULT '',
                shared_summary_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS page_embeddings (
                doc_id TEXT NOT NULL,
                page INTEGER NOT NULL,
                embedding_json TEXT NOT NULL,
                PRIMARY KEY (doc_id, page),
                FOREIGN KEY (doc_id) REFERENCES documents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS room_messages (
                id TEXT PRIMARY KEY,
                room_code TEXT NOT NULL,
                sender TEXT NOT NULL,
                is_ai INTEGER NOT NULL DEFAULT 0 CHECK (is_ai IN (0, 1)),
                text TEXT NOT NULL,
                snapshot_url TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_room_messages_code_time
                ON room_messages (room_code, created_at);

            CREATE TABLE IF NOT EXISTS room_leaderboard (
                room_code TEXT NOT NULL,
                member_name TEXT NOT NULL,
                score INTEGER NOT NULL DEFAULT 0,
                total INTEGER NOT NULL DEFAULT 5,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (room_code, member_name)
            );

            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                roll_no TEXT DEFAULT '',
                year TEXT NOT NULL DEFAULT '1st Year',
                branch TEXT NOT NULL DEFAULT 'CSE',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS community_notes (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                subject_code TEXT NOT NULL,
                year TEXT NOT NULL DEFAULT '1st Year',
                branch TEXT NOT NULL DEFAULT 'CSE',
                doc_type TEXT NOT NULL DEFAULT 'Notes',
                uploader_name TEXT NOT NULL DEFAULT 'PEC Student',
                description TEXT DEFAULT '',
                content_preview TEXT DEFAULT '',
                full_text TEXT NOT NULL,
                upvotes INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_community_notes_filters
                ON community_notes (year, branch, subject_code, doc_type);
            """
        )
        _migrate_documents_source_type(conn)
        _seed_community_notes_if_empty(conn)
        conn.commit()


def format_profile_row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "rollNo": row["roll_no"],
        "year": row["year"],
        "branch": row["branch"],
        "targetCgpa": float(row["target_cgpa"]),
        "currentCgpa": float(row["current_cgpa"]),
        "examType": row["exam_type"],
        "examDate": row["exam_date"],
        "dailyHours": int(row["daily_hours"]),
        "streakDays": int(row["streak_days"]),
        "updatedAt": row["updated_at"],
    }


def format_document_meta(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["filename"],
        "filename": row["filename"],
        "subjectCode": row["subject_code"],
        "sourceType": row["source_type"],
        "size": row["file_size"],
        "pages": int(row["page_count"]),
        "pageCount": int(row["page_count"]),
        "indexed": True,
        "active": bool(row["active"]),
        "uploadedAt": row["uploaded_at"],
    }


def format_block_row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "subjectCode": row["subject_code"],
        "title": row["title"],
        "timeRange": row["time_range"],
        "durationMins": int(row["duration_mins"]),
        "type": row["block_type"],
        "status": row["status"],
        "completed": bool(row["completed"]),
        "impact": row["impact"],
    }


def get_active_pages_for_subject(subject_code: str) -> list[dict[str, Any]]:
    """Return active documents with parsed page lists for AI citation grounding."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, filename, source_type, subject_code, pages_json
            FROM documents
            WHERE subject_code = ? AND active = 1
            ORDER BY CASE source_type WHEN 'personal' THEN 0 ELSE 1 END, uploaded_at DESC
            """,
            (subject_code,),
        ).fetchall()

    results: list[dict[str, Any]] = []
    for row in rows:
        try:
            pages = json.loads(row["pages_json"])
        except (TypeError, json.JSONDecodeError):
            pages = []
        results.append(
            {
                "id": row["id"],
                "filename": row["filename"],
                "source_type": row["source_type"],
                "subject_code": row["subject_code"],
                "pages": pages,
            }
        )
    return results


def get_embeddings_for_doc_ids(doc_ids: list[str]) -> dict[tuple[str, int], list[float]]:
    """Load cached page embedding vectors keyed by (doc_id, page)."""
    if not doc_ids:
        return {}
    placeholders = ",".join("?" for _ in doc_ids)
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT doc_id, page, embedding_json
            FROM page_embeddings
            WHERE doc_id IN ({placeholders})
            """,
            tuple(doc_ids),
        ).fetchall()

    cache: dict[tuple[str, int], list[float]] = {}
    for row in rows:
        try:
            vec = json.loads(row["embedding_json"])
            if isinstance(vec, list) and vec:
                cache[(row["doc_id"], int(row["page"]))] = vec
        except (TypeError, json.JSONDecodeError):
            continue
    return cache


def save_page_embeddings(doc_id: str, page_vectors: list[tuple[int, list[float]]]) -> int:
    """Upsert page embedding vectors into SQLite cache."""
    if not doc_id or not page_vectors:
        return 0
    with get_connection() as conn:
        conn.executemany(
            """
            INSERT INTO page_embeddings (doc_id, page, embedding_json)
            VALUES (?, ?, ?)
            ON CONFLICT(doc_id, page) DO UPDATE SET embedding_json = excluded.embedding_json
            """,
            [(doc_id, int(p), json.dumps(vec)) for p, vec in page_vectors],
        )
        conn.commit()
    return len(page_vectors)


def delete_embeddings_for_doc(doc_id: str) -> None:
    """Remove cached embeddings for a deleted document."""
    with get_connection() as conn:
        conn.execute("DELETE FROM page_embeddings WHERE doc_id = ?", (doc_id,))
        conn.commit()


def count_page_embeddings() -> int:
    """Return total number of cached page vectors in SQLite."""
    with get_connection() as conn:
        return int(conn.execute("SELECT COUNT(*) FROM page_embeddings").fetchone()[0])


def get_room_messages(room_code: str, limit: int = 50) -> list[dict[str, Any]]:
    """Fetch recent persisted messages for a study room in chronological order."""
    code = (room_code or "").strip().upper()
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, room_code, sender, is_ai, text, snapshot_url, created_at
            FROM room_messages
            WHERE room_code = ?
            ORDER BY created_at DESC, rowid DESC
            LIMIT ?
            """,
            (code, int(limit)),
        ).fetchall()

    messages: list[dict[str, Any]] = []
    for row in reversed(rows):
        messages.append(
            {
                "id": row["id"],
                "sender": row["sender"],
                "role": "ai" if row["is_ai"] else "student",
                "text": row["text"],
                "boardSnapshot": row["snapshot_url"] or None,
                "time": row["created_at"],
            }
        )
    return messages


def save_room_message(
    room_code: str,
    msg_id: str,
    sender: str,
    text: str,
    is_ai: bool = False,
    snapshot_url: str | None = None,
    created_at: str | None = None,
) -> None:
    """Persist a room chat or @Saarthi message cleanly in SQLite."""
    code = (room_code or "").strip().upper()
    ts = created_at or utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO room_messages
                (id, room_code, sender, is_ai, text, snapshot_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (msg_id, code, sender, 1 if is_ai else 0, text, snapshot_url or "", ts),
        )
        conn.commit()


def get_room_leaderboard(room_code: str) -> dict[str, dict[str, int]]:
    """Load persisted leaderboard scores keyed by member name."""
    code = (room_code or "").strip().upper()
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT member_name, score, total
            FROM room_leaderboard
            WHERE room_code = ?
            ORDER BY score DESC, updated_at ASC
            """,
            (code,),
        ).fetchall()
    return {
        row["member_name"]: {"score": int(row["score"]), "total": int(row["total"])}
        for row in rows
    }


def upsert_room_score(
    room_code: str,
    member_name: str,
    score: int,
    total: int = 5,
) -> None:
    """Persist or update a member's quiz score for a study room."""
    code = (room_code or "").strip().upper()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO room_leaderboard (room_code, member_name, score, total, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(room_code, member_name) DO UPDATE SET
                score = excluded.score,
                total = excluded.total,
                updated_at = excluded.updated_at
            """,
            (code, member_name, int(score), int(total), utc_now_iso()),
        )
        conn.commit()


def get_room_shared_summary(room_code: str) -> dict[str, Any] | None:
    """Return persisted shared AI summary for a room if present."""
    code = (room_code or "").strip().upper()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT shared_summary_json FROM study_rooms WHERE code = ?",
            (code,),
        ).fetchone()
    if not row or not row["shared_summary_json"]:
        return None
    try:
        obj = json.loads(row["shared_summary_json"])
        return obj if isinstance(obj, dict) and obj else None
    except json.JSONDecodeError:
        return None


def format_user_row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "rollNo": row["roll_no"] or "",
        "year": row["year"] or "1st Year",
        "branch": row["branch"] or "CSE",
        "createdAt": row["created_at"],
    }


def create_user(
    user_id: str,
    name: str,
    email: str,
    password_hash: str,
    salt: str,
    roll_no: str = "",
    year: str = "1st Year",
    branch: str = "CSE",
) -> dict[str, Any]:
    """Insert a new user record into SQLite and return the public user dict."""
    now = utc_now_iso()
    clean_email = email.strip().lower()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO users (id, name, email, password_hash, salt, roll_no, year, branch, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, name.strip(), clean_email, password_hash, salt, roll_no.strip(), year, branch, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return format_user_row(row)


def get_user_by_email(email: str) -> sqlite3.Row | None:
    clean_email = (email or "").strip().lower()
    if not clean_email:
        return None
    with get_connection() as conn:
        return conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()


def get_user_by_id(user_id: str) -> sqlite3.Row | None:
    if not user_id:
        return None
    with get_connection() as conn:
        return conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


def _migrate_documents_source_type(conn: sqlite3.Connection) -> None:
    """Safely allow 'community_import' in documents.source_type CHECK constraint on existing DBs."""
    row = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'documents'"
    ).fetchone()
    ddl = (row["sql"] or "") if row else ""
    if "community_import" in ddl:
        return

    conn.execute("PRAGMA foreign_keys = OFF;")
    try:
        conn.executescript(
            """
            CREATE TABLE documents_new (
                id TEXT PRIMARY KEY,
                subject_code TEXT NOT NULL,
                filename TEXT NOT NULL,
                source_type TEXT NOT NULL CHECK (source_type IN ('pec_official', 'personal', 'community_import')),
                file_size TEXT NOT NULL,
                page_count INTEGER NOT NULL DEFAULT 1,
                pages_json TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
                uploaded_at TEXT NOT NULL
            );
            INSERT INTO documents_new (
                id, subject_code, filename, source_type, file_size,
                page_count, pages_json, active, uploaded_at
            )
            SELECT
                id, subject_code, filename, source_type, file_size,
                page_count, pages_json, active, uploaded_at
            FROM documents;
            DROP TABLE documents;
            ALTER TABLE documents_new RENAME TO documents;
            CREATE INDEX IF NOT EXISTS idx_documents_subject_active
                ON documents (subject_code, active);
            """
        )
    finally:
        conn.execute("PRAGMA foreign_keys = ON;")


_STARTER_COMMUNITY_NOTES: list[dict[str, Any]] = [
    {
        "id": "comm-ph101-digest",
        "title": "PH-101 Formula & Derivation Digest",
        "subject_code": "PH-101",
        "year": "1st Year",
        "branch": "CSE",
        "doc_type": "Formula Sheet",
        "uploader_name": "Aarav Verma (24103018)",
        "description": "High-yield Maxwell equations, displacement current, Compton shift, and 1D potential well summary for End-Sem revision.",
        "upvotes": 42,
        "full_text": (
            "PH-101 Engineering Physics — High-Yield Formula & Derivation Digest\n\n"
            "1. Maxwell's Equations (Differential Form in Free Space / Medium):\n"
            "- Gauss's Law (Electric): ∇·E = ρ / ε₀\n"
            "- Gauss's Law (Magnetic): ∇·B = 0\n"
            "- Faraday's Law: ∇×E = -∂B/∂t\n"
            "- Ampere-Maxwell Law: ∇×B = μ₀(J + ε₀ ∂E/∂t), Displacement Current Jd = ε₀ ∂E/∂t\n"
            "- Continuity Equation: ∇·J + ∂ρ/∂t = 0\n\n"
            "2. Electromagnetic Waves & Poynting Vector:\n"
            "- Wave speed in vacuum: c = 1 / √(μ₀ε₀) ≈ 3 × 10⁸ m/s\n"
            "- Intrinsic impedance of free space: η₀ = √(μ₀/ε₀) ≈ 377 Ω\n"
            "- Poynting vector: S = (E × B) / μ₀ (average intensity I = E₀² / (2μ₀c))\n\n"
            "3. Quantum Physics (PY-2301 Core):\n"
            "- Compton Shift: Δλ = λ' - λ = (h / m₀c)(1 - cosθ), where λc = 0.02426 Å\n"
            "- de Broglie wavelength: λ = h / p = h / √(2mK)\n"
            "- 1D Infinite Potential Well: Eₙ = n²h² / (8mL²), ψₙ(x) = √(2/L) sin(nπx/L)\n"
            "- Exam Tip: Always state boundary conditions ψ(0)=ψ(L)=0 and normalize ∫|ψ|²dx = 1."
        ),
    },
    {
        "id": "comm-es2305-digital",
        "title": "ES-2305 Digital Logic & Circuits Cheat Sheet",
        "subject_code": "ES-2305",
        "year": "1st Year",
        "branch": "ECE",
        "doc_type": "Formula Sheet",
        "uploader_name": "Riya Malhotra (24104029)",
        "description": "Quick revision of K-Maps, Full Adder, SR/JK/D Flip-Flops, Thevenin/Norton equivalents, and BJT vs MOSFET comparison.",
        "upvotes": 38,
        "full_text": (
            "ES-2305 Digital Logic & Circuits Cheat Sheet\n\n"
            "1. Combinational Logic:\n"
            "- Half Adder: Sum = A ⊕ B, Carry = A·B\n"
            "- Full Adder: Sum = A ⊕ B ⊕ Cᵢₙ, Cout = AB + BCᵢₙ + CᵢₙA\n"
            "- De Morgan's Laws: (A+B)' = A'B', (AB)' = A' + B'\n"
            "- K-Map grouping rule: Always pick largest power-of-2 groups (8, 4, 2, 1) including wrap-around corners.\n\n"
            "2. Sequential Flip-Flops (Characteristic Equations):\n"
            "- SR Flip-Flop: Q(next) = S + R'Q (invalid state: S=1, R=1)\n"
            "- JK Flip-Flop: Q(next) = JQ' + K'Q (toggles when J=K=1; watch for race-around condition!)\n"
            "- D Flip-Flop: Q(next) = D; T Flip-Flop: Q(next) = T ⊕ Q\n\n"
            "3. Network Theorems & Devices:\n"
            "- Thevenin: Vth = open-circuit voltage across load, Rth = resistance with independent sources killed (V→short, I→open).\n"
            "- Maximum Power Transfer (DC): RL = Rth, Pmax = Vth² / (4Rth).\n"
            "- BJT is current-controlled (IB controls IC) with lower input impedance; MOSFET is voltage-controlled (VGS controls ID) with very high input impedance."
        ),
    },
    {
        "id": "comm-csn3001-trees",
        "title": "CSN-3001 Trees, Graphs & Lab Notes",
        "subject_code": "CSN-3001",
        "year": "2nd Year",
        "branch": "CSE",
        "doc_type": "Notes",
        "uploader_name": "Kabir Mehta (23103051)",
        "description": "Concise senior lab notes covering AVL rotations, BFS/DFS traversals, Dijkstra vs Bellman-Ford, and MST algorithms.",
        "upvotes": 51,
        "full_text": (
            "CSN-3001 Data Structures — Trees, Graphs & Lab Notes\n\n"
            "1. Binary Trees & AVL Balancing:\n"
            "- Inorder traversal of a BST yields sorted keys.\n"
            "- AVL balance factor BF = height(left) - height(right) must be in {-1, 0, +1}.\n"
            "- Rotations: LL → single right rotate; RR → single left rotate; LR → left then right; RL → right then left.\n"
            "- Search/Insert/Delete in AVL: O(log n) guaranteed worst-case.\n\n"
            "2. Graph Traversals & Shortest Paths:\n"
            "- BFS (Queue): O(V+E), finds shortest path in unweighted graphs.\n"
            "- DFS (Stack/Recursion): O(V+E), useful for topological sort, cycle detection, and SCCs (Kosaraju/Tarjan).\n"
            "- Dijkstra: O((V+E)log V) with min-heap, requires NON-NEGATIVE edge weights.\n"
            "- Bellman-Ford: O(VE), handles negative weights and detects negative cycles.\n\n"
            "3. Minimum Spanning Tree (MST):\n"
            "- Kruskal: sort edges O(E log E) + Disjoint Set Union (Union by rank + path compression).\n"
            "- Prim: greedy vertex expansion using min-heap, great for dense graphs."
        ),
    },
    {
        "id": "comm-ain4001-paging",
        "title": "AIN-4001 OS Memory & Paging Summary",
        "subject_code": "AIN-4001",
        "year": "2nd Year",
        "branch": "CSE",
        "doc_type": "Notes",
        "uploader_name": "Ananya Gupta (23103009)",
        "description": "TLB effective memory access time formulas, multi-level paging numericals, Belady's anomaly, and thrashing notes.",
        "upvotes": 34,
        "full_text": (
            "AIN-4001 Operating Systems — Memory Management & Paging Summary\n\n"
            "1. Paging Address Translation:\n"
            "- Logical address = (page number p, offset d). If page size = 2^d bytes, offset takes d bits.\n"
            "- Number of pages = Logical Address Space / Page Size.\n"
            "- Effective Memory Access Time (EMAT) with TLB:\n"
            "  EMAT = h × (t_TLB + t_mem) + (1 - h) × (t_TLB + 2 × t_mem)\n"
            "  where h is TLB hit ratio, t_TLB is TLB lookup time, t_mem is main memory access time.\n\n"
            "2. Page Replacement Algorithms:\n"
            "- FIFO: simple queue, suffers from Belady's anomaly (more frames can increase page faults).\n"
            "- Optimal (Bélády): replaces page unused longest in future — theoretical lower bound.\n"
            "- LRU: stack algorithm (immune to Belady's anomaly), widely approximated using clock/reference bits.\n\n"
            "3. Thrashing & Working Set:\n"
            "- Thrashing occurs when processes spend more time paging than executing (low CPU utilization).\n"
            "- Fix with Working-Set Model or Page-Fault Frequency (PFF) control by suspending excess processes."
        ),
    },
    {
        "id": "comm-ain5004-tcpip",
        "title": "AIN-5004 Computer Networks & TCP/IP PYQs",
        "subject_code": "AIN-5004",
        "year": "3rd Year",
        "branch": "CSE",
        "doc_type": "PYQ",
        "uploader_name": "Rohan Sethi (22103044)",
        "description": "Frequently asked CIDR subnetting, TCP 3-way handshake, AIMD congestion control, and Go-Back-N vs Selective Repeat PYQs.",
        "upvotes": 47,
        "full_text": (
            "AIN-5004 Computer Networks & TCP/IP — High-Yield PYQ Notes\n\n"
            "1. Data Link Flow Control (Common Numericals):\n"
            "- Stop-and-Wait Efficiency η = 1 / (1 + 2a), where a = Propagation Delay / Transmission Delay = Tp / Tt.\n"
            "- Go-Back-N (GBN): Sender window ≤ 2^k - 1, Receiver window = 1 (discards out-of-order frames).\n"
            "- Selective Repeat (SR): Sender window = Receiver window ≤ 2^(k-1).\n\n"
            "2. CIDR & Subnetting Quick Check:\n"
            "- Usable hosts in /n subnet = 2^(32 - n) - 2 (subtract network and broadcast address).\n"
            "- Always align subnet boundaries to block size = 2^(32 - n).\n\n"
            "3. TCP Reliability & Congestion Control:\n"
            "- 3-Way Handshake: SYN(seq=x) → SYN-ACK(seq=y, ack=x+1) → ACK(ack=y+1).\n"
            "- Slow Start: cwnd doubles every RTT (exponential growth) until ssthresh.\n"
            "- Congestion Avoidance: cwnd increases by +1 MSS per RTT (linear / additive increase).\n"
            "- On 3 Duplicate ACKs (Fast Recovery): ssthresh = cwnd/2, cwnd = ssthresh (multiplicative decrease).\n"
            "- On Timeout: ssthresh = cwnd/2, cwnd = 1 MSS (restart slow start)."
        ),
    },
    {
        "id": "comm-es2306-sfd",
        "title": "ES-2306 Mechanics: SFD & BMD Quick Guide",
        "subject_code": "ES-2306",
        "year": "1st Year",
        "branch": "Mechanical",
        "doc_type": "Formula Sheet",
        "uploader_name": "Vikramjeet Singh (24107014)",
        "description": "Beam sign conventions, differential load-shear-moment relations, and standard cantilever/SSB max BM table.",
        "upvotes": 29,
        "full_text": (
            "ES-2306 Engineering Mechanics — Shear Force & Bending Moment (SFD/BMD) Quick Guide\n\n"
            "1. Standard Sign Conventions:\n"
            "- Shear Force (V): Positive if left side pushes UP / right side pushes DOWN.\n"
            "- Bending Moment (M): Positive for sagging (concave upward, smiling curve); negative for hogging.\n\n"
            "2. Differential Relations:\n"
            "- dV/dx = -w(x) (slope of SFD equals negative distributed load intensity)\n"
            "- dM/dx = V(x) (slope of BMD equals shear force; max BM occurs where V = 0 or changes sign!)\n\n"
            "3. Standard Max Bending Moment & Max Shear Force:\n"
            "- Cantilever, end point load P: Vmax = P, Mmax = -PL (at fixed support)\n"
            "- Cantilever, UDL w over length L: Vmax = wL, Mmax = -wL² / 2 (at fixed support)\n"
            "- Simply Supported Beam (SSB), central load P: Vmax = P/2, Mmax = PL / 4 (at midpoint)\n"
            "- SSB, full UDL w: Vmax = wL/2, Mmax = wL² / 8 (at midpoint)\n"
            "- Point of Contraflexure: Location where Bending Moment M(x) = 0 and changes sign (hogging ↔ sagging)."
        ),
    },
]


def _seed_community_notes_if_empty(conn: sqlite3.Connection) -> None:
    count = conn.execute("SELECT COUNT(*) FROM community_notes").fetchone()[0]
    if count > 0:
        return
    now = utc_now_iso()
    for note in _STARTER_COMMUNITY_NOTES:
        preview = " ".join(note["full_text"].split())[:220]
        conn.execute(
            """
            INSERT OR IGNORE INTO community_notes (
                id, title, subject_code, year, branch, doc_type,
                uploader_name, description, content_preview, full_text, upvotes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                note["id"],
                note["title"],
                note["subject_code"],
                note["year"],
                note["branch"],
                note["doc_type"],
                note["uploader_name"],
                note["description"],
                preview,
                note["full_text"],
                int(note["upvotes"]),
                now,
            ),
        )


def format_community_note(row: sqlite3.Row, include_full_text: bool = False) -> dict[str, Any]:
    out = {
        "id": row["id"],
        "title": row["title"],
        "subjectCode": row["subject_code"],
        "year": row["year"],
        "branch": row["branch"],
        "docType": row["doc_type"],
        "uploaderName": row["uploader_name"],
        "description": row["description"] or "",
        "contentPreview": row["content_preview"] or "",
        "upvotes": int(row["upvotes"] or 0),
        "createdAt": row["created_at"],
    }
    if include_full_text:
        out["fullText"] = row["full_text"] or ""
    return out


def list_community_notes(
    year: str | None = None,
    branch: str | None = None,
    subject_code: str | None = None,
    doc_type: str | None = None,
    q: str | None = None,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []

    if year and year.strip().lower() not in ("all", "all years"):
        clauses.append("LOWER(year) = ?")
        params.append(year.strip().lower())
    if branch and branch.strip().lower() not in ("all", "all branches"):
        clauses.append("LOWER(branch) = ?")
        params.append(branch.strip().lower())
    if subject_code and subject_code.strip().lower() not in ("all", "all subjects"):
        clauses.append("UPPER(subject_code) = ?")
        params.append(subject_code.strip().upper())
    if doc_type and doc_type.strip().lower() not in ("all", "all types"):
        clauses.append("LOWER(doc_type) = ?")
        params.append(doc_type.strip().lower())
    if q and q.strip():
        like = f"%{q.strip().lower()}%"
        clauses.append(
            "(LOWER(title) LIKE ? OR LOWER(subject_code) LIKE ? OR LOWER(description) LIKE ? OR LOWER(content_preview) LIKE ? OR LOWER(uploader_name) LIKE ?)"
        )
        params.extend([like, like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT id, title, subject_code, year, branch, doc_type,
               uploader_name, description, content_preview, upvotes, created_at
        FROM community_notes
        {where_sql}
        ORDER BY upvotes DESC, created_at DESC
    """
    with get_connection() as conn:
        rows = conn.execute(sql, tuple(params)).fetchall()
    return [format_community_note(r, include_full_text=False) for r in rows]


def get_community_note(note_id: str) -> sqlite3.Row | None:
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM community_notes WHERE id = ?",
            (note_id,),
        ).fetchone()


def create_community_note(
    note_id: str,
    title: str,
    subject_code: str,
    year: str,
    branch: str,
    doc_type: str,
    uploader_name: str,
    description: str,
    full_text: str,
) -> dict[str, Any]:
    clean_text = (full_text or "").strip()
    preview = " ".join(clean_text.split())[:220]
    clean_desc = (description or "").strip() or preview
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO community_notes (
                id, title, subject_code, year, branch, doc_type,
                uploader_name, description, content_preview, full_text, upvotes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                note_id,
                title.strip(),
                (subject_code or "PH-101").strip().upper()[:24],
                (year or "1st Year").strip()[:24],
                (branch or "CSE").strip()[:32],
                (doc_type or "Notes").strip()[:24],
                (uploader_name or "PEC Student").strip()[:60],
                clean_desc[:320],
                preview,
                clean_text,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM community_notes WHERE id = ?", (note_id,)).fetchone()
    return format_community_note(row, include_full_text=False)


def upvote_community_note(note_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        cur = conn.execute(
            "UPDATE community_notes SET upvotes = upvotes + 1 WHERE id = ?",
            (note_id,),
        )
        if cur.rowcount == 0:
            return None
        conn.commit()
        row = conn.execute(
            "SELECT id, upvotes FROM community_notes WHERE id = ?",
            (note_id,),
        ).fetchone()
    return {"id": row["id"], "upvotes": int(row["upvotes"])}
