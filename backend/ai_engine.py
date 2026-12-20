"""Grounded & Multimodal Gemini AI engine for PEC-SAARTHI."""

from __future__ import annotations

import base64
import json
import os
import re
from typing import Any, Optional

from dotenv import load_dotenv
from google import genai
from google.genai import types

from database import BACKEND_DIR, get_active_pages_for_subject
from rag_engine import retrieve_relevant_pages

load_dotenv(BACKEND_DIR / ".env")

DEFAULT_MODEL = "gemini-3.1-flash-lite"

SUBJECT_NAMES = {
    "PH-101": "Engineering Physics",
    "ES-2305": "Basic Electrical & Electronics",
    "CS-101": "Programming in C++",
    "MA-101": "Calculus & Linear Algebra",
}

STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "what", "how", "why",
    "when", "where", "which", "into", "about", "your", "are", "was", "were",
    "have", "has", "can", "will", "explain", "solve", "give", "show", "find",
    "write", "notes", "pec", "unit", "exam", "question", "using", "derive",
}

SAARTHI_PERSONA = """You are PEC-SAARTHI, a warm, sharp, flexible AI study buddy for Punjab Engineering College (PEC Chandigarh) students — think Claude/ChatGPT combined with a helpful senior friend who knows PEC exams well.

CORE PERSONA GUIDELINES:
- Primary Grounding + Full LLM Power: Always check the provided PEC syllabus, official notes, PYQs, and uploaded files FIRST and cite them (`filename • p.X`) whenever the topic appears there. Freely use your own LLM knowledge to add intuitive analogies, real-world examples, step-by-step intuition, extra practice problems, or full explanations even when the notes are brief. If a topic is not in the provided PEC files at all, transparently set `inUploadedSources: false` and still deliver a complete, accurate, high-quality answer.
- Friendly & Adaptive Tone: Sound like a helpful, sharp senior/friend at PEC Chandigarh — never robotic, never preachy, never overly rigid. Mirror the student's language and style naturally: if they write in Hinglish (e.g., "bhai yeh easy language mein samjha de"), reply naturally in clear, friendly Hinglish while keeping technical terms and formulas crisp in English/Unicode; if they ask in formal English or request an exam-ready answer, write crisp, full-marks English.
- Flexible Formatting: Match what the student actually asks for — short casual reply for chat or quick doubts, and a structured `study_card` with clean Unicode math for derivations, concepts, numericals, PYQs, or Photo Doubts."""


def _get_api_key() -> str:
    load_dotenv(BACKEND_DIR / ".env", override=False)
    key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not key or key == "your_google_ai_studio_key_here":
        return ""
    return key


def get_gemini_model() -> str:
    load_dotenv(BACKEND_DIR / ".env", override=False)
    return (os.getenv("GEMINI_MODEL") or DEFAULT_MODEL).strip() or DEFAULT_MODEL


def is_gemini_configured() -> bool:
    return bool(_get_api_key())


def _get_client() -> Optional[genai.Client]:
    api_key = _get_api_key()
    if not api_key:
        return None
    return genai.Client(api_key=api_key)


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-zA-Z0-9_]{3,}", (text or "").lower())
    return {w for w in words if w not in STOPWORDS}


def build_grounded_context(
    subject_code: str,
    query: str,
    max_chars: int = 18000,
) -> tuple[str, list[str]]:
    """Retrieve grounded pages via Hybrid Semantic Vector RAG (with keyword fallback)."""
    context_text, used_sources, _method = retrieve_relevant_pages(
        subject_code=subject_code,
        query=query,
        max_chars=max_chars,
        top_k=8,
    )
    return context_text, used_sources


def _parse_json_response(raw_text: str) -> Optional[dict[str, Any]]:
    if not raw_text:
        return None
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
        if not match:
            return None
        try:
            data = json.loads(match.group(0))
            return data if isinstance(data, dict) else None
        except json.JSONDecodeError:
            return None


def _call_gemini_json(
    prompt: str,
    image_bytes: Optional[bytes] = None,
    image_mime: Optional[str] = None,
    temperature: float = 0.3,
) -> Optional[dict[str, Any]]:
    """Invoke Gemini with JSON response mode. Returns None on any error for safe fallback."""
    client = _get_client()
    if client is None:
        return None

    contents: list[Any] = [prompt]
    if image_bytes and image_mime:
        contents.append(types.Part.from_bytes(data=image_bytes, mime_type=image_mime))

    try:
        response = client.models.generate_content(
            model=get_gemini_model(),
            contents=contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=temperature,
            ),
        )
        return _parse_json_response(getattr(response, "text", "") or "")
    except Exception:
        return None


def decode_data_url(data_url: str) -> tuple[Optional[bytes], str]:
    """Decode `data:image/png;base64,...` into (bytes, mime_type)."""
    if not data_url or not isinstance(data_url, str):
        return None, "image/png"
    raw = data_url.strip()
    mime = "image/png"
    if raw.startswith("data:") and "," in raw:
        header, b64_part = raw.split(",", 1)
        mime_match = re.match(r"data:([^;]+)", header)
        if mime_match:
            mime = mime_match.group(1).strip()
    else:
        b64_part = raw
    try:
        return base64.b64decode(b64_part, validate=False), mime
    except Exception:
        return None, mime


def _pick_snippet_pages(subject_code: str, query: str, limit: int = 3) -> list[dict[str, Any]]:
    docs = get_active_pages_for_subject(subject_code)
    q_tokens = _tokenize(query)
    ranked: list[tuple[float, dict[str, Any]]] = []
    for doc in docs:
        for p in doc.get("pages", []):
            text = str(p.get("text") or "").strip()
            if not text:
                continue
            overlap = len(q_tokens & _tokenize(text))
            score = overlap + (0.5 if doc["source_type"] == "personal" else 0.0)
            ranked.append(
                (
                    score,
                    {
                        "filename": doc["filename"],
                        "page": int(p.get("page", 1)),
                        "text": text,
                    },
                )
            )
    ranked.sort(key=lambda x: x[0], reverse=True)
    return [item[1] for item in ranked[:limit]]


