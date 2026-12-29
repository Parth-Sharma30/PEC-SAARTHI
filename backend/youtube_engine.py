"""SAARTHI TUBE — YouTube lecture transcript extraction & Gemini study-pack engine."""

from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
from typing import Any

from ai_engine import _call_gemini_json_with_reason, build_saarthi_persona

try:
    from youtube_transcript_api import YouTubeTranscriptApi
except ImportError:  # pragma: no cover
    YouTubeTranscriptApi = None  # type: ignore[assignment]


_YT_ID_PATTERNS = [
    re.compile(r"(?:v=|/v/|/embed/|/shorts/|youtu\.be/)([A-Za-z0-9_-]{11})"),
    re.compile(r"^([A-Za-z0-9_-]{11})$"),
]


def extract_youtube_id(url_or_id: str) -> str:
    raw = (url_or_id or "").strip()
    if not raw:
        return ""
    for pat in _YT_ID_PATTERNS:
        m = pat.search(raw)
        if m:
            return m.group(1)
    return ""


def format_timestamp(seconds: float | int) -> str:
    sec = max(0, int(seconds))
    hrs, rem = divmod(sec, 3600)
    mins, secs = divmod(rem, 60)
    if hrs > 0:
        return f"{hrs}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def parse_timestamp_to_seconds(ts: str) -> int:
    parts = [p.strip() for p in (ts or "").split(":") if p.strip().isdigit()]
    if len(parts) == 3:
        return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
    if len(parts) == 2:
        return int(parts[0]) * 60 + int(parts[1])
    if len(parts) == 1:
        return int(parts[0])
    return 0


