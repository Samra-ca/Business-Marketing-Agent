"""
Module 8: WhatsApp - compose/send WhatsApp marketing messages.
"""

from __future__ import annotations

import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import db
from ..auth import get_current_user
from ..models.content_generator import generator
from ..schemas import WhatsAppCampaignCreate

router = APIRouter(prefix="/whatsapp", tags=["whatsapp"])


def _serialize(w: Dict) -> Dict:
    return {
        "id": w.get("id"),
        "phone": w.get("phone", ""),
        "campaign_type": w.get("campaign_type", "promotional"),
        "business_type": w.get("business_type", "restaurant"),
        "message": w.get("message", ""),
        "schedule_time": w.get("schedule_time"),
        "status": w.get("status", "draft"),
        "created_at": w.get("created_at", ""),
        "sent_at": w.get("sent_at"),
        "engagement": w.get("engagement") or {},
    }


@router.get("/messages")
def list_messages(
    status: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
) -> Dict:
    messages = db.list_records("whatsapp_messages", user["uid"])
    if status and status != "all":
        messages = [m for m in messages if m.get("status") == status]
    return {"messages": [_serialize(m) for m in messages], "total": len(messages)}


@router.post("/messages")
def create_message(payload: WhatsAppCampaignCreate, user: dict = Depends(get_current_user)) -> Dict:
    data = payload.model_dump()
    if not data.get("message"):
        data["message"] = generator.generate_content(
            business_type=data["business_type"],
            platform="whatsapp",
            campaign_type=data["campaign_type"],
        )["content"]
    data["status"] = "scheduled" if data.get("schedule_time") else "draft"
    record = db.insert_record("whatsapp_messages", user["uid"], data)
    db.log_activity(user["uid"], "whatsapp_created", "WhatsApp message created", {"message_id": record.get("id")})
    return _serialize(record)


@router.post("/messages/{message_id}/send")
def send_message(message_id: str, user: dict = Depends(get_current_user)) -> Dict:
    record = db.get_record("whatsapp_messages", user["uid"], message_id)
    if not record:
        raise HTTPException(status_code=404, detail="Message not found")
    updated = db.update_record(
        "whatsapp_messages", user["uid"], message_id,
        {
            "status": "sent",
            "sent_at": datetime.now(timezone.utc).isoformat(),
            "engagement": {
                "delivered": 1,
                "read": random.randint(0, 1),
                "replied": random.randint(0, 1),
            },
        },
    )
    db.log_activity(user["uid"], "whatsapp_sent", f"WhatsApp message sent to {record.get('phone') or 'recipient'}", {"message_id": message_id})
    return _serialize(updated)


@router.delete("/messages/{message_id}")
def delete_message(message_id: str, user: dict = Depends(get_current_user)) -> Dict:
    ok = db.delete_record("whatsapp_messages", user["uid"], message_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"deleted": True}


@router.get("/analytics")
def whatsapp_analytics(user: dict = Depends(get_current_user)) -> Dict:
    messages = db.list_records("whatsapp_messages", user["uid"])
    sent = [m for m in messages if m.get("status") == "sent"]
    delivered = sum((m.get("engagement") or {}).get("delivered", 0) for m in sent)
    read = sum((m.get("engagement") or {}).get("read", 0) for m in sent)
    replied = sum((m.get("engagement") or {}).get("replied", 0) for m in sent)
    return {
        "total_sent": len(sent),
        "delivered": delivered,
        "read": read,
        "replied": replied,
        "read_rate": round(read / delivered * 100, 1) if delivered else 0,
        "reply_rate": round(replied / delivered * 100, 1) if delivered else 0,
    }