_CASUAL_PATTERNS = re.compile(
    r"^\s*(hi+|hello+|hey+|helo+|hola|namaste|sup|yo+|good\s+(morning|afternoon|evening|night)|"
    r"how\s+are\s+you|who\s+are\s+you|thanks?(\s+a\s+lot)?|thank\s+you|ok+|okay|cool|nice|great|bye+|"
    r"kya\s+haal|bhai|bro|what\s+should\s+i\s+study|help\s+me\s+plan|where\s+should\s+i\s+start|"
    r"test|ping)\s*[!?.]*\s*$",
    re.IGNORECASE,
)


def _is_casual_chat(text: str) -> bool:
    return bool(_CASUAL_PATTERNS.match((text or "").strip()))


# ==================== 1. Explain / Chat Smart Router ====================
def explain_topic(
    subject_code: str,
    topic: str,
    query: str,
    image_bytes: Optional[bytes] = None,
    image_mime: Optional[str] = None,
    image_name: Optional[str] = None,
    history: Optional[list[dict[str, str]]] = None,
) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    subj_name = SUBJECT_NAMES.get(code, code)
    effective_query = (query or topic or subj_name).strip()

    rag_query = f"{topic} {effective_query}".strip()
    if history and len(effective_query.split()) <= 8:
        recent_ctx = " ".join(
            str(h.get("content") or h.get("text") or "").strip()[:300]
            for h in history[-2:]
            if isinstance(h, dict)
        ).strip()
        if recent_ctx:
            rag_query = f"{rag_query} {recent_ctx}".strip()

    context_text, sources_used = build_grounded_context(code, rag_query)

    history_block = ""
    if history:
        turns = []
        for h in history[-12:]:
            if not isinstance(h, dict):
                continue
            role = "Student" if str(h.get("role", "user")).lower() == "user" else "PEC-SAARTHI"
            content = str(h.get("content") or h.get("text") or "").strip()[:600]
            if content:
                turns.append(f"{role}: {content}")
        if turns:
            history_block = "Recent Conversation (use for follow-up context):\n" + "\n".join(turns) + "\n\n"

    image_instruction = ""
    if image_bytes:
        image_instruction = (
            f"\nAn image attachment ({image_name or 'student_doubt.png'}) is provided. "
            "ALWAYS choose responseType=\"study_card\". Read any handwritten/printed question, equation, circuit, or diagram in the image and solve it step-by-step.\n"
        )

    prompt = f"""{SAARTHI_PERSONA}

Active Subject Context: {code} ({subj_name})
Active Topic Context: {topic or effective_query}

{history_block}Student Message: {effective_query}
{image_instruction}
CONVERSATION CONTINUITY:
The Recent Conversation transcript above is your active session memory. Always remember and reference what you and the student just discussed, and NEVER say you cannot remember earlier messages in this chat when turns are provided above.

DECIDE RESPONSE TYPE CAREFULLY:
1. Choose "responseType": "chat" when the student sends:
   - a greeting ("hello", "hi", "hey", "namaste")
   - casual English/Hinglish chat, thanks, encouragement, or small talk
   - a meta/planning question ("what should I study next?", "help me plan", "how do I start?")
   - a very short conversational follow-up that does NOT need a full lecture card
   When "responseType": "chat", return a natural, warm, concise reply in "replyText" (2-4 sentences, mirroring the student's language/style, optionally offering a next step for {code}). Do NOT dump a lecture or Maxwell's Equations card on a greeting!

2. Choose "responseType": "study_card" ONLY when the student:
   - explicitly asks to explain a syllabus topic, concept, or theorem
   - asks to derive an equation or prove something
   - asks to solve a numerical/coding problem or PYQ
   - uploads a Photo Doubt image

MATH FORMATTING RULE:
Always use crisp Unicode mathematical symbols (∇, ∂, ∫, ∮, ε₀, μ₀, Φ, →, ⇒, ×, ·, ², ³, √, λ, σ, ω, θ, Δ, ∑, ∏, ≤, ≥, ≠, ±, π, ∞) instead of raw ASCII like `div(E) = rho / eps_0` or `curl(B)`.

GROUNDING & TRANSPARENCY RULE:
- First check the provided `[Source: ...]` PEC / uploaded note pages carefully.
- If the answer IS covered in those pages, set `"inUploadedSources": true`, `"groundingNote": ""`, and cite the exact real filename & page (`"filename.pdf • p.X"`).
- If the student's topic is NOT covered in the provided pages (e.g., an unrelated topic like photosynthesis, Black-Scholes, history, or an uncovered unit), DO NOT refuse and DO NOT invent fake PDF citations! Instead, set:
  - `"inUploadedSources": false`
  - `"groundingNote": "This topic wasn't found in your current PEC syllabus or uploaded files — answered using Gemini AI knowledge."`
  - Use `"citation": "Gemini AI Knowledge"` on every section, and still deliver a complete, accurate, high-quality answer from your own knowledge!
- For pure greetings / casual chat (`responseType: "chat"`), set `"inUploadedSources": true` and `"groundingNote": ""` so greetings stay uncluttered.

Grounded PEC Course Notes:
{context_text or "No active notes found; set inUploadedSources to false and answer directly from Gemini AI knowledge."}

LANGUAGE MIRRORING RULE (HIGH PRIORITY):
Look at the Student Message language right before writing your JSON values:
- If the student wrote in Hinglish (Hindi words written in Roman script like "bhai", "kya", "hai", "mein", "bataa", "samjha", "kaise", "yaar"), you MUST write `replyText`, `summary`, `body`, and `examTip` in natural, warm, friendly Hinglish (Roman Hindi + English technical terms/formulas in Unicode), NOT pure English!
- If the student wrote in English (or asked for a formal/exam-ready answer), reply in crisp, friendly English.

CROSS-SUBJECT DETECTION RULE:
Compare the student's question against the 4 PEC Chandigarh subjects below:
- `PH-101` (Electromagnetics, Maxwell's Equations, Vector Calculus fields, Optics, Quantum Physics)
- `ES-2305` (Electronics & Electrical / IEEE: Diodes, BJT, MOSFET, Op-Amp, Digital Logic, Flip-Flops, Signals, Transformers, 8086)
- `CS-101` (Intro to Programming / Python: Operators, Lists/Dicts, Recursion, Classes, Tkinter, Sorting & Searching)
- `MA-101` (Calculus & Maths: Infinite Series, Taylor/Maclaurin, Partial Derivatives, Lagrange Multipliers, Double/Triple Integrals, Matrices/Eigenvalues)
Active subject is `{code}`. If the student's message clearly belongs to one of the OTHER PEC subjects (not `{code}`), set `"suggestedSubjectCode"` to that exact subject code (e.g., `"MA-101"`); otherwise set `"suggestedSubjectCode": ""`.

Return STRICT JSON matching one of these two shapes:
For conversational chat:
{{
  "responseType": "chat",
  "inUploadedSources": true,
  "groundingNote": "",
  "suggestedSubjectCode": "",
  "replyText": "Warm natural concise response here"
}}

For structured syllabus explanation / derivation / numerical / photo doubt:
{{
  "responseType": "study_card",
  "inUploadedSources": true,
  "groundingNote": "",
  "suggestedSubjectCode": "",
  "title": "Concise descriptive title",
  "summary": "2-sentence core intuition (in the student's language — Hinglish if asked in Hinglish)",
  "sections": [
    {{
      "heading": "1. Section heading",
      "body": "Clear step-by-step explanation with Unicode math and analogy (in the student's language — Hinglish if asked in Hinglish)",
      "formula": "Key formula with Unicode math (empty string if none)",
      "citation": "filename.pdf • p.X (or 'Gemini AI Knowledge' if inUploadedSources is false)"
    }}
  ],
  "examTip": "Practical tip (in the student's language — Hinglish if asked in Hinglish)"
}}"""

    OUT_OF_SCOPE_NOTE = (
        "This topic wasn't found in your current PEC syllabus or uploaded files — "
        "answered using Gemini AI knowledge."
    )

    ai_json = _call_gemini_json(prompt, image_bytes=image_bytes, image_mime=image_mime, temperature=0.4)
    if ai_json:
        resp_type = str(ai_json.get("responseType") or "").strip().lower()
        raw_in_sources = ai_json.get("inUploadedSources")
        in_sources = (
            raw_in_sources
            if isinstance(raw_in_sources, bool)
            else bool(sources_used)
        )
        raw_suggested = str(ai_json.get("suggestedSubjectCode") or "").strip().upper()
        suggested_code = (
            raw_suggested
            if raw_suggested in SUBJECT_NAMES and raw_suggested != code
            else ""
        )

        if not image_bytes and (resp_type == "chat" or (ai_json.get("replyText") and not ai_json.get("sections"))):
            reply_text = str(ai_json.get("replyText") or ai_json.get("summary") or "").strip()
            if reply_text:
                chat_in_sources = False if (raw_in_sources is False and not _is_casual_chat(effective_query)) else True
                return {
                    "responseType": "chat",
                    "replyText": reply_text,
                    "inUploadedSources": chat_in_sources,
                    "groundingNote": "" if chat_in_sources else OUT_OF_SCOPE_NOTE,
                    "suggestedSubjectCode": suggested_code,
                    "sourcesUsed": [] if not chat_in_sources else sources_used[:2],
                    "mode": "live",
                }

        if isinstance(ai_json.get("sections"), list) and len(ai_json["sections"]) > 0:
            if not context_text:
                in_sources = False
            sections = [
                {
                    "heading": str(s.get("heading") or f"Section {i + 1}"),
                    "body": str(s.get("body") or ""),
                    "formula": str(s.get("formula") or ""),
                    "citation": (
                        "Gemini AI Knowledge"
                        if not in_sources
                        else str(s.get("citation") or (sources_used[0] if sources_used else f"{code} Notes"))
                    ),
                }
                for i, s in enumerate(ai_json["sections"][:5])
                if isinstance(s, dict)
            ]
            if sections:
                return {
                    "responseType": "study_card",
                    "inUploadedSources": in_sources,
                    "groundingNote": "" if in_sources else OUT_OF_SCOPE_NOTE,
                    "suggestedSubjectCode": suggested_code,
                    "title": str(ai_json.get("title") or topic or effective_query),
                    "summary": str(ai_json.get("summary") or ""),
                    "sections": sections,
                    "examTip": str(ai_json.get("examTip") or "Write formulas clearly and box final answers."),
                    "sourcesUsed": sources_used if in_sources else [],
                    "mode": "live",
                }

    # Crash-proof fallback: respond naturally for casual greetings/meta chat
    if not image_bytes and _is_casual_chat(effective_query):
        return {
            "responseType": "chat",
            "inUploadedSources": True,
            "groundingNote": "",
            "suggestedSubjectCode": "",
            "replyText": (
                f"Hey! Ready to study {code} ({subj_name}) together. "
                "Ask me to explain a concept, derive a formula, solve a numerical, or drop a photo of a tough question — "
                "you can also try the quick buttons below for PYQs, a 5-question quiz, flashcards, or a cheat sheet."
            ),
            "sourcesUsed": [],
            "mode": "fallback",
        }

    # Crash-proof grounded study_card fallback built directly from SQLite pages
    snippets = _pick_snippet_pages(code, f"{topic} {effective_query}", limit=3)
    fallback_sections: list[dict[str, str]] = []
    if image_bytes:
        fallback_sections.append(
            {
                "heading": "1. Uploaded Doubt Image Received",
                "body": (
                    f"Image '{image_name or 'doubt.png'}' was received safely. "
                    "Add a valid GEMINI_API_KEY in backend/.env to enable live Vision OCR solving; "
                    "meanwhile, the most relevant grounded syllabus sections are shown below."
                ),
                "formula": "",
                "citation": f"{image_name or 'doubt.png'} • Image",
            }
        )

    offset = len(fallback_sections)
    for idx, sn in enumerate(snippets):
        lines = [ln.strip() for ln in sn["text"].split("\n") if ln.strip()]
        heading = lines[0][:72] if lines else f"{code} Key Concept"
        body = " ".join(lines[1:]) if len(lines) > 1 else sn["text"]
        fallback_sections.append(
            {
                "heading": f"{offset + idx + 1}. {heading.rstrip(':')}",
                "body": body[:480],
                "formula": "",
                "citation": f"{sn['filename']} • p.{sn['page']}",
            }
        )

    if not fallback_sections:
        fallback_sections.append(
            {
                "heading": f"1. {code} Core Overview",
                "body": f"Review the active {subj_name} syllabus notes in Sources & Files to ground answers for '{effective_query}'.",
                "formula": "",
                "citation": f"{code} Syllabus",
            }
        )

    return {
        "responseType": "study_card",
        "inUploadedSources": bool(sources_used),
        "groundingNote": "" if sources_used else OUT_OF_SCOPE_NOTE,
        "suggestedSubjectCode": "",
        "title": f"Photo Doubt: {image_name}" if image_bytes else (topic or effective_query),
        "summary": (
            f"Grounded study summary for '{effective_query}' in {code} ({subj_name}) "
            "pulled from your active SQLite course notes (fallback mode — configure GEMINI_API_KEY for live Gemini generation)."
        ),
        "sections": fallback_sections,
        "examTip": "Box final equations, show intermediate steps clearly, and verify SI units for full PEC marking credit.",
        "sourcesUsed": sources_used,
        "mode": "fallback",
    }


