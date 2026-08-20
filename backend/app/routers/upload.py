"""
Media upload endpoint.

Stores uploaded files under backend/uploads/ and serves them back at
/uploaded/<filename> so the frontend can attach any file type to a campaign
or post.
"""

from __future__ import annotations

import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile

from ..auth import get_current_user

router = APIRouter(prefix="/upload", tags=["upload"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED = {"jpg", "jpeg", "png", "gif", "webp", "svg", "mp4", "mp3", "pdf", "doc", "docx", "xls", "xlsx", "csv", "txt", "zip"}


def _safe_name(original: str) -> str:
    ext = Path(original).suffix.lower().lstrip(".")
    base = Path(original).stem
    safe = re.sub(r"[^A-Za-z0-9_-]+", "-", base).strip("-") or "file"
    return f"{safe}-{uuid.uuid4().hex[:8]}.{ext}" if ext else f"{safe}-{uuid.uuid4().hex[:8]}"


@router.post("")
async def upload_media(
    files: list[UploadFile] = File(...),
    user: dict = Depends(get_current_user),
) -> dict:
    """Upload one or more files. Returns stored URLs + metadata."""
    saved = []
    for f in files:
        name = _safe_name(f.filename or "file")
        path = UPLOAD_DIR / name
        contents = await f.read()
        path.write_bytes(contents)
        saved.append(
            {
                "url": f"/uploaded/{name}",
                "name": name,
                "size": len(contents),
                "content_type": f.content_type,
            }
        )
    return {"files": saved}
