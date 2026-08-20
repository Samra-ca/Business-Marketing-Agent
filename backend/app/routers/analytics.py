"""
Module 10: Analytics - aggregated engagement, trend and sentiment endpoints.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Dict, List

from fastapi import APIRouter, Depends, Query

from .. import db
from ..auth import get_current_user
from ..config import PLATFORMS

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _engagement(c: Dict) -> int:
    e = c.get("engagement") or {}
    return int(e.get("likes", 0) + e.get("comments", 0) + e.get("shares", 0))


def _reach(c: Dict) -> int:
    return int((c.get("engagement") or {}).get("reach", 0))


def _safe_key(dt: datetime) -> str:
    return dt.date().isoformat()


@router.get("/summary")
def analytics_summary(days: int = 30, user: dict = Depends(get_current_user)) -> Dict:
    """Cross-platform analytics summary."""
    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])
    emails = db.list_records("email_campaigns", user["uid"])
    whatsapp = db.list_records("whatsapp_messages", user["uid"])
    google = db.list_records("google_posts", user["uid"])

    all_items = campaigns + posts
    total_engagement = sum(_engagement(c) for c in all_items)
    total_reach = sum(_reach(c) for c in all_items)

    published_posts = [p for p in posts if p.get("status") == "published"]
    avg_rate = round(total_engagement / total_reach * 100, 2) if total_reach else 0.0

    return {
        "total_content": len(all_items),
        "total_engagement": total_engagement,
        "total_reach": total_reach,
        "avg_engagement_rate": avg_rate,
        "email_sent": len([e for e in emails if e.get("status") == "sent"]),
        "whatsapp_sent": len([w for w in whatsapp if w.get("status") == "sent"]),
        "google_posts": len([g for g in google if g.get("status") == "published"]),
        "platform_count": len([p for p in published_posts]),
    }


@router.get("/trend")
def engagement_trend(days: int = 30, user: dict = Depends(get_current_user)) -> Dict:
    """Daily engagement + reach trend for the last N days."""
    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])

    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    relevant = [c for c in campaigns if (c.get("published_at") or c.get("created_at") or "") >= cutoff]
    relevant += [p for p in posts if (p.get("published_at") or p.get("created_at") or "") >= cutoff]

    by_day: Dict[str, Dict] = {}
    for item in relevant:
        ts = item.get("published_at") or item.get("created_at") or ""
        try:
            day = _safe_key(datetime.fromisoformat(ts.replace("Z", "+00:00")))
        except ValueError:
            continue
        slot = by_day.setdefault(day, {"date": day, "engagement": 0, "reach": 0})
        slot["engagement"] += _engagement(item)
        slot["reach"] += _reach(item)

    return {"trend": list(by_day.values())}


@router.get("/platforms")
def platform_analytics(user: dict = Depends(get_current_user)) -> Dict:
    """Per-platform engagement & reach."""
    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])
    all_items = campaigns + posts

    result = {}
    for platform, meta in PLATFORMS.items():
        items = [i for i in all_items if i.get("platform") == platform]
        reach = sum(_reach(i) for i in items)
        engagement = sum(_engagement(i) for i in items)
        result[platform] = {
            "name": meta["name"],
            "icon": meta["icon"],
            "color": meta["color"],
            "count": len(items),
            "engagement": engagement,
            "reach": reach,
            "rate": round(engagement / reach * 100, 2) if reach else 0,
        }
    return {"platforms": result}


@router.get("/sentiment")
def sentiment_analysis(user: dict = Depends(get_current_user)) -> Dict:
    """Simulated sentiment analysis over published content."""
    posts = [p for p in db.list_records("posts", user["uid"]) if p.get("status") == "published"]
    campaigns = [c for c in db.list_records("campaigns", user["uid"]) if c.get("status") == "published"]
    n = len(posts) + len(campaigns)

    import random

    if n == 0:
        return {"total": 0, "positive": 0, "neutral": 0, "negative": 0, "score": 0.0, "top_keywords": []}

    positive = random.randint(max(0, int(n * 0.5)), n)
    negative = random.randint(0, max(0, int(n * 0.15)))
    neutral = n - positive - negative
    if neutral < 0:
        positive = n - negative
        neutral = 0

    keywords = ["customer", "quality", "service", "offers", "community", "value", "trust", "experience"]
    top_keywords = [{"keyword": k, "count": random.randint(2, 20)} for k in random.sample(keywords, 5)]
    top_keywords.sort(key=lambda x: -x["count"])

    return {
        "total": n,
        "positive": positive,
        "neutral": neutral,
        "negative": negative,
        "score": round(positive / n * 100, 1) if n else 0.0,
        "top_keywords": top_keywords,
    }