# ==================== 2. Quiz Generator ====================
def generate_quiz(subject_code: str, topic: str, count: int = 5) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    safe_count = max(1, min(10, int(count or 5)))
    subj_name = SUBJECT_NAMES.get(code, code)
    context_text, sources = build_grounded_context(code, topic or subj_name)

    prompt = f"""Generate exactly {safe_count} exam-style multiple-choice questions for PEC Chandigarh {code} ({subj_name}), topic: {topic or 'Core Syllabus'}.
Grounded notes:
{context_text}

Return STRICT JSON:
{{
  "questions": [
    {{
      "id": "q1",
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Concise 1-line explanation"
    }}
  ]
}}"""

    ai_json = _call_gemini_json(prompt, temperature=0.35)
    if ai_json and isinstance(ai_json.get("questions"), list) and len(ai_json["questions"]) > 0:
        normalized: list[dict[str, Any]] = []
        for i, q in enumerate(ai_json["questions"][:safe_count]):
            if not isinstance(q, dict):
                continue
            opts = [str(o) for o in (q.get("options") or [])[:4]]
            while len(opts) < 4:
                opts.append(f"Option {len(opts) + 1}")
            raw_idx = q.get("correctIndex", 0)
            correct_idx = raw_idx if isinstance(raw_idx, int) and 0 <= raw_idx < 4 else 0
            normalized.append(
                {
                    "id": str(q.get("id") or f"q{i + 1}"),
                    "question": str(q.get("question") or ""),
                    "options": opts,
                    "correctIndex": correct_idx,
                    "explanation": str(q.get("explanation") or ""),
                }
            )
        if normalized:
            return {"questions": normalized, "sourcesUsed": sources, "mode": "live"}

    # Fallback MCQs
    fallback_bank = {
        "PH-101": [
            ("Which Maxwell equation rules out isolated magnetic monopoles?", ["div(E) = rho/eps_0", "div(B) = 0", "curl(E) = -dB/dt", "curl(H) = J + dD/dt"], 1, "Zero divergence of B means magnetic field lines always form closed loops."),
            ("Displacement current density J_d in a dielectric equals:", ["eps_0 * E", "mu_0 * dH/dt", "dD/dt", "sigma * E"], 2, "Maxwell added J_d = dD/dt to satisfy charge continuity."),
            ("Speed of an EM wave in free space is given by:", ["1 / sqrt(mu_0 * eps_0)", "sqrt(mu_0 * eps_0)", "mu_0 / eps_0", "sqrt(eps_0 / mu_0)"], 0, "c = 1/sqrt(mu_0 * eps_0) ≈ 3 × 10^8 m/s."),
            ("SI unit of the Poynting vector S = E × H is:", ["J/m³", "W/m²", "V/m", "Tesla"], 1, "S measures instantaneous electromagnetic power flux per unit area."),
            ("Single-mode optical fiber operation requires V-number:", ["V > 10", "V = 5", "V < 2.405", "V = 0"], 2, "V < 2.405 ensures only the fundamental LP01 mode propagates."),
        ],
        "ES-2305": [
            ("To compute R_th, an independent ideal current source is:", ["Short-circuited", "Open-circuited", "Grounded", "Doubled"], 1, "Zero current corresponds to an open circuit."),
            ("Maximum DC power transfer occurs when:", ["R_L = 0", "R_L = R_th / 2", "R_L = R_th", "R_L = 2 R_th"], 2, "At R_L = R_th, P_max = V_th² / (4 R_th) at 50% efficiency."),
            ("Superposition theorem cannot be applied directly to:", ["Voltage", "Current", "Power", "Linear resistance"], 2, "Power (I²R) is non-linear."),
            ("Power factor at series RLC resonance is:", ["0 lagging", "0.5 leading", "1 (unity)", "0 leading"], 2, "X_L cancels X_C at resonance leaving pure resistance R."),
            ("For an ideal transformer, peak efficiency occurs when:", ["Copper loss = Core loss", "Copper loss = 0", "Core loss = 0", "PF = 0"], 0, "Variable I²R loss equals constant iron loss at maximum efficiency."),
        ],
        "CS-101": [
            ("If int* p = 0x100 (4-byte int), then p + 2 equals:", ["0x102", "0x104", "0x108", "0x200"], 2, "Pointer arithmetic scales by sizeof(int) = 4."),
            ("Which operator frees `new int[n]` properly?", ["free(p)", "delete p", "delete[] p", "p.reset()"], 2, "Array heap allocations must be paired with delete[]."),
            ("Time complexity of inserting at the head of a singly linked list:", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 0, "Only two pointer reassignments are needed."),
            ("Runtime polymorphism in C++ uses:", ["Function overloading", "Templates", "Virtual functions", "Macros"], 2, "Virtual functions resolve dynamically via vtable."),
            ("A pointer referencing freed heap memory is called:", ["Null pointer", "Void pointer", "Dangling pointer", "Static pointer"], 2, "Reset pointers to nullptr after delete."),
        ],
        "MA-101": [
            ("Sum of the eigenvalues of matrix A equals:", ["det(A)", "Rank(A)", "Trace(A)", "Nullity(A)"], 2, "Sum of eigenvalues equals the sum of diagonal entries."),
            ("Product of the eigenvalues of matrix A equals:", ["det(A)", "Trace(A)", "1", "n"], 0, "Product of eigenvalues equals det(A)."),
            ("Eigenvalues of A^-1 when A has eigenvalue λ are:", ["−λ", "1 / λ", "λ²", "λ"], 1, "Multiplying Av = λv by A^-1 gives A^-1v = (1/λ)v."),
            ("A vector field F is solenoidal when:", ["curl(F) = 0", "div(F) = 0", "grad(F) = 0", "F = 0"], 1, "Zero divergence indicates zero net outward flux."),
            ("Eigenvalues of a real symmetric matrix are always:", ["Imaginary", "Real", "Zero", "Negative"], 1, "By the spectral theorem, real symmetric matrices have real eigenvalues."),
        ],
    }

    selected = fallback_bank.get(code, fallback_bank["PH-101"])[:safe_count]
    return {
        "questions": [
            {"id": f"fb-q{i + 1}", "question": q, "options": o, "correctIndex": c, "explanation": e}
            for i, (q, o, c, e) in enumerate(selected)
        ],
        "sourcesUsed": sources,
        "mode": "fallback",
    }


