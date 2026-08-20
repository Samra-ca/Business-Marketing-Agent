"""
Live Google Gemini integration for marketing content generation.

Uses the official ``google-genai`` SDK. Generation is performed by a real
Gemini model when ``GEMINI_API_KEY`` is configured; otherwise callers fall
back to the template-based generator.
"""

from __future__ import annotations

import logging
from typing import Dict, List, Optional

from ..config import GEMINI_API_KEY, GEMINI_ENABLED, GEMINI_MODEL

logger = logging.getLogger("gemini")

_client = None
_client_error: Optional[str] = None

if GEMINI_ENABLED:
    try:
        from google import genai

        _client = genai.Client(api_key=GEMINI_API_KEY)
        logger.info("Gemini client initialised (model=%s)", GEMINI_MODEL)
    except Exception as exc:  # noqa: BLE001
        _client = None
        _client_error = str(exc)
        logger.warning("Gemini client init failed: %s", exc)


def is_available() -> bool:
    """True only if the SDK initialised successfully with a key."""
    return _client is not None


def status() -> Dict:
    return {
        "enabled": GEMINI_ENABLED,
        "available": is_available(),
        "model": GEMINI_MODEL if is_available() else None,
        "error": _client_error,
    }


def generate(
    prompt: str,
    *,
    temperature: Optional[float] = 0.8,
    max_output_tokens: Optional[int] = 1200,
) -> Dict:
    """Generate text via Gemini. Raises RuntimeError on failure."""
    if not is_available():
        raise RuntimeError("Gemini is not configured")

    from google.genai import types

    content = _client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=temperature,
            max_output_tokens=max_output_tokens,
            response_mime_type="text/plain",
        ),
    )
    text = (content.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned empty content")

    # Robustly strip code fences.
    text = _strip_fences(text)
    return {"content": text, "model": GEMINI_MODEL}


def _strip_fences(text: str) -> str:
    lines = text.splitlines()
    out = []
    in_fence = False
    for line in lines:
        if line.strip().startswith("```"):
            in_fence = not in_fence
            continue
        out.append(line)
    return "\n".join(out).strip()
