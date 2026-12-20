"""FastAPI entrypoint for PEC-SAARTHI backend."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ws_rooms import room_manager

from ai_engine import (
    explain_topic,
    generate_cheatsheet,
    generate_flashcards,
    generate_quiz,
    generate_timetable,
    get_gemini_model,
    is_gemini_configured,
    solve_whiteboard,
    summarize_room_pdf,
)
from database import (
    BACKEND_DIR,
    UPLOADS_DIR,
    count_page_embeddings,
    create_user,
    delete_embeddings_for_doc,
    format_block_row,
    format_document_meta,
    format_profile_row,
    format_user_row,
    get_connection,
    get_user_by_email,
    get_user_by_id,
    init_db,
    utc_now_iso,
)
from pdf_parser import extract_pages, format_file_size
from rag_engine import EMBED_MODEL, index_document_embeddings
from seed_data import seed_if_empty

load_dotenv(BACKEND_DIR / ".env")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_if_empty()
    yield


app = FastAPI(
    title="PEC-SAARTHI API",
    version="1.0.0",
    description="Backend API for PEC-SAARTHI AI Study Assistant",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def _is_gemini_configured() -> bool:
    return is_gemini_configured()


def _safe_filename(raw_name: str) -> str:
    base = Path(raw_name or "uploaded_notes.pdf").name
    cleaned = re.sub(r"[^A-Za-z0-9._\- ]+", "_", base).strip()
    return cleaned or "uploaded_notes.pdf"


def _get_auth_secret() -> bytes:
    secret = (os.getenv("AUTH_SECRET") or "pec-saarthi-dev-auth-secret-change-in-prod").strip()
    return secret.encode("utf-8")


def _hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
    use_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        use_salt.encode("utf-8"),
        120_000,
    ).hex()
    return digest, use_salt


def _verify_password(password: str, stored_hash: str, salt: str) -> bool:
    computed, _ = _hash_password(password, salt)
    return hmac.compare_digest(computed, stored_hash or "")


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _create_session_token(user_id: str, email: str, ttl_seconds: int = 60 * 60 * 24 * 30) -> str:
    payload = {"sub": user_id, "email": email, "exp": int(time.time()) + ttl_seconds}
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(_get_auth_secret(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def _decode_session_token(token: str) -> Optional[dict[str, Any]]:
    try:
        parts = (token or "").strip().split(".")
        if len(parts) != 2:
            return None
        payload_b64, sig_b64 = parts
        expected_sig = _b64url_encode(
            hmac.new(_get_auth_secret(), payload_b64.encode("ascii"), hashlib.sha256).digest()
        )
        if not hmac.compare_digest(sig_b64, expected_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if not isinstance(payload, dict):
            return None
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# ==================== Pydantic Schemas ====================
class AuthSignupRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=6)
    rollNo: str = ""
    year: str = "1st Year"
    branch: str = "CSE"


class AuthLoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=1)


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    rollNo: Optional[str] = None
    year: Optional[str] = None
    branch: Optional[str] = None
    targetCgpa: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    currentCgpa: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    examType: Optional[str] = None
    examDate: Optional[str] = None
    dailyHours: Optional[int] = Field(default=None, ge=1, le=16)
    streakDays: Optional[int] = Field(default=None, ge=0, le=9999)


class BlockCreate(BaseModel):
    subjectCode: str = "PH-101"
    title: str = Field(..., min_length=1)
    timeRange: str = "8:30–9:30 PM"
    durationMins: int = Field(default=60, ge=5, le=480)
    type: str = "Study Session"
    impact: str = "+0.08 CGPA"


class PyqToggleBody(BaseModel):
    subjectCode: Optional[str] = "PH-101"


class QuizRequest(BaseModel):
    subject_code: str = "PH-101"
    topic: str = ""
    count: int = Field(default=5, ge=1, le=10)
    student_year: str = "1st Year"
    student_branch: str = "CSE"


class FlashcardsRequest(BaseModel):
    subject_code: str = "PH-101"
    topic: str = ""
    count: int = Field(default=5, ge=1, le=25)
    student_year: str = "1st Year"
    student_branch: str = "CSE"


class CheatSheetRequest(BaseModel):
    subject_code: str = "PH-101"
    topic: str = ""
    student_year: str = "1st Year"
    student_branch: str = "CSE"


class SolveBoardRequest(BaseModel):
    subject_code: str = "PH-101"
    room_name: str = "Study Room"
    image_data_url: str = ""
    question: Optional[str] = ""


class TimetableRequest(BaseModel):
    subjects: list[dict[str, Any]]
    exams: list[dict[str, Any]] = Field(default_factory=list)
    target_cgpa: float = Field(default=9.0, ge=0.0, le=10.0)
    daily_hours: float = Field(default=4.0, ge=1.0, le=16.0)
    completed_titles: list[str] = Field(default_factory=list)


class StudyRoomCreate(BaseModel):
    code: Optional[str] = None
    name: str = Field(..., min_length=1)
    subjectCode: str = "PH-101"


# ==================== Root & Health ====================
@app.get("/")
def root() -> dict[str, str]:
    return {
        "app": "PEC-SAARTHI API",
        "status": "running",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    with get_connection() as conn:
        docs_count = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
    return {
        "status": "ok",
        "gemini_configured": _is_gemini_configured(),
        "gemini_model": get_gemini_model(),
        "rag_engine": f"{EMBED_MODEL} + sqlite-cosine",
        "cached_page_vectors": count_page_embeddings(),
        "documents_count": int(docs_count),
    }


# ==================== Profile ====================
@app.get("/api/profile")
def get_profile() -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return format_profile_row(row)


@app.put("/api/profile")
def update_profile(payload: ProfileUpdate) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Profile not found.")

        updated = {
            "name": payload.name.strip() if payload.name and payload.name.strip() else row["name"],
            "roll_no": payload.rollNo.strip() if payload.rollNo is not None else row["roll_no"],
            "year": payload.year if payload.year is not None else row["year"],
            "branch": payload.branch if payload.branch is not None else row["branch"],
            "target_cgpa": payload.targetCgpa if payload.targetCgpa is not None else row["target_cgpa"],
            "current_cgpa": payload.currentCgpa if payload.currentCgpa is not None else row["current_cgpa"],
            "exam_type": payload.examType if payload.examType is not None else row["exam_type"],
            "exam_date": payload.examDate if payload.examDate is not None else row["exam_date"],
            "daily_hours": payload.dailyHours if payload.dailyHours is not None else row["daily_hours"],
            "streak_days": payload.streakDays if payload.streakDays is not None else row["streak_days"],
            "updated_at": utc_now_iso(),
        }

        conn.execute(
            """
            UPDATE profiles SET
                name = ?, roll_no = ?, year = ?, branch = ?,
                target_cgpa = ?, current_cgpa = ?, exam_type = ?,
                exam_date = ?, daily_hours = ?, streak_days = ?, updated_at = ?
            WHERE id = 1
            """,
            (
                updated["name"],
                updated["roll_no"],
                updated["year"],
                updated["branch"],
                updated["target_cgpa"],
                updated["current_cgpa"],
                updated["exam_type"],
                updated["exam_date"],
                updated["daily_hours"],
                updated["streak_days"],
                updated["updated_at"],
            ),
        )
        conn.commit()
        refreshed = conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone()
    return format_profile_row(refreshed)


# ==================== Documents ====================
@app.get("/api/documents")
def list_documents(subject_code: Optional[str] = None) -> list[dict[str, Any]]:
    with get_connection() as conn:
        if subject_code:
            rows = conn.execute(
                """
                SELECT id, subject_code, filename, source_type, file_size, page_count, active, uploaded_at
                FROM documents
                WHERE subject_code = ?
                ORDER BY CASE source_type WHEN 'personal' THEN 0 ELSE 1 END, uploaded_at DESC
                """,
                (subject_code,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT id, subject_code, filename, source_type, file_size, page_count, active, uploaded_at
                FROM documents
                ORDER BY CASE source_type WHEN 'personal' THEN 0 ELSE 1 END, uploaded_at DESC
                """
            ).fetchall()
    return [format_document_meta(r) for r in rows]