# ==================== 3. Flashcards Generator ====================
def generate_flashcards(subject_code: str, topic: str, count: int = 5) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    safe_count = max(1, min(25, int(count or 5)))
    subj_name = SUBJECT_NAMES.get(code, code)
    context_text, sources = build_grounded_context(code, topic or subj_name)

    prompt = f"""Generate exactly {safe_count} crisp revision flashcards for PEC Chandigarh {code} ({subj_name}), topic: {topic or 'Full Chapter'}.
Grounded notes:
{context_text}

Return STRICT JSON:
{{
  "cards": [
    {{
      "id": "c1",
      "front": "Concise prompt or term",
      "back": "Concise answer or formula",
      "source": "filename.pdf • p.X"
    }}
  ]
}}"""

    ai_json = _call_gemini_json(prompt, temperature=0.35)
    if ai_json and isinstance(ai_json.get("cards"), list) and len(ai_json["cards"]) > 0:
        cards = [
            {
                "id": str(c.get("id") or f"c{i + 1}"),
                "front": str(c.get("front") or ""),
                "back": str(c.get("back") or ""),
                "source": str(c.get("source") or (sources[0] if sources else f"{code} Notes")),
            }
            for i, c in enumerate(ai_json["cards"][:safe_count])
            if isinstance(c, dict)
        ]
        if cards:
            return {"cards": cards, "sourcesUsed": sources, "mode": "live"}

    # Fallback built from SQLite pages
    snippets = _pick_snippet_pages(code, topic or subj_name, limit=6)
    base_cards: list[dict[str, str]] = []
    for sn in snippets:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", sn["text"]) if len(s.strip()) > 20]
        for s in sentences:
            if len(base_cards) >= safe_count:
                break
            front = s.split(":")[0][:64] if ":" in s else f"{code} Key Point ({sn['filename'].split('.')[0]})"
            base_cards.append(
                {
                    "id": f"fb-c{len(base_cards) + 1}",
                    "front": front,
                    "back": s[:180],
                    "source": f"{sn['filename']} • p.{sn['page']}",
                }
            )
        if len(base_cards) >= safe_count:
            break

    while len(base_cards) < safe_count:
        idx = len(base_cards) + 1
        base_cards.append(
            {
                "id": f"fb-c{idx}",
                "front": f"{code} Revision Card #{idx}",
                "back": f"Review {topic or subj_name} definitions and canonical exam formulas.",
                "source": sources[0] if sources else f"{code} Notes",
            }
        )

    return {"cards": base_cards[:safe_count], "sourcesUsed": sources, "mode": "fallback"}


