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
                source_type TEXT NOT NULL CHECK (source_type IN ('pec_official', 'personal')),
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
            """
        )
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