def fetch_youtube_metadata(video_id: str) -> dict[str, str]:
    """Fetch video title, channel name, and thumbnail via public oEmbed."""
    watch_url = f"https://www.youtube.com/watch?v={video_id}"
    thumb_url = f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    oembed_url = (
        "https://www.youtube.com/oembed?"
        + urllib.parse.urlencode({"url": watch_url, "format": "json"})
    )
    try:
        req = urllib.request.Request(
            oembed_url,
            headers={"User-Agent": "PEC-SAARTHI-Tube/1.0"},
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
        return {
            "title": str(data.get("title") or f"YouTube Lecture ({video_id})").strip(),
            "channel": str(data.get("author_name") or "YouTube").strip(),
            "thumbnail": str(data.get("thumbnail_url") or thumb_url).strip(),
            "videoUrl": watch_url,
        }
    except Exception as exc:
        print(f"[SAARTHI-TUBE] oEmbed metadata fallback for {video_id}: {exc}", flush=True)
        return {
            "title": f"YouTube Lecture ({video_id})",
            "channel": "YouTube",
            "thumbnail": thumb_url,
            "videoUrl": watch_url,
        }


def fetch_youtube_transcript(video_id: str) -> tuple[list[dict[str, Any]], str]:
    """Fetch timestamped transcript segments using youtube-transcript-api (v1.x or legacy)."""
    if YouTubeTranscriptApi is None:
        return [], "package_missing"

    raw_items: list[Any] = []
    langs = ["en", "en-US", "en-GB", "en-IN", "hi"]
    try:
        api = YouTubeTranscriptApi()
        if hasattr(api, "fetch"):
            try:
                fetched = api.fetch(video_id, languages=langs)
            except Exception:
                tlist = api.list(video_id)
                first_t = next(iter(tlist), None)
                fetched = first_t.fetch() if first_t is not None else []
            raw_items = list(fetched)
        elif hasattr(YouTubeTranscriptApi, "get_transcript"):
            raw_items = YouTubeTranscriptApi.get_transcript(video_id, languages=langs)
    except Exception as exc:
        print(f"[SAARTHI-TUBE] Transcript fetch failed for {video_id}: {exc}", flush=True)
        return [], "unavailable"

    segments: list[dict[str, Any]] = []
    for item in raw_items:
        if isinstance(item, dict):
            start = float(item.get("start", 0))
            text = str(item.get("text", "")).strip()
        else:
            start = float(getattr(item, "start", 0))
            text = str(getattr(item, "text", "")).strip()
        cleaned = re.sub(r"\s+", " ", text).strip()
        if cleaned:
            segments.append(
                {
                    "start": int(start),
                    "timestamp": format_timestamp(start),
                    "text": cleaned,
                }
            )
    if not segments:
        return [], "empty"
    return segments, "youtube_transcript"


def _condense_transcript(segments: list[dict[str, Any]], max_chars: int = 24000) -> str:
    """Group transcript segments into ~20-second timestamped blocks for clean Gemini grounding."""
    if not segments:
        return ""
    blocks: list[str] = []
    cur_start = segments[0]["start"]
    cur_ts = segments[0]["timestamp"]
    buf: list[str] = []
    for seg in segments:
        if seg["start"] - cur_start >= 25 and buf:
            blocks.append(f"[{cur_ts}] " + " ".join(buf))
            cur_start = seg["start"]
            cur_ts = seg["timestamp"]
            buf = []
        buf.append(seg["text"])
    if buf:
        blocks.append(f"[{cur_ts}] " + " ".join(buf))

    full_text = "\n".join(blocks)
    if len(full_text) <= max_chars:
        return full_text

    # Uniformly sample across start, middle, and end so the whole lecture is covered
    head = full_text[: int(max_chars * 0.45)]
    mid_start = max(0, len(full_text) // 2 - int(max_chars * 0.15))
    mid = full_text[mid_start : mid_start + int(max_chars * 0.30)]
    tail = full_text[-int(max_chars * 0.25) :]
    return f"{head}\n...\n{mid}\n...\n{tail}"


def _normalize_study_pack(
    ai_data: dict[str, Any] | None,
    meta: dict[str, str],
    video_id: str,
    transcript_used: bool,
    transcript_source: str,
    reason: str = "",
) -> dict[str, Any]:
    if not ai_data:
        msg = (
            "GEMINI_API_KEY is not configured on the server yet."
            if reason == "missing_key"
            else "Gemini was temporarily busy while building your video study pack. Please click Analyze again."
        )
        return {
            "videoId": video_id,
            "videoUrl": meta["videoUrl"],
            "title": meta["title"],
            "channel": meta["channel"],
            "thumbnail": meta["thumbnail"],
            "transcriptUsed": transcript_used,
            "transcriptSource": transcript_source,
            "tldr": msg,
            "shortNotes": [
                {
                    "timestamp": "00:00",
                    "seconds": 0,
                    "heading": "Video Overview",
                    "bullets": [msg],
                }
            ],
            "keyFormulas": [],
            "flashcards": [],
            "quiz": [],
            "diagram": None,
            "examTips": [],
            "aiFallback": True,
        }

    notes_out: list[dict[str, Any]] = []
    for item in (ai_data.get("shortNotes") or []):
        if not isinstance(item, dict):
            continue
        ts = str(item.get("timestamp") or "00:00").strip()
        secs = item.get("seconds")
        if not isinstance(secs, (int, float)):
            secs = parse_timestamp_to_seconds(ts)
        bullets = [str(b).strip() for b in (item.get("bullets") or []) if str(b).strip()]
        if item.get("heading") or bullets:
            notes_out.append(
                {
                    "timestamp": ts,
                    "seconds": max(0, int(secs)),
                    "heading": str(item.get("heading") or "Key Concept").strip(),
                    "bullets": bullets[:6],
                }
            )

    formulas_out: list[dict[str, str]] = []
    for f in (ai_data.get("keyFormulas") or []):
        if isinstance(f, dict) and (f.get("name") or f.get("formula")):
            formulas_out.append(
                {
                    "name": str(f.get("name") or "Key Formula").strip(),
                    "formula": str(f.get("formula") or "").strip(),
                    "note": str(f.get("note") or "").strip(),
                }
            )

    cards_out: list[dict[str, Any]] = []
    for c in (ai_data.get("flashcards") or []):
        if isinstance(c, dict) and c.get("front") and c.get("back"):
            ts = str(c.get("timestamp") or "00:00").strip()
            cards_out.append(
                {
                    "front": str(c["front"]).strip(),
                    "back": str(c["back"]).strip(),
                    "timestamp": ts,
                    "seconds": parse_timestamp_to_seconds(ts),
                }
            )

    quiz_out: list[dict[str, Any]] = []
    for q in (ai_data.get("quiz") or []):
        if not isinstance(q, dict) or not q.get("question"):
            continue
        opts = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()][:4]
        if len(opts) < 2:
            continue
        try:
            idx = int(q.get("correctIndex", 0))
        except (TypeError, ValueError):
            idx = 0
        idx = max(0, min(len(opts) - 1, idx))
        ts = str(q.get("timestamp") or "00:00").strip()
        quiz_out.append(
            {
                "question": str(q["question"]).strip(),
                "options": opts,
                "correctIndex": idx,
                "explanation": str(q.get("explanation") or "").strip(),
                "timestamp": ts,
                "seconds": parse_timestamp_to_seconds(ts),
            }
        )

    diagram = ai_data.get("diagram")
    if isinstance(diagram, dict):
        mermaid_code = str(diagram.get("mermaid") or "").strip()
        if mermaid_code.startswith("```"):
            mermaid_code = re.sub(r"^```(?:mermaid)?\s*", "", mermaid_code)
            mermaid_code = re.sub(r"\s*```$", "", mermaid_code).strip()
        nodes = [n for n in (diagram.get("nodes") or []) if isinstance(n, dict) and n.get("label")]
        diagram = (
            {
                "title": str(diagram.get("title") or f"{meta['title']} — Concept Flow").strip(),
                "mermaid": mermaid_code,
                "nodes": nodes[:7],
            }
            if (mermaid_code or nodes)
            else None
        )
    else:
        diagram = None

    exam_tips = [str(t).strip() for t in (ai_data.get("examTips") or []) if str(t).strip()][:4]

    return {
        "videoId": video_id,
        "videoUrl": meta["videoUrl"],
        "title": meta["title"],
        "channel": meta["channel"],
        "thumbnail": meta["thumbnail"],
        "transcriptUsed": transcript_used,
        "transcriptSource": transcript_source,
        "tldr": str(ai_data.get("tldr") or f"Structured study notes for {meta['title']}.").strip(),
        "shortNotes": notes_out,
        "keyFormulas": formulas_out[:8],
        "flashcards": cards_out[:10],
        "quiz": quiz_out[:6],
        "diagram": diagram,
        "examTips": exam_tips,
        "aiFallback": False,
    }


_ACADEMIC_OVERRIDE_RE = re.compile(
    r"\b(lecture|tutorial|course|explained|physics|math|mathematics|calculus|algebra|algorithm|data structure|"
    r"engineering|theorem|programming|coding|python|c\+\+|java|circuit|quantum|mechanics|chemistry|biology|"
    r"thermodynamics|nptel|mit|stanford|gate|jee|exam|syllabus|chapter|lesson|class|fourier|signal|acoustics|"
    r"machine learning|neural network|database|sql|operating system|compiler|history|economics)\b",
    re.IGNORECASE,
)

_NON_EDU_CHANNEL_RE = re.compile(
    r"(-\s*topic$|\b(t-series|sony music|zee music|yrf|tips official|saregama|vevo|coke studio|"
    r"speed records|desi melodies|universal music|warner music|atlantic records)\b)",
    re.IGNORECASE,
)

_NON_EDU_TITLE_RE = re.compile(
    r"\b(official music video|official video|official audio|lyrical video|full song|audio song|video song|"
    r"qawwali|ghazal|remix|mashup|lofi|lo-fi|jukebox|unplugged|karaoke|cover song|ringtone|"
    r"official trailer|movie trailer|teaser|stand-up comedy|standup comedy|prank|roast|gameplay|"
    r"funny moments|daily vlog|unboxing|music video)\b",
    re.IGNORECASE,
)


def _detect_non_educational_video(title: str, channel: str) -> str:
    """Zero-token metadata guardrail: reject obvious music/entertainment videos before calling Gemini."""
    t = (title or "").strip()
    c = (channel or "").strip()
    if _ACADEMIC_OVERRIDE_RE.search(t):
        return ""
    if _NON_EDU_CHANNEL_RE.search(c):
        return (
            f'"{t or "This video"}" appears to be a music/entertainment track ({c}), not an academic lecture. '
            "SAARTHI TUBE is built for study lectures, tutorials, and exam prep — please paste a study video URL!"
        )
    if _NON_EDU_TITLE_RE.search(t):
        return (
            f'"{t}" looks like a music or entertainment video rather than a study lecture. '
            "Please paste an academic lecture, tutorial, or engineering explainer URL."
        )
    return ""


def analyze_youtube_video(
    url_or_id: str,
    transcript_override: str = "",
    subject_code: str = "GENERAL",
    student_year: str = "1st Year",
    student_branch: str = "CSE",
    title_override: str = "",
    channel_override: str = "",
) -> dict[str, Any]:
    video_id = extract_youtube_id(url_or_id)
    if not video_id:
        raise ValueError("Please provide a valid YouTube video URL or 11-character video ID.")

    meta = fetch_youtube_metadata(video_id)
    if title_override.strip():
        meta["title"] = title_override.strip()
    if channel_override.strip():
        meta["channel"] = channel_override.strip()

    blocked_reason = _detect_non_educational_video(meta.get("title", ""), meta.get("channel", ""))
    if blocked_reason:
        raise ValueError(blocked_reason)

    clean_override = (transcript_override or "").strip()
    if clean_override:
        transcript_text = clean_override[:26000]
        transcript_used = True
        transcript_source = "browser_transcript"
    else:
        segments, src = fetch_youtube_transcript(video_id)
        if segments:
            transcript_text = _condense_transcript(segments)
            transcript_used = True
            transcript_source = src
        else:
            transcript_text = ""
            transcript_used = False
            transcript_source = "title_guided"

    persona = build_saarthi_persona(student_year, student_branch)
    source_section = (
        f"TIMESTAMPED VIDEO TRANSCRIPT:\n{transcript_text}"
        if transcript_used
        else (
            "NOTE: Automated captions were unavailable for this video on the server. "
            "Use the exact video title, channel, and engineering curriculum knowledge to produce a crisp, "
            "accurate study pack for this topic (use logical approximate timestamps like 00:00, 03:00, 06:00)."
        )
    )

    prompt = f"""{persona}

TASK: You are **SAARTHI TUBE**, the YouTube Study Companion for PEC-SAARTHI.
First check if this video is educational/academic (a lecture, tutorial, coding walkthrough, science/math/engineering explainer, or study talk).
If it is clearly a music track, song, comedy skit, movie trailer, gaming stream, prank, or non-educational entertainment vlog, set "isEducational": false and explain briefly in "nonEducationalReason" (leave notes/flashcards/quiz empty).
Otherwise, convert this YouTube study lecture into a high-yield, exam-ready study pack.

VIDEO TITLE: {meta['title']}
CHANNEL: {meta['channel']}
SUBJECT CODE: {subject_code}

{source_section}

Return ONLY valid JSON with this EXACT schema:
{{
  "isEducational": true,
  "nonEducationalReason": "",
  "tldr": "2 crisp sentences summarizing the core concept taught in this lecture.",
  "shortNotes": [
    {{
      "timestamp": "01:20",
      "seconds": 80,
      "heading": "Short section title",
      "bullets": ["Concise, high-yield bullet with clean Unicode math if applicable", "Second bullet"]
    }}
  ],
  "keyFormulas": [
    {{
      "name": "Formula or Law name",
      "formula": "Clean Unicode formula (e.g. ∇×B = μ₀J + μ₀ε₀ ∂E/∂t)",
      "note": "When to apply it"
    }}
  ],
  "flashcards": [
    {{
      "front": "Sharp recall question or term",
      "back": "Concise, clear answer (1-2 sentences)",
      "timestamp": "02:45"
    }}
  ],
  "quiz": [
    {{
      "question": "Conceptual or numerical MCQ based on the video",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "1-sentence explanation of why this option is right.",
      "timestamp": "04:10"
    }}
  ],
  "diagram": {{
    "title": "Visual concept flow for this lecture",
    "mermaid": "flowchart TD\\n    A[\\\"Input Concept\\\"] --> B[\\\"Core Mechanism\\\"] --> C[\\\"Final Result\\\"]",
    "nodes": [
      {{"label": "Step 1", "detail": "Short detail"}},
      {{"label": "Step 2", "detail": "Short detail"}},
      {{"label": "Step 3", "detail": "Short detail"}}
    ]
  }},
  "examTips": [
    "High-yield PEC mid-sem/end-sem tip from this lecture"
  ]
}}

RULES:
- Produce 4 to 7 `shortNotes` sections covering the lecture chronologically with real timestamps from the transcript.
- Produce 6 to 8 `flashcards` and 5 `quiz` MCQs.
- In `diagram.mermaid`, use valid Mermaid `flowchart TD` or `flowchart LR` syntax with double-quoted node labels `A["Label"]` and NO parentheses/braces inside unquoted IDs.
- Keep everything crisp, scannable, and exam-focused for a {student_year} {student_branch} student."""

    ai_data, reason = _call_gemini_json_with_reason(prompt, temperature=0.3)
    if isinstance(ai_data, dict) and ai_data.get("isEducational") is False:
        reason_text = str(ai_data.get("nonEducationalReason") or "").strip()
        raise ValueError(
            reason_text
            or "This video doesn't look like an educational lecture or tutorial. Please paste a study video URL!"
        )
    pack = _normalize_study_pack(
        ai_data=ai_data,
        meta=meta,
        video_id=video_id,
        transcript_used=transcript_used,
        transcript_source=transcript_source,
        reason=reason,
    )
    pack["transcriptPreview"] = transcript_text[:4000] if transcript_used else ""
    return pack


def ask_youtube_video(
    video_id: str,
    title: str,
    question: str,
    notes_summary: str = "",
    transcript_snippet: str = "",
    current_seconds: int = 0,
    student_year: str = "1st Year",
    student_branch: str = "CSE",
) -> dict[str, Any]:
    persona = build_saarthi_persona(student_year, student_branch)
    ts_str = format_timestamp(current_seconds)
    prompt = f"""{persona}

TASK: You are **SAARTHI TUBE**, answering a student's live doubt while watching a YouTube study video.

VIDEO TITLE: {title} (ID: {video_id})
CURRENT TIMESTAMP: [{ts_str}]
VIDEO NOTES CONTEXT:
{(notes_summary or '')[:6000]}

TRANSCRIPT EXCERPT:
{(transcript_snippet or '')[:6000]}

STUDENT QUESTION:
{question}

Return ONLY valid JSON:
{{
  "answer": "Clear, direct, step-by-step explanation tailored to the video context and student's question (use clean Unicode math where helpful).",
  "suggestedTimestamp": "{ts_str}",
  "keyTakeaway": "1-line crisp takeaway."
}}"""

    ai_data, reason = _call_gemini_json_with_reason(prompt, temperature=0.35)
    if not ai_data:
        fallback = (
            "GEMINI_API_KEY is not configured on the server."
            if reason == "missing_key"
            else "Gemini was temporarily busy. Please ask your video doubt again in a moment."
        )
        return {
            "answer": fallback,
            "suggestedTimestamp": ts_str,
            "keyTakeaway": "Retry in a moment.",
        }
    return {
        "answer": str(ai_data.get("answer") or "").strip(),
        "suggestedTimestamp": str(ai_data.get("suggestedTimestamp") or ts_str).strip(),
        "keyTakeaway": str(ai_data.get("keyTakeaway") or "").strip(),
    }