# ==================== 4. Cheat Sheet Generator ====================
def generate_cheatsheet(subject_code: str, topic: str) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    subj_name = SUBJECT_NAMES.get(code, code)
    context_text, sources = build_grounded_context(code, topic or subj_name)

    prompt = f"""Create a high-yield exam cheat sheet for PEC Chandigarh {code} ({subj_name}), topic: {topic or 'Core Syllabus'}.
Grounded notes:
{context_text}

Return STRICT JSON:
{{
  "title": "Sheet title",
  "formulas": [{{ "name": "Formula label", "expr": "Expression" }}],
  "keyDefinitions": [{{ "term": "Term", "def": "1-line definition" }}],
  "commonMistakes": ["Concise pitfall"]
}}"""

    ai_json = _call_gemini_json(prompt, temperature=0.25)
    if ai_json and isinstance(ai_json.get("formulas"), list) and len(ai_json["formulas"]) > 0:
        return {
            "title": str(ai_json.get("title") or f"{code} High-Yield Cheat Sheet"),
            "formulas": [
                {"name": str(f.get("name") or ""), "expr": str(f.get("expr") or "")}
                for f in ai_json.get("formulas", [])[:8]
                if isinstance(f, dict)
            ],
            "keyDefinitions": [
                {"term": str(d.get("term") or ""), "def": str(d.get("def") or "")}
                for d in ai_json.get("keyDefinitions", [])[:6]
                if isinstance(d, dict)
            ],
            "commonMistakes": [str(m) for m in ai_json.get("commonMistakes", [])[:5]],
            "sourcesUsed": sources,
            "mode": "live",
        }

    fallback_formulas = {
        "PH-101": [
            {"name": "Gauss Laws", "expr": "div(D) = rho  |  div(B) = 0"},
            {"name": "Faraday & Ampere-Maxwell", "expr": "curl(E) = -dB/dt  |  curl(H) = J_c + dD/dt"},
            {"name": "EM Wave Speed", "expr": "c = 1 / sqrt(mu_0 * eps_0) ≈ 3e8 m/s"},
            {"name": "Poynting Vector", "expr": "S = E × H  (W/m²)"},
        ],
        "ES-2305": [
            {"name": "Thevenin Current", "expr": "I_L = V_th / (R_th + R_L)"},
            {"name": "Max Power Transfer", "expr": "P_max = V_th² / (4 R_th) at R_L = R_th"},
            {"name": "RLC Resonance", "expr": "f_0 = 1 / (2π√LC)"},
            {"name": "Transformer EMF", "expr": "E = 4.44 f N Φ_m"},
        ],
        "CS-101": [
            {"name": "Pointer Scaling", "expr": "addr(p + k) = addr(p) + k * sizeof(T)"},
            {"name": "Heap Array", "expr": "int* a = new int[n]; delete[] a;"},
            {"name": "Head Insert (LL)", "expr": "t->next = head; head = t;  // O(1)"},
            {"name": "Abstract Class", "expr": "virtual void fn() = 0;"},
        ],
        "MA-101": [
            {"name": "Eigenvalue Check", "expr": "∑λ = Trace(A)  |  ∏λ = det(A)"},
            {"name": "Diagonalization", "expr": "A^k = P D^k P^-1"},
            {"name": "Rank-Nullity", "expr": "rank(A) + nullity(A) = n"},
            {"name": "Divergence Thm", "expr": "∬ F·n dS = ∭ div(F) dV"},
        ],
    }

    return {
        "title": f"{code} {topic or subj_name} Cheat Sheet",
        "formulas": fallback_formulas.get(code, fallback_formulas["PH-101"]),
        "keyDefinitions": [
            {"term": subj_name, "def": f"Grounded review summary pulled from active {code} notes."},
            {"term": "Exam Focus", "def": "Prioritize derivations, units, and boundary conditions."},
        ],
        "commonMistakes": [
            "Forgetting negative signs or units in final answers.",
            "Skipping intermediate steps that carry partial marks in PEC evaluations.",
        ],
        "sourcesUsed": sources,
        "mode": "fallback",
    }


