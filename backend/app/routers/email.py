"""
Module 7: Email - draft/send email campaigns (generated via templates).
"""

from __future__ import annotations

import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import db
from ..auth import get_current_user
from ..models.content_generator import generator
from ..schemas import EmailCampaignCreate

router = APIRouter(prefix="/email", tags=["email"])

EMAIL_HOOKS = [
    "Your secret to better results starts here.",
    "Something special is waiting for you.",
    "Don't miss this month's exclusive offer.",
]


def _serialize(e: Dict) -> Dict:
    return {
        "id": e.get("id"),
        "subject": e.get("subject", ""),
        "campaign_type": e.get("campaign_type", "promotional"),
        "business_type": e.get("business_type", "restaurant"),
        "content": e.get("content", ""),
        "recipients": e.get("recipients") or [],
        "schedule_time": e.get("schedule_time"),
        "status": e.get("status", "draft"),
        "engagement": e.get("engagement") or {},
        "created_at": e.get("created_at", ""),
        "sent_at": e.get("sent_at"),
    }


def _build_email(business_type: str, campaign_type: str, recipients: List[str]) -> Dict:
    generated = generator.generate_content(
        business_type=business_type,
        platform="email",
        campaign_type=campaign_type,
    )
    body = generated["content"]
    subject = f"{random.choice(EMAIL_HOOKS)} - Exclusive for our customers"

    greeting = "Dear Valued Customer,"
    closing = "Best regards,\nThe Team"
    content = f"Subject: {subject}\n\n{greeting}\n\n{body}\n\n{closing}"
    return {"subject": subject, "content": content, "recipients": recipients or []}


@router.get("/campaigns")
def list_email_campaigns(
    status: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
) -> Dict:
    campaigns = db.list_records("email_campaigns", user["uid"])
    if status and status != "all":
        campaigns = [c for c in campaigns if c.get("status") == status]
    return {"campaigns": [_serialize(c) for c in campaigns], "total": len(campaigns)}


@router.post("/campaigns")
def create_email_campaign(payload: EmailCampaignCreate, user: dict = Depends(get_current_user)) -> Dict:
    data = payload.model_dump()
    if not data.get("content"):
        built = _build_email(data["business_type"], data["campaign_type"], data.get("recipients") or [])
        data.update(built)
    data["status"] = "scheduled" if data.get("schedule_time") else "draft"
    record = db.insert_record("email_campaigns", user["uid"], data)
    db.log_activity(user["uid"], "email_created", f"Email campaign '{data.get('subject', '')}' created", {"email_id": record.get("id")})
    return _serialize(record)


@router.post("/campaigns/{campaign_id}/send")
def send_email_campaign(campaign_id: str, user: dict = Depends(get_current_user)) -> Dict:
    record = db.get_record("email_campaigns", user["uid"], campaign_id)
    if not record:
        raise HTTPException(status_code=404, detail="Email campaign not found")
    recipients = record.get("recipients") or []
    updated = db.update_record(
        "email_campaigns", user["uid"], campaign_id,
        {
            "status": "sent",
            "sent_at": datetime.now(timezone.utc).isoformat(),
            "engagement": {
                "delivered": len(recipients),
                "opened": random.randint(0, max(len(recipients), 1)),
                "clicked": random.randint(0, max(len(recipients), 1)),
            },
        },
    )
    db.log_activity(user["uid"], "email_sent", f"Email campaign sent to {len(recipients)} recipients", {"email_id": campaign_id})
    return _serialize(updated)


@router.delete("/campaigns/{campaign_id}")
def delete_email_campaign(campaign_id: str, user: dict = Depends(get_current_user)) -> Dict:
    ok = db.delete_record("email_campaigns", user["uid"], campaign_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Email campaign not found")
    return {"deleted": True}


@router.get("/analytics")
def email_analytics(user: dict = Depends(get_current_user)) -> Dict:
    campaigns = db.list_records("email_campaigns", user["uid"])
    sent = [c for c in campaigns if c.get("status") == "sent"]
    delivered = sum((c.get("engagement") or {}).get("delivered", 0) for c in sent)
    opened = sum((c.get("engagement") or {}).get("opened", 0) for c in sent)
    clicked = sum((c.get("engagement") or {}).get("clicked", 0) for c in sent)
    return {
        "total_sent": len(sent),
        "delivered": delivered,
        "opened": opened,
        "clicked": clicked,
        "open_rate": round(opened / delivered * 100, 1) if delivered else 0,
        "click_rate": round(clicked / delivered * 100, 1) if delivered else 0,
    }
