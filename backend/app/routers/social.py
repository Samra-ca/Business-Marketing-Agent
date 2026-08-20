"""
Module 6: Social Media - create/schedule/publish posts and analyse performance.
"""

from __future__ import annotations

import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import db
from ..auth import get_current_user
from ..config import PLATFORMS
from ..models.content_generator import generator
from ..schemas import PostCreate

router = APIRouter(prefix="/social", tags=["social"])


def _serialize(p: Dict) -> Dict:
    return {
        "id": p.get("id"),
        "platform": p.get("platform"),
        "platform_name": PLATFORMS.get(p.get("platform"), {}).get("name", p.get("platform")),
        "platform_icon": PLATFORMS.get(p.get("platform"), {}).get("icon", ""),
        "content": p.get("content", ""),
        "business_type": p.get("business_type", "restaurant"),
        "campaign_type": p.get("campaign_type", "promotional"),
        "media_urls": p.get("media_urls") or [],
        "hashtags": p.get("hashtags", ""),
        "schedule_time": p.get("schedule_time"),
        "status": p.get("status", "draft"),
        "campaign_id": p.get("campaign_id"),
        "engagement": p.get("engagement") or {},
        "created_at": p.get("created_at", ""),
        "published_at": p.get("published_at"),
    }


def _simulate_engagement() -> Dict:
    """Deterministic-ish simulated engagement used in dev/demo."""
    return {
        "likes": random.randint(10, 120),
        "comments": random.randint(1, 20),
        "shares": random.randint(0, 12),
        "reach": random.randint(100, 1200),
    }


@router.get("/posts")
def list_posts(
    platform: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
) -> Dict:
    posts = db.list_records("posts", user["uid"])
    if platform and platform != "all":
        posts = [p for p in posts if p.get("platform") == platform]
    if status and status != "all":
        posts = [p for p in posts if p.get("status") == status]

    by_status = {"draft": 0, "scheduled": 0, "published": 0}
    for p in posts:
        st = p.get("status", "draft")
        by_status[st] = by_status.get(st, 0) + 1

    return {"posts": [_serialize(p) for p in posts], "counts": by_status, "total": len(posts)}


@router.post("/generate")
def generate_content(
    payload: Dict,
    user: dict = Depends(get_current_user),
) -> Dict:
    """Generate AI content for a post (template based)."""
    business_type = payload.get("business_type", "restaurant")
    platform = payload.get("platform", "instagram")
    campaign_type = payload.get("campaign_type", "promotional")
    custom_prompt = payload.get("custom_prompt")

    generated = generator.generate_content(
        business_type=business_type,
        platform=platform,
        campaign_type=campaign_type,
        custom_prompt=custom_prompt,
    )
    return generated


@router.post("/perfect")
def perfect_content(
    payload: Dict,
    user: dict = Depends(get_current_user),
) -> Dict:
    """Polish/improve existing copy with AI (Gemini when available)."""
    content = payload.get("content", "")
    business_type = payload.get("business_type", "restaurant")
    platform = payload.get("platform", "facebook")
    campaign_type = payload.get("campaign_type", "promotional")

    return generator.perfect_content(
        content=content,
        business_type=business_type,
        platform=platform,
        campaign_type=campaign_type,
    )


@router.post("/posts")
def create_post(payload: PostCreate, user: dict = Depends(get_current_user)) -> Dict:
    data = payload.model_dump()

    if not data.get("content"):
        data["content"] = generator.generate_content(
            business_type=data["business_type"],
            platform=data["platform"],
            campaign_type=data["campaign_type"],
        )["content"]

    # Append hashtags if provided
    if data.get("hashtags"):
        data["content"] = f"{data['content']}\n\n{data['hashtags']}"

    data["status"] = "scheduled" if data.get("schedule_time") else "draft"

    post = db.insert_record("posts", user["uid"], data)
    db.log_activity(
        user["uid"],
        "post_created",
        f"{PLATFORMS.get(data['platform'], {}).get('name', data['platform'])} post {data['status']}",
        {"post_id": post.get("id")},
    )
    return _serialize(post)