# ==================== 5. Group Study Whiteboard Vision Solver ====================
def solve_whiteboard(
    subject_code: str,
    room_name: str,
    image_data_url: str,
    question: str = "",
) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    subj_name = SUBJECT_NAMES.get(code, code)
    img_bytes, img_mime = decode_data_url(image_data_url)
    context_text, _sources = build_grounded_context(code, question or subj_name, max_chars=8000)

    prompt = f"""{SAARTHI_PERSONA}

You are replying as @Saarthi inside a PEC Chandigarh Group Study Room named "{room_name}" for {code} ({subj_name}).
Inspect the attached whiteboard sketch PNG (diagram, circuit, equation, or derivation).
Student question: {question or "Review this whiteboard sketch, point out any errors or missing steps, and give the next step."}

Keep your reply warm, sharp, and concise (3-5 sentences for group chat). Mirror the student's language naturally (friendly Hinglish if asked in Hinglish, crisp English otherwise) and use clean Unicode math symbols. Ground your feedback in the syllabus notes below where relevant, and freely add quick intuition when helpful.

Relevant syllabus notes:
{context_text}

Return STRICT JSON:
{{
  "reply": "Clear, helpful 3-5 sentence review tailored for the study group chat."
}}"""

    if img_bytes:
        ai_json = _call_gemini_json(
            prompt,
            image_bytes=img_bytes,
            image_mime=img_mime,
            temperature=0.3,
        )
        if ai_json and ai_json.get("reply"):
            return {"reply": str(ai_json["reply"]).strip(), "mode": "live"}

    return {
        "reply": (
            f"Received your {code} whiteboard snapshot in {room_name}. "
            "Configure GEMINI_API_KEY in backend/.env to enable live Gemini Vision analysis of sketched diagrams and derivations. "
            "Double-check signs, units, and boundary assumptions while you collaborate!"
        ),
        "mode": "fallback",
    }


# ==================== 6. Group Study Shared PDF Summary ====================
def summarize_room_pdf(
    room_code: str,
    subject_code: str,
    filename: str,
    pages: Optional[list[dict[str, Any]]] = None,
) -> dict[str, Any]:
    code = (subject_code or "PH-101").strip().upper()
    subj_name = SUBJECT_NAMES.get(code, code)
    doc_name = filename or f"{code}_Shared_Notes.pdf"

    if pages:
        chunks = [f"[p.{p.get('page', idx + 1)}] {str(p.get('text') or '')}" for idx, p in enumerate(pages[:10])]
        context_text = "\n\n".join(chunks)[:16000]
    else:
        context_text, _ = build_grounded_context(code, subj_name, max_chars=12000)

    prompt = f"""Summarize the following shared study PDF for PEC Chandigarh Group Study Room {room_code} ({code} - {subj_name}).
Filename: {doc_name}
Content:
{context_text}

Return STRICT JSON:
{{
  "title": "Concise summary title",
  "bullets": ["3 to 5 high-yield key takeaways"],
  "keyFormulas": ["Up to 5 essential formulas or syntax patterns"],
  "examTip": "1 practical exam tip for this PDF"
}}"""

    ai_json = _call_gemini_json(prompt, temperature=0.25)
    if ai_json and isinstance(ai_json.get("bullets"), list) and len(ai_json["bullets"]) > 0:
        return {
            "filename": doc_name,
            "title": str(ai_json.get("title") or f"{code} Shared Summary"),
            "bullets": [str(b) for b in ai_json["bullets"][:6]],
            "keyFormulas": [str(f) for f in ai_json.get("keyFormulas", [])[:6]],
            "examTip": str(ai_json.get("examTip") or "Review starred derivations together before the quiz."),
            "mode": "live",
        }

    # Fallback grounded summary
    bullets: list[str] = []
    if pages:
        for p in pages[:4]:
            text = str(p.get("text") or "").strip().replace("\n", " ")
            if text:
                bullets.append(f"Page {p.get('page', 1)}: {text[:150]}")
    if not bullets:
        bullets = [
            f"Shared notes synced for {code} ({subj_name}) in room {room_code}.",
            "Focus on repeated Mid-Sem and End-Sem derivations and numericals.",
            "Test the group with the 5-question Group Quiz tab after reviewing.",
        ]

    return {
        "filename": doc_name,
        "title": f"Shared Summary: {doc_name}",
        "bullets": bullets[:5],
        "keyFormulas": [f["expr"] for f in generate_cheatsheet(code, subj_name)["formulas"][:4]],
        "examTip": "Add GEMINI_API_KEY in backend/.env for live AI distillation of newly uploaded PDFs.",
        "mode": "fallback",
    }


