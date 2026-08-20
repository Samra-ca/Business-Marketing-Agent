"""
Module 11: History - campaign CRUD + listing (also the backbone for campaign data
everywhere else).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import db
from ..auth import get_current_user
from ..config import PLATFORMS
from ..models.content_generator import generator
from ..schemas import CampaignCreate, CampaignUpdate

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


def _serialize(c: Dict) -> Dict:
    return {
        "id": c.get("id"),
        "name": c.get("name", "Unnamed"),
        "type": c.get("type", "promotional"),
        "platform": c.get("platform", "facebook"),
        "platform_name": PLATFORMS.get(c.get("platform"), {}).get("name", c.get("platform")),
        "platform_icon": PLATFORMS.get(c.get("platform"), {}).get("icon", ""),
        "business_type": c.get("business_type", "restaurant"),
        "content": c.get("content", ""),
        "status": c.get("status", "draft"),
        "schedule_time": c.get("schedule_time"),
        "media_urls": c.get("media_urls") or [],
        "metadata": c.get("metadata") or {},
        "engagement": c.get("engagement") or {},
        "created_at": c.get("created_at", ""),
        "published_at": c.get("published_at") or (c.get("metadata") or {}).get("published_at"),
    }


@router.get("")
def list_campaigns(
    platform: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
) -> Dict:
    """List campaigns with optional filters (used by the History module)."""
    campaigns = db.list_records("campaigns", user["uid"])
    if platform and platform != "all":
        campaigns = [c for c in campaigns if c.get("platform") == platform]
    if status and status != "all":
        campaigns = [c for c in campaigns if c.get("status") == status]
    if search:
        s = search.lower()
        campaigns = [c for c in campaigns if s in (c.get("name") or "").lower() or s in (c.get("content") or "").lower()]

    counts = {"draft": 0, "scheduled": 0, "published": 0, "archived": 0}
    for c in campaigns:
        st = c.get("status", "draft")
        counts[st] = counts.get(st, 0) + 1

    return {"campaigns": [_serialize(c) for c in campaigns], "counts": counts, "total": len(campaigns)}


@router.post("")
def create_campaign(payload: CampaignCreate, user: dict = Depends(get_current_user)) -> Dict:
    data = payload.model_dump()

    if not data.get("content") and data.get("platform") != "email":
        data["content"] = generator.generate_content(
            business_type=data["business_type"],
            platform=data["platform"],
            campaign_type=data["type"],
        )["content"]

    if data.get("status") == "published":
        data["published_at"] = (data.get("metadata") or {}).get("published_at") or datetime.now(timezone.utc).isoformat()

    record = db.insert_record("campaigns", user["uid"], data)
    db.log_activity(user["uid"], "campaign_created", f"Campaign '{data.get('name')}' created", {"campaign_id": record.get("id")})
    return _serialize(record)


@router.get("/{campaign_id}")
def get_campaign(campaign_id: str, user: dict = Depends(get_current_user)) -> Dict:
    record = db.get_record("campaigns", user["uid"], campaign_id)
    if not record:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return _serialize(record)


@router.patch("/{campaign_id}")
def update_campaign(campaign_id: str, payload: CampaignUpdate, user: dict = Depends(get_current_user)) -> Dict:
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates.get("status") == "published":
        updates["published_at"] = (updates.get("metadata") or {}).get("published_at") or datetime.now(timezone.utc).isoformat()
    record = db.update_record("campaigns", user["uid"], campaign_id, updates)
    if not record:
        raise HTTPException(status_code=404, detail="Campaign not found")
    db.log_activity(user["uid"], "campaign_updated", f"Campaign '{record.get('name')}' updated", {"campaign_id": campaign_id})
    return _serialize(record)


@router.delete("/{campaign_id}")
def delete_campaign(campaign_id: str, user: dict = Depends(get_current_user)) -> Dict:
    ok = db.delete_record("campaigns", user["uid"], campaign_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Campaign not found")
    db.log_activity(user["uid"], "campaign_deleted", "Campaign deleted", {"campaign_id": campaign_id})
    return {"deleted": True}


@router.post("/{campaign_id}/duplicate")
def duplicate_campaign(campaign_id: str, user: dict = Depends(get_current_user)) -> Dict:
    record = db.get_record("campaigns", user["uid"], campaign_id)
    if not record:
        raise HTTPException(status_code=404, detail="Campaign not found")
    copy = {k: v for k, v in record.items() if k not in ("id", "uid", "created_at", "published_at", "engagement")}
    copy["name"] = f"{record.get('name', 'Campaign')} (Copy)"
    copy["status"] = "draft"
    new = db.insert_record("campaigns", user["uid"], copy)
    return _serialize(new)