@router.post("/posts/{post_id}/publish")
def publish_post(post_id: str, user: dict = Depends(get_current_user)) -> Dict:
    post = db.get_record("posts", user["uid"], post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    updates = {
        "status": "published",
        "published_at": datetime.now(timezone.utc).isoformat(),
        "engagement": _simulate_engagement(),
    }
    updated = db.update_record("posts", user["uid"], post_id, updates)
    db.log_activity(user["uid"], "post_published", "Post published", {"post_id": post_id})
    return _serialize(updated)


@router.post("/posts/{post_id}/schedule")
def schedule_post(post_id: str, payload: Dict, user: dict = Depends(get_current_user)) -> Dict:
    post = db.get_record("posts", user["uid"], post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    schedule_time = payload.get("schedule_time")
    updated = db.update_record(
        "posts", user["uid"], post_id,
        {"status": "scheduled", "schedule_time": schedule_time},
    )
    return _serialize(updated)


@router.patch("/posts/{post_id}")
def update_post(post_id: str, payload: Dict, user: dict = Depends(get_current_user)) -> Dict:
    post = db.get_record("posts", user["uid"], post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    allowed = {"content", "hashtags", "media_urls", "schedule_time", "campaign_type", "business_type"}
    updates = {k: v for k, v in payload.items() if k in allowed}
    if "hashtags" in updates:
        base = updates.pop("hashtags", "")
        body = (updates.get("content") or post.get("content") or "").split("\n\n#")[0]
        updates["content"] = f"{body}\n\n{base}" if base else body
    updated = db.update_record("posts", user["uid"], post_id, updates)
    return _serialize(updated)


@router.delete("/posts/{post_id}")
def delete_post(post_id: str, user: dict = Depends(get_current_user)) -> Dict:
    ok = db.delete_record("posts", user["uid"], post_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Post not found")
    return {"deleted": True}


@router.get("/performance")
def social_performance(days: int = 30, user: dict = Depends(get_current_user)) -> Dict:
    """Social media performance analytics."""
    from datetime import timedelta

    posts = db.list_records("posts", user["uid"])
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    recent = [p for p in posts if (p.get("published_at") or "") >= cutoff]

    if not recent:
        return {"total_posts": 0, "total_engagement": 0, "total_reach": 0, "avg_engagement_rate": 0, "platform_breakdown": {}}

    total_likes = sum((p.get("engagement") or {}).get("likes", 0) for p in recent)
    total_comments = sum((p.get("engagement") or {}).get("comments", 0) for p in recent)
    total_shares = sum((p.get("engagement") or {}).get("shares", 0) for p in recent)
    total_reach = sum((p.get("engagement") or {}).get("reach", 0) for p in recent)
    total_engagement = total_likes + total_comments + total_shares

    breakdown = {}
    for platform in PLATFORMS:
        platform_posts = [p for p in recent if p.get("platform") == platform]
        if platform_posts:
            breakdown[platform] = {
                "count": len(platform_posts),
                "likes": sum((p.get("engagement") or {}).get("likes", 0) for p in platform_posts),
                "comments": sum((p.get("engagement") or {}).get("comments", 0) for p in platform_posts),
                "shares": sum((p.get("engagement") or {}).get("shares", 0) for p in platform_posts),
                "reach": sum((p.get("engagement") or {}).get("reach", 0) for p in platform_posts),
                "name": PLATFORMS[platform]["name"],
            }

    return {
        "total_posts": len(recent),
        "total_engagement": total_engagement,
        "total_reach": total_reach,
        "avg_engagement_rate": round(total_engagement / total_reach * 100, 2) if total_reach else 0.0,
        "platform_breakdown": breakdown,
    }