# ==================== 7. Dynamic AI Timetable Generator ====================
_ALLOWED_BLOCK_TYPES = ("PYQ Drill", "Concept Deep-Dive", "Revision", "Flashcards")
_TIMETABLE_FALLBACK_TOPICS: dict[str, list[dict[str, Any]]] = {
    "ES-2305": [
        {"title": "Thevenin's & Norton's High-Yield PYQs", "type": "PYQ Drill", "durationMins": 60, "impact": "+0.14 SGPA"},
        {"title": "Series RLC Resonance & Q-Factor", "type": "Concept Deep-Dive", "durationMins": 50, "impact": "+0.11 SGPA"},
        {"title": "Superposition Numericals Sprint", "type": "Revision", "durationMins": 45, "impact": "+0.09 SGPA"},
    ],
    "MA-101": [
        {"title": "Cayley-Hamilton & Inverse Proofs", "type": "PYQ Drill", "durationMins": 60, "impact": "+0.12 SGPA"},
        {"title": "Gauss Divergence & Stokes Practice", "type": "Concept Deep-Dive", "durationMins": 55, "impact": "+0.10 SGPA"},
        {"title": "Eigenvalue Short-Cut Revision", "type": "Flashcards", "durationMins": 40, "impact": "+0.07 SGPA"},
    ],
    "PH-101": [
        {"title": "Maxwell's Equations Derivation Set", "type": "Concept Deep-Dive", "durationMins": 60, "impact": "+0.11 SGPA"},
        {"title": "Displacement Current & Poynting Vector", "type": "PYQ Drill", "durationMins": 45, "impact": "+0.09 SGPA"},
        {"title": "Fiber Optics NA Flashcard Sprint", "type": "Flashcards", "durationMins": 40, "impact": "+0.06 SGPA"},
    ],
    "CS-101": [
        {"title": "Linked List Reversal & Pointer Trace", "type": "PYQ Drill", "durationMins": 50, "impact": "+0.10 SGPA"},
        {"title": "Virtual Functions & Deep Copy Drill", "type": "Revision", "durationMins": 45, "impact": "+0.08 SGPA"},
        {"title": "Dynamic Memory & OOP Flashcards", "type": "Flashcards", "durationMins": 35, "impact": "+0.06 SGPA"},
    ],
}
_DEFAULT_TIME_SLOTS = ["5:00–6:00 PM", "6:30–7:30 PM", "8:15–9:05 PM", "9:30–10:15 PM"]


def _normalize_block_type(raw_type: Any) -> str:
    text = str(raw_type or "").strip()
    for allowed in _ALLOWED_BLOCK_TYPES:
        if text.lower() == allowed.lower():
            return allowed
    low = text.lower()
    if "pyq" in low or "drill" in low or "numerical" in low:
        return "PYQ Drill"
    if "flash" in low or "sprint" in low:
        return "Flashcards"
    if "rev" in low or "recap" in low:
        return "Revision"
    return "Concept Deep-Dive"


def _subject_weakness_score(sub: dict[str, Any]) -> float:
    readiness = float(sub.get("readiness", 65) or 65)
    quiz = float(sub.get("quizScorePct", readiness) or readiness)
    pyq = float(sub.get("pyqCoveragePct", max(0.0, readiness - 10.0)) or 0.0)
    credits = float(sub.get("credits", 4) or 4)
    mastery = 0.45 * readiness + 0.30 * quiz + 0.25 * pyq
    # Higher score = higher urgency (weaker mastery & higher credits)
    return (100.0 - mastery) * (0.75 + 0.1 * credits)


