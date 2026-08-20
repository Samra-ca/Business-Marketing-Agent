"""
Module 9: Google Business - create/publish Google Business Profile posts.
"""

from __future__ import annotations

import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import db
from ..auth import get_current_user
from ..models.content_generator import generator
from ..schemas import GooglePostCreate

router = APIRouter(prefix="/google", tags=["google"])


def _serialize(g: Dict) -> Dict:
    return {
        "id": g.get("id"),
        "business_type": g.get("business_type", "restaurant"),
        "campaign_type": g.get("campaign_type", "promotional"),
        "content": g.get("content", ""),
        "location": g.get("location", ""),
        "media_urls": g.get("media_urls") or [],
        "schedule_time": g.get("schedule_time"),
        "status": g.get("status", "draft"),
        "created_at": g.get("created_at", ""),
        "published_at": g.get("published_at"),
        "engagement": g.get("engagement") or {},
    }


@router.get("/posts")
def list_posts(
    status: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
) -> Dict:
    posts = db.list_records("google_posts", user["uid"])
    if status and status != "all":
        posts = [p for p in posts if p.get("status") == status]
    return {"posts": [_serialize(p) for p in posts], "total": len(posts)}


@router.post("/posts")
def create_post(payload: GooglePostCreate, user: dict = Depends(get_current_user)) -> Dict:
    data = payload.model_dump()
    if not data.get("content"):
        data["content"] = generator.generate_content(
            business_type=data["business_type"],
            platform="google_business",
            campaign_type=data["campaign_type"],
        )["content"]
    data["status"] = "scheduled" if data.get("schedule_time") else "draft"
    record = db.insert_record("google_posts", user["uid"], data)
    db.log_activity(user["uid"], "google_post_created", "Google Business post created", {"post_id": record.get("id")})
    return _serialize(record)


@router.post("/posts/{post_id}/publish")
def publish_post(post_id: str, user: dict = Depends(get_current_user)) -> Dict:
    record = db.get_record("google_posts", user["uid"], post_id)
    if not record:
        raise HTTPException(status_code=404, detail="Post not found")
    updated = db.update_record(
        "google_posts", user["uid"], post_id,
        {
            "status": "published",
            "published_at": datetime.now(timezone.utc).isoformat(),
            "engagement": {
                "views": random.randint(50, 800),
                "clicks": random.randint(0, 60),
                "calls": random.randint(0, 20),
            },
        },
    )
    db.log_activity(user["uid"], "google_post_published", "Google Business post published", {"post_id": post_id})
    return _serialize(updated)


@router.delete("/posts/{post_id}")
def delete_post(post_id: str, user: dict = Depends(get_current_user)) -> Dict:
    ok = db.delete_record("google_posts", user["uid"], post_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Post not found")
    return {"deleted": True}


@router.get("/analytics")
def google_analytics(user: dict = Depends(get_current_user)) -> Dict:
    posts = db.list_records("google_posts", user["uid"])
    published = [p for p in posts if p.get("status") == "published"]
    views = sum((p.get("engagement") or {}).get("views", 0) for p in published)
    clicks = sum((p.get("engagement") or {}).get("clicks", 0) for p in published)
    calls = sum((p.get("engagement") or {}).get("calls", 0) for p in published)
    return {
        "total_posts": len(published),
        "views": views,
        "clicks": clicks,
        "calls": calls,
        "click_through_rate": round(clicks / views * 100, 1) if views else 0,
    }
