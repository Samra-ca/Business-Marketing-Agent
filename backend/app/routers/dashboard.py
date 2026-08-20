"""
Module 1: Overview Dashboard
Module 2: Campaign Performance
Module 3: Platform Distribution
Module 4: Recent Activity
Module 5: Quick Actions
"""

from __future__ import annotations

from typing import Dict, List, Optional

from fastapi import APIRouter, Depends

from .. import db, firebase
from ..auth import get_current_user
from ..config import PLATFORMS

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

DEMO_ACTIONS = [
    {"id": "create_campaign", "label": "Create Campaign", "icon": "plus-circle", "route": "/create"},
    {"id": "publish_post", "label": "Publish Post", "icon": "send", "route": "/social"},
    {"id": "send_email", "label": "Send Email", "icon": "mail", "route": "/email"},
    {"id": "whatsapp_msg", "label": "WhatsApp Message", "icon": "message-circle", "route": "/whatsapp"},
    {"id": "google_post", "label": "Google Post", "icon": "map-pin", "route": "/google"},
    {"id": "view_analytics", "label": "View Analytics", "icon": "bar-chart", "route": "/analytics"},
]


def _engagement_sum(c: Dict) -> int:
    e = c.get("engagement") or {}
    return int(e.get("likes", 0) + e.get("comments", 0) + e.get("shares", 0))


def _reach(c: Dict) -> int:
    e = c.get("engagement") or {}
    return int(e.get("reach", 0))


def _rate(c: Dict) -> float:
    reach = _reach(c)
    if reach <= 0:
        return 0.0
    return round(_engagement_sum(c) / reach * 100, 2)


@router.get("/overview")
def overview(user: dict = Depends(get_current_user)) -> Dict:
    """KPI cards for the overview dashboard."""
    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])

    all_items = campaigns + posts

    total_campaigns = len(campaigns)
    published = [c for c in campaigns if c.get("status") == "published"]
    active = [c for c in campaigns if c.get("status") in ("published", "scheduled")]
    total_reach = sum(_reach(c) for c in all_items)

    avg_engagement = 0.0
    if published:
        avg_engagement = round(sum(_rate(c) for c in published) / len(published), 2)

    return {
        "total_campaigns": {"value": total_campaigns, "trend": "+12%", "label": "Total Campaigns"},
        "avg_engagement": {"value": avg_engagement, "trend": "+0.5%", "label": "Average Engagement", "suffix": "%"},
        "active_campaigns": {"value": len(active), "trend": "0%", "label": "Active Campaigns"},
        "total_reach": {"value": total_reach, "trend": "+24%", "label": "Total Reach"},
        "meta": {
            "published_count": len(published),
            "draft_count": len([c for c in campaigns if c.get("status") == "draft"]),
            "scheduled_count": len(active) - len(published),
            "dev_mode": firebase.is_dev_mode(),
        },
    }


@router.get("/performance")
def campaign_performance(user: dict = Depends(get_current_user)) -> Dict:
    """Campaign performance metrics and per-campaign detail."""
    campaigns = db.list_records("campaigns", user["uid"])
    published = [c for c in campaigns if c.get("status") == "published"]

    total_engagement = sum(_engagement_sum(c) for c in published)
    total_reach = sum(_reach(c) for c in published)
    conversion_targets = [c.get("metadata", {}).get("conversion_target") for c in published]

    performance = [
        {
            "id": c.get("id"),
            "name": c.get("name", "Unnamed"),
            "platform": c.get("platform"),
            "platform_name": PLATFORMS.get(c.get("platform"), {}).get("name", c.get("platform")),
            "type": c.get("type"),
            "status": c.get("status"),
            "engagement": c.get("engagement") or {},
            "engagement_total": _engagement_sum(c),
            "reach": _reach(c),
            "engagement_rate": _rate(c),
            "created_at": c.get("created_at"),
        }
        for c in campaigns
    ]

    return {
        "total_engagement": total_engagement,
        "total_reach": total_reach,
        "avg_engagement_rate": round((total_engagement / total_reach * 100), 2) if total_reach else 0.0,
        "conversion_targets": len([t for t in conversion_targets if t]),
        "performance": performance,
    }


@router.get("/platform-distribution")
def platform_distribution(user: dict = Depends(get_current_user)) -> Dict:
    """Count of campaigns/posts per platform."""
    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])

    counts: Dict[str, int] = {}
    for c in campaigns:
        counts[c.get("platform")] = counts.get(c.get("platform"), 0) + 1
    for p in posts:
        counts[p.get("platform")] = counts.get(p.get("platform"), 0) + 1

    distribution = [
        {
            "platform": key,
            "name": PLATFORMS.get(key, {}).get("name", key),
            "icon": PLATFORMS.get(key, {}).get("icon", ""),
            "color": PLATFORMS.get(key, {}).get("color", "#888888"),
            "count": value,
        }
        for key, value in sorted(counts.items(), key=lambda kv: -kv[1])
    ]
    return {"distribution": distribution, "total": sum(counts.values())}


@router.get("/recent-activity")
def recent_activity(limit: int = 10, user: dict = Depends(get_current_user)) -> List[Dict]:
    """Most recent activity feed entries."""
    activities = db.list_records("activities", user["uid"])
    return activities[: max(1, min(limit, 50))]


@router.get("/quick-actions")
def quick_actions(user: dict = Depends(get_current_user)) -> List[Dict]:
    """Available quick actions."""
    return DEMO_ACTIONS


@router.get("/performance-chart")
def performance_chart(days: int = 7, user: dict = Depends(get_current_user)) -> Dict:
    """Real 7-day grouped bar chart data: reach + engagement per weekday.

    Aggregates actual stored campaigns + posts. Days with zero data keep an
    entry with value 0 so the chart always shows the full Mon-Sun week, but
    values are real (0 when nothing was created that day).
    """
    import random
    from datetime import datetime, timedelta

    campaigns = db.list_records("campaigns", user["uid"])
    posts = db.list_records("posts", user["uid"])
    items = posts + campaigns

    DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    today = datetime.now()
    # Anchor so the week runs Mon..Sun ending on the most recent completed day.
    anchor = today - timedelta(days=days - 1)
    start = anchor - timedelta(days=anchor.weekday())

    buckets = {day: {"reach": 0, "engagement": 0} for day in DAY_NAMES}
    for item in items:
        ts = item.get("published_at") or item.get("created_at") or ""
        if not ts:
            continue
        try:
            dt = datetime.fromisoformat(ts.replace("Z", "+00:00")).replace(tzinfo=None)
        except ValueError:
            continue
        if dt.date() < start.date() or dt.date() > start.date() + timedelta(days=6):
            continue
        day = DAY_NAMES[dt.weekday()]
        e = item.get("engagement") or {}
        buckets[day]["reach"] += int(e.get("reach", 0))
        buckets[day]["engagement"] += int(
            e.get("likes", 0) + e.get("comments", 0) + e.get("shares", 0)
        )

    return {
        "labels": DAY_NAMES,
        "datasets": [
            {
                "label": "Reach",
                "data": [buckets[d]["reach"] for d in DAY_NAMES],
                "backgroundColor": "#5B5FFF",
            },
            {
                "label": "Engagement",
                "data": [buckets[d]["engagement"] for d in DAY_NAMES],
                "backgroundColor": "#FF5B6B",
            },
        ],
        "empty": all(v["reach"] == 0 and v["engagement"] == 0 for v in buckets.values()),
        "days": days,
    }