@app.post("/api/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    subject_code: str = Form("PH-101"),
) -> dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    safe_name = _safe_filename(file.filename or "notes.pdf")
    doc_id = f"doc-{uuid.uuid4().hex[:10]}"
    stored_path = UPLOADS_DIR / f"{doc_id}_{safe_name}"
    stored_path.write_bytes(raw_bytes)

    pages = extract_pages(raw_bytes, safe_name)
    file_size = format_file_size(len(raw_bytes))
    uploaded_at = utc_now_iso()[:10]
    clean_subject = (subject_code or "PH-101").strip().upper()

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO documents (
                id, subject_code, filename, source_type, file_size,
                page_count, pages_json, active, uploaded_at
            ) VALUES (?, ?, ?, 'personal', ?, ?, ?, 1, ?)
            """,
            (
                doc_id,
                clean_subject,
                safe_name,
                file_size,
                len(pages),
                json.dumps(pages, ensure_ascii=False),
                uploaded_at,
            ),
        )
        conn.commit()

    # Vector-index newly uploaded PDF pages immediately (non-fatal if offline/rate-limited)
    try:
        index_document_embeddings(doc_id, pages)
    except Exception:
        pass

    return {
        "id": doc_id,
        "name": safe_name,
        "subjectCode": clean_subject,
        "sourceType": "personal",
        "pages": len(pages),
        "size": file_size,
        "uploadedAt": uploaded_at,
        "indexed": True,
        "active": True,
    }


@app.patch("/api/documents/{doc_id}/toggle")
def toggle_document(doc_id: str) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, subject_code, filename, source_type, file_size, page_count, active, uploaded_at
            FROM documents WHERE id = ?
            """,
            (doc_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Document not found.")

        next_active = 0 if row["active"] else 1
        conn.execute("UPDATE documents SET active = ? WHERE id = ?", (next_active, doc_id))
        conn.commit()
        updated = conn.execute(
            """
            SELECT id, subject_code, filename, source_type, file_size, page_count, active, uploaded_at
            FROM documents WHERE id = ?
            """,
            (doc_id,),
        ).fetchone()
    return format_document_meta(updated)


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, filename, source_type FROM documents WHERE id = ?",
            (doc_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Document not found.")
        if row["source_type"] == "pec_official":
            raise HTTPException(
                status_code=400,
                detail="PEC official course packs cannot be deleted; toggle them off instead.",
            )
        conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
        conn.commit()
    delete_embeddings_for_doc(doc_id)

    # Clean up saved upload from disk if present
    for path in UPLOADS_DIR.glob(f"{doc_id}_*"):
        try:
            path.unlink(missing_ok=True)
        except OSError:
            pass

    return {"deleted": True, "id": doc_id}


# ==================== Study Blocks ====================
@app.get("/api/blocks")
def list_blocks() -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM study_blocks").fetchall()
    return [format_block_row(r) for r in rows]


@app.post("/api/blocks")
def create_block(payload: BlockCreate) -> dict[str, Any]:
    block_id = f"blk-{int(time.time() * 1000)}"
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO study_blocks (
                id, subject_code, title, time_range, duration_mins,
                block_type, status, completed, impact
            ) VALUES (?, ?, ?, ?, ?, ?, 'upcoming', 0, ?)
            """,
            (
                block_id,
                payload.subjectCode.strip().upper(),
                payload.title.strip(),
                payload.timeRange.strip(),
                payload.durationMins,
                payload.type.strip(),
                payload.impact.strip(),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM study_blocks WHERE id = ?", (block_id,)).fetchone()
    return format_block_row(row)


@app.patch("/api/blocks/{block_id}/toggle")
def toggle_block(block_id: str) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM study_blocks WHERE id = ?", (block_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Study block not found.")

        next_completed = 0 if row["completed"] else 1
        next_status = (
            "completed"
            if next_completed
            else ("active" if row["block_type"] == "Active Now" else "upcoming")
        )
        conn.execute(
            "UPDATE study_blocks SET completed = ?, status = ? WHERE id = ?",
            (next_completed, next_status, block_id),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM study_blocks WHERE id = ?", (block_id,)).fetchone()
    return format_block_row(updated)


# ==================== PYQ Progress ====================
@app.get("/api/pyqs/solved")
def list_solved_pyqs() -> list[str]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT pyq_id FROM pyq_progress WHERE solved = 1 ORDER BY solved_at DESC"
        ).fetchall()
    return [r["pyq_id"] for r in rows]


@app.post("/api/pyqs/{pyq_id}/toggle")
def toggle_pyq(pyq_id: str, payload: Optional[PyqToggleBody] = None) -> dict[str, Any]:
    subject_code = (payload.subjectCode if payload and payload.subjectCode else "PH-101").strip().upper()
    now = utc_now_iso()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT pyq_id, solved FROM pyq_progress WHERE pyq_id = ?",
            (pyq_id,),
        ).fetchone()
        if row:
            next_solved = 0 if row["solved"] else 1
            conn.execute(
                "UPDATE pyq_progress SET solved = ?, solved_at = ? WHERE pyq_id = ?",
                (next_solved, now, pyq_id),
            )
        else:
            next_solved = 1
            conn.execute(
                "INSERT INTO pyq_progress (pyq_id, subject_code, solved, solved_at) VALUES (?, ?, 1, ?)",
                (pyq_id, subject_code, now),
            )
        conn.commit()
        solved_rows = conn.execute(
            "SELECT pyq_id FROM pyq_progress WHERE solved = 1 ORDER BY solved_at DESC"
        ).fetchall()

    return {
        "pyqId": pyq_id,
        "solved": bool(next_solved),
        "solvedPyqIds": [r["pyq_id"] for r in solved_rows],
    }


# ==================== Authentication ====================
@app.post("/api/auth/signup")
def auth_signup(payload: AuthSignupRequest) -> dict[str, Any]:
    name = payload.name.strip()
    email = payload.email.strip().lower()
    if not name:
        raise HTTPException(status_code=400, detail="Please enter your full name.")
    if not _EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    if get_user_by_email(email) is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    pw_hash, salt = _hash_password(payload.password)
    user_id = f"usr-{uuid.uuid4().hex[:12]}"
    try:
        user = create_user(
            user_id=user_id,
            name=name,
            email=email,
            password_hash=pw_hash,
            salt=salt,
            roll_no=payload.rollNo or "",
            year=payload.year or "1st Year",
            branch=payload.branch or "CSE",
        )
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    token = _create_session_token(user["id"], user["email"])
    return {"token": token, "user": user}


@app.post("/api/auth/login")
def auth_login(payload: AuthLoginRequest) -> dict[str, Any]:
    email = payload.email.strip().lower()
    row = get_user_by_email(email)
    if not row or not _verify_password(payload.password, row["password_hash"], row["salt"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    user = format_user_row(row)
    token = _create_session_token(user["id"], user["email"])
    return {"token": token, "user": user}


@app.get("/api/auth/me")
def auth_me(authorization: Optional[str] = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing authentication token.")
    token = authorization.split(" ", 1)[1].strip()
    claims = _decode_session_token(token)
    if not claims or not claims.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    row = get_user_by_id(str(claims["sub"]))
    if not row:
        raise HTTPException(status_code=401, detail="Account not found.")
    return {"user": format_user_row(row)}


# ==================== AI Engine Endpoints (Gemini 3.1 Flash Lite) ====================
@app.post("/api/ai/explain")
async def ai_explain(
    subject_code: str = Form("PH-101"),
    topic: str = Form(""),
    query: str = Form(...),
    history: str = Form("[]"),
    student_year: str = Form("1st Year"),
    student_branch: str = Form("CSE"),
    enrolled_subjects: str = Form("[]"),
    image: Optional[UploadFile] = File(None),
) -> dict[str, Any]:
    img_bytes: Optional[bytes] = None
    img_mime: Optional[str] = None
    img_name: Optional[str] = None

    if image is not None:
        raw = await image.read()
        if len(raw) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=400, detail="Uploaded photo exceeds 5 MB limit.")
        if raw:
            img_bytes = raw
            img_mime = image.content_type or "image/png"
            img_name = _safe_filename(image.filename or "student_doubt.png")

    parsed_history: list[dict[str, str]] = []
    try:
        loaded = json.loads(history or "[]")
        if isinstance(loaded, list):
            parsed_history = [item for item in loaded[-12:] if isinstance(item, dict)]
    except json.JSONDecodeError:
        parsed_history = []

    parsed_enrolled: list[str] = []
    try:
        loaded_sub = json.loads(enrolled_subjects or "[]")
        if isinstance(loaded_sub, list):
            parsed_enrolled = [str(s).strip().upper() for s in loaded_sub if str(s).strip()]
    except json.JSONDecodeError:
        parsed_enrolled = []

    return explain_topic(
        subject_code=subject_code,
        topic=topic,
        query=query,
        image_bytes=img_bytes,
        image_mime=img_mime,
        image_name=img_name,
        history=parsed_history,
        student_year=student_year,
        student_branch=student_branch,
        enrolled_subjects=parsed_enrolled,
    )


@app.post("/api/ai/quiz")
def ai_quiz(payload: QuizRequest) -> dict[str, Any]:
    return generate_quiz(
        subject_code=payload.subject_code,
        topic=payload.topic,
        count=payload.count,
        student_year=payload.student_year,
        student_branch=payload.student_branch,
    )


@app.post("/api/ai/flashcards")
def ai_flashcards(payload: FlashcardsRequest) -> dict[str, Any]:
    return generate_flashcards(
        subject_code=payload.subject_code,
        topic=payload.topic,
        count=payload.count,
        student_year=payload.student_year,
        student_branch=payload.student_branch,
    )


@app.post("/api/ai/cheatsheet")
def ai_cheatsheet(payload: CheatSheetRequest) -> dict[str, Any]:
    return generate_cheatsheet(
        subject_code=payload.subject_code,
        topic=payload.topic,
        student_year=payload.student_year,
        student_branch=payload.student_branch,
    )


@app.post("/api/ai/solve-board")
def ai_solve_board(payload: SolveBoardRequest) -> dict[str, Any]:
    return solve_whiteboard(
        subject_code=payload.subject_code,
        room_name=payload.room_name,
        image_data_url=payload.image_data_url,
        question=payload.question or "",
    )


@app.post("/api/ai/timetable")
def ai_timetable(payload: TimetableRequest) -> dict[str, Any]:
    return generate_timetable(
        subjects=payload.subjects,
        exams=payload.exams,
        target_cgpa=payload.target_cgpa,
        daily_hours=payload.daily_hours,
        completed_titles=payload.completed_titles,
    )


@app.post("/api/ai/room-summary")
async def ai_room_summary(
    room_code: str = Form(...),
    subject_code: str = Form("PH-101"),
    file: Optional[UploadFile] = File(None),
) -> dict[str, Any]:
    filename = f"{subject_code}_Shared_Notes.pdf"
    parsed_pages: Optional[list[dict[str, Any]]] = None

    if file is not None:
        raw = await file.read()
        if raw:
            filename = _safe_filename(file.filename or filename)
            parsed_pages = extract_pages(raw, filename)

    summary = summarize_room_pdf(
        room_code=room_code.strip().upper(),
        subject_code=subject_code.strip().upper(),
        filename=filename,
        pages=parsed_pages,
    )

    # Persist latest shared summary if room exists
    with get_connection() as conn:
        exists = conn.execute(
            "SELECT code FROM study_rooms WHERE code = ?",
            (room_code.strip().upper(),),
        ).fetchone()
        if exists:
            conn.execute(
                """
                UPDATE study_rooms
                SET shared_pdf_name = ?, shared_summary_json = ?
                WHERE code = ?
                """,
                (
                    summary["filename"],
                    json.dumps(summary, ensure_ascii=False),
                    room_code.strip().upper(),
                ),
            )
            conn.commit()

    return summary


# ==================== Study Rooms (REST + WebSocket) ====================
@app.get("/api/rooms")
def list_study_rooms() -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM study_rooms ORDER BY created_at DESC").fetchall()
    out: list[dict[str, Any]] = []
    for r in rows:
        try:
            summary_obj = json.loads(r["shared_summary_json"] or "{}")
        except json.JSONDecodeError:
            summary_obj = {}
        out.append(
            {
                "code": r["code"],
                "name": r["name"],
                "subjectCode": r["subject_code"],
                "sharedPdfName": r["shared_pdf_name"] or "",
                "sharedSummary": summary_obj,
                "createdAt": r["created_at"],
            }
        )
    return out


@app.post("/api/rooms")
def create_study_room(payload: StudyRoomCreate) -> dict[str, Any]:
    code = (payload.code or f"PEC-{uuid.uuid4().int % 9000 + 1000}").strip().upper()
    subject_code = payload.subjectCode.strip().upper()
    name = payload.name.strip()
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR IGNORE INTO study_rooms (code, name, subject_code, shared_pdf_name, shared_summary_json, created_at)
            VALUES (?, ?, ?, '', '{}', ?)
            """,
            (code, name, subject_code, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM study_rooms WHERE code = ?", (code,)).fetchone()
    return {
        "code": row["code"],
        "name": row["name"],
        "subjectCode": row["subject_code"],
        "sharedPdfName": row["shared_pdf_name"] or "",
        "sharedSummary": {},
        "createdAt": row["created_at"],
    }


@app.websocket("/ws/room/{room_code}")
async def ws_study_room(
    websocket: WebSocket,
    room_code: str,
    user: str = "Student",
    subject: str = "PH-101",
) -> None:
    room = await room_manager.connect(websocket, room_code, user, subject)
    try:
        while True:
            data = await websocket.receive_json()
            if isinstance(data, dict):
                await room_manager.handle_message(room, websocket, data)
    except WebSocketDisconnect:
        await room_manager.disconnect(websocket, room_code)
    except Exception:
        await room_manager.disconnect(websocket, room_code)