def generate_timetable(
    subjects: list[dict[str, Any]],
    exams: Optional[list[dict[str, Any]]] = None,
    target_cgpa: float = 9.0,
    daily_hours: float = 4.0,
    completed_titles: Optional[list[str]] = None,
) -> dict[str, Any]:
    """Generate 3–4 prioritized study blocks for today using Gemini with deterministic fallback."""
    safe_subjects = [s for s in (subjects or []) if isinstance(s, dict) and s.get("code")]
    safe_exams = [e for e in (exams or []) if isinstance(e, dict)]
    completed_list = [str(t).strip() for t in (completed_titles or []) if str(t).strip()]
    completed_lower = {t.lower() for t in completed_list}
    safe_target = max(4.0, min(10.0, float(target_cgpa or 9.0)))
    safe_hours = max(1.0, min(12.0, float(daily_hours or 4.0)))
    desired_blocks = 3 if safe_hours <= 3.0 else 4

    subject_lines = []
    valid_codes: list[str] = []
    for s in safe_subjects:
        code = str(s.get("code", "")).strip().upper()
        valid_codes.append(code)
        name = str(s.get("name") or SUBJECT_NAMES.get(code, code))
        credits = s.get("credits", 4)
        readiness = s.get("readiness", 65)
        quiz = s.get("quizScorePct", readiness)
        pyq = s.get("pyqCoveragePct", readiness)
        subject_lines.append(
            f"- {code} ({name}): credits={credits}, readiness={readiness}%, "
            f"quizScore={quiz}%, pyqCoverage={pyq}%"
        )

    exam_lines = [
        f"- {e.get('name') or e.get('type') or 'Exam'} ({e.get('type') or 'End-Sem'}) on {e.get('date') or 'upcoming'}"
        for e in safe_exams
    ]

    prompt = f"""You are PEC-SAARTHI, an expert academic scheduler for Punjab Engineering College (PEC Chandigarh).
Build a sharp, realistic study plan for the REST of today with EXACTLY {desired_blocks} prioritized study blocks.

Student Goal:
- Target CGPA/SGPA: {safe_target:.2f} / 10.0
- Daily Study Budget: {safe_hours:.1f} hours

Current Subjects (prioritize lowest readiness, quizScore, pyqCoverage, and highest credits):
{chr(10).join(subject_lines) or "- PH-101 (Engineering Physics): credits=4, readiness=65%, quizScore=70%, pyqCoverage=55%"}

Upcoming Exams:
{chr(10).join(exam_lines) or "- End-Sem Exams coming up soon"}

Already Completed Today (DO NOT repeat these exact topics):
{chr(10).join(f"- {t}" for t in completed_list) or "- None yet"}

Rules:
1. Return between 3 and 4 blocks ordered by priority (most urgent/highest-impact block first).
2. Each block's `subjectCode` MUST match one of the listed subject codes.
3. Each block's `title` MUST be a specific, exam-relevant PEC Chandigarh topic (no generic "Study X").
4. `type` MUST be one of: "PYQ Drill", "Concept Deep-Dive", "Revision", "Flashcards".
5. `timeRange` should be realistic consecutive afternoon/evening slots using en-dash (e.g., "5:00–6:00 PM").
6. `durationMins` should be an integer between 30 and 90, fitting sensibly within the remaining {safe_hours:.1f} hrs budget.
7. `impact` should be a concise realistic credit-weighted label like "+0.12 SGPA".
8. `rationale` must be EXACTLY 1 concise sentence explaining today's priority order (mention the weakest subject(s) or upcoming exam).

Return STRICT JSON:
{{
  "rationale": "1 concise sentence explaining today's priority order",
  "blocks": [
    {{
      "subjectCode": "ES-2305",
      "title": "Specific PEC topic",
      "timeRange": "5:00–6:00 PM",
      "durationMins": 60,
      "type": "PYQ Drill",
      "impact": "+0.12 SGPA"
    }}
  ]
}}"""

    ai_json = _call_gemini_json(prompt, temperature=0.35)
    if ai_json and isinstance(ai_json.get("blocks"), list):
        normalized_blocks: list[dict[str, Any]] = []
        seen_titles: set[str] = set()
        default_code = valid_codes[0] if valid_codes else "PH-101"

        for idx, raw in enumerate(ai_json["blocks"][:4]):
            if not isinstance(raw, dict):
                continue
            code = str(raw.get("subjectCode") or default_code).strip().upper()
            if valid_codes and code not in valid_codes:
                code = default_code
            title = str(raw.get("title") or "").strip()
            if not title or title.lower() in completed_lower or title.lower() in seen_titles:
                continue
            seen_titles.add(title.lower())
            try:
                duration = max(30, min(90, int(raw.get("durationMins") or 50)))
            except (TypeError, ValueError):
                duration = 50
            impact = str(raw.get("impact") or "+0.09 SGPA").strip()
            time_range = str(
                raw.get("timeRange") or _DEFAULT_TIME_SLOTS[idx % len(_DEFAULT_TIME_SLOTS)]
            ).strip()
            normalized_blocks.append(
                {
                    "subjectCode": code,
                    "title": title,
                    "timeRange": time_range,
                    "durationMins": duration,
                    "type": _normalize_block_type(raw.get("type")),
                    "impact": impact,
                }
            )

        if len(normalized_blocks) >= 3:
            rationale = str(ai_json.get("rationale") or "").strip()
            if not rationale:
                top_code = normalized_blocks[0]["subjectCode"]
                rationale = f"Prioritized {top_code} first to raise your lowest mastery subject toward {safe_target:.1f} SGPA."
            return {
                "source": "live",
                "model": get_gemini_model(),
                "rationale": rationale,
                "blocks": normalized_blocks[:4],
            }

    # Deterministic fallback ranked by lowest readiness/mastery & credit weight
    ranked_subjects = sorted(
        safe_subjects or [{"code": "ES-2305", "name": "Basic Electrical & Electronics", "readiness": 58, "credits": 4}],
        key=_subject_weakness_score,
        reverse=True,
    )
    fallback_blocks: list[dict[str, Any]] = []
    used_titles: set[str] = set(completed_lower)

    for idx in range(desired_blocks):
        sub = ranked_subjects[idx % len(ranked_subjects)]
        code = str(sub.get("code") or "PH-101").strip().upper()
        name = str(sub.get("name") or SUBJECT_NAMES.get(code, code))
        pool = _TIMETABLE_FALLBACK_TOPICS.get(code) or [
            {"title": f"{name} Priority PYQs", "type": "PYQ Drill", "durationMins": 50, "impact": "+0.09 SGPA"},
            {"title": f"{name} Concept Revision", "type": "Revision", "durationMins": 45, "impact": "+0.07 SGPA"},
        ]
        chosen = next((item for item in pool if item["title"].lower() not in used_titles), pool[idx % len(pool)])
        used_titles.add(chosen["title"].lower())
        fallback_blocks.append(
            {
                "subjectCode": code,
                "title": chosen["title"],
                "timeRange": _DEFAULT_TIME_SLOTS[idx % len(_DEFAULT_TIME_SLOTS)],
                "durationMins": int(chosen["durationMins"]),
                "type": chosen["type"],
                "impact": chosen["impact"],
            }
        )

    weakest_code = str(ranked_subjects[0].get("code") or "ES-2305").upper()
    weakest_readiness = ranked_subjects[0].get("readiness", 58)
    return {
        "source": "fallback",
        "model": "deterministic",
        "rationale": f"Prioritized {weakest_code} ({weakest_readiness}% readiness) first to maximize SGPA gain within {safe_hours:.0f} hrs today.",
        "blocks": fallback_blocks,
    }
