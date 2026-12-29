"""Automated API & backend smoke tests for PEC-SAARTHI + SAARTHI TUBE."""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Isolate tests from production .env / Neon DB so tests always run safely against local SQLite
os.environ.pop("DATABASE_URL", None)
import dotenv  # noqa: E402
dotenv.load_dotenv = lambda *args, **kwargs: False

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi import HTTPException
from fastapi.testclient import TestClient

import main as app_main
from database import get_cached_youtube_note, save_youtube_note


def test_health_and_documents():
    with TestClient(app_main.app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        body = health.json()
        assert body["status"] == "ok"
        assert body["documents_count"] >= 1

        docs = client.get("/api/documents")
        assert docs.status_code == 200
        assert isinstance(docs.json(), list)


def test_youtube_video_level_db_cache():
    with TestClient(app_main.app) as client:
        sample_vid = "rB83DpBJQsE"
        sample_pack = {
            "videoId": sample_vid,
            "videoUrl": f"https://www.youtube.com/watch?v={sample_vid}",
            "title": "Maxwell Equations Test Lecture",
            "channel": "3Blue1Brown",
            "tldr": "Visual overview of divergence and curl.",
            "shortNotes": [
                {"timestamp": "01:20", "seconds": 80, "heading": "Divergence", "bullets": ["Flux per unit volume"]}
            ],
            "keyFormulas": [],
            "examTips": [],
            "flashcards": [],
            "quiz": [],
            "transcriptUsed": True,
            "transcriptSource": "youtube",
            "aiFallback": False,
        }
        save_youtube_note(
            note_id=f"yt-{sample_vid}-test",
            video_id=sample_vid,
            video_url=sample_pack["videoUrl"],
            title=sample_pack["title"],
            channel=sample_pack["channel"],
            subject_code="PH-101",
            transcript_source="youtube",
            summary_payload=sample_pack,
            user_id="test",
        )
        cached_row = get_cached_youtube_note(sample_vid, "PH-101")
        assert cached_row is not None
        assert cached_row["videoId"] == sample_vid

        res = client.post(
            "/api/youtube/analyze",
            json={"url": sample_pack["videoUrl"], "subjectCode": "PH-101"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["cached"] is True
        assert data["estimatedTokens"] == 0
        assert data["title"] == "Maxwell Equations Test Lecture"

        # Chrome extension sends auto-extracted transcript — must STILL hit DB cache unless forceRefresh=True
        ext_res = client.post(
            "/api/youtube/analyze",
            json={
                "url": sample_pack["videoUrl"],
                "subjectCode": "GENERAL",
                "transcript": "[00:05] Divergence measures outward flux...",
            },
        )
        assert ext_res.status_code == 200
        ext_data = ext_res.json()
        assert ext_data["cached"] is True
        assert ext_data["estimatedTokens"] == 0


def test_ai_rate_limiter_enforces_429():
    app_main._RATE_BUCKETS.clear()
    for _ in range(3):
        app_main._enforce_rate_limit(None, "unit_test_bucket", max_requests=3, window_seconds=60)
    try:
        app_main._enforce_rate_limit(None, "unit_test_bucket", max_requests=3, window_seconds=60)
        assert False, "Expected HTTPException 429"
    except HTTPException as exc:
        assert exc.status_code == 429
    finally:
        app_main._RATE_BUCKETS.clear()


def test_academic_guardrail_blocks_music_videos():
    from youtube_engine import _detect_non_educational_video

    blocked = _detect_non_educational_video(
        "Kali Kali Zulfon Ke Phande Na (Complete Original Version)",
        "Nusrat Fateh Ali Khan - Topic",
    )
    assert blocked, "Music Topic channel should be blocked by academic guardrail"

    blocked_trailer = _detect_non_educational_video(
        "Avengers Official Trailer 2027",
        "Marvel Entertainment",
    )
    assert blocked_trailer, "Movie trailer should be blocked by academic guardrail"

    allowed = _detect_non_educational_video(
        "Divergence and curl: The language of Maxwell's equations",
        "3Blue1Brown",
    )
    assert allowed == "", "Real physics lecture must pass academic guardrail"


if __name__ == "__main__":
    test_health_and_documents()
    test_youtube_video_level_db_cache()
    test_ai_rate_limiter_enforces_429()
    test_academic_guardrail_blocks_music_videos()
    print("ALL 4 PEC-SAARTHI BACKEND SMOKE TESTS PASSED!")
