"""
Module 12: Settings - business profile and preferences.
"""

from __future__ import annotations

from typing import Dict, Any

from fastapi import APIRouter, Depends, HTTPException

from pydantic import BaseModel, Field

from .. import db, firebase
from ..auth import get_current_user
from ..schemas import SettingsUpdate

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULTS = {
    "business_name": "Demo Business",
    "business_type": "restaurant",
    "email": "demo@business.com",
    "phone": "+1234567890",
    "address": "123 Main Street",
    "website": "www.demobusiness.com",
    "description": "Your business description here",
    "notification_preferences": {"email_notifications": True, "sms_notifications": False, "weekly_report": True},
    "branding": {"accent_color": "#6C63FF", "logo_url": ""},
    "analytics_preferences": {"track_engagement": True, "track_reach": True, "track_conversions": True},
    "platforms": {"facebook": {"enabled": False}, "whatsapp": {"enabled": False}, "instagram": {"enabled": False}, "google": {"enabled": False}},
    "appearance": {"accent": "#4d41df", "font_size": "14px"},
    "ai": {"tone": "Professional", "auto_generate": True},
    "logo": "",
}


def _normalize_appearance(app: Dict) -> Dict:
    """Normalize accent_color -> accent for backward compat."""
    if not isinstance(app, dict):
        return DEFAULTS["appearance"]
    out = {**DEFAULTS["appearance"], **app}
    if "accent_color" in out and "accent" not in out:
        out["accent"] = out.pop("accent_color")
    return out


def _get_or_create(user_id: str) -> Dict:
    settings = db.get_record("settings", user_id, "default")
    if settings is None:
        return db.insert_record("settings", user_id, {**DEFAULTS, "id": "default"})
    merged = {**DEFAULTS, **settings}
    for key in ("platforms", "appearance", "ai", "branding", "notification_preferences", "analytics_preferences"):
        if key in settings:
            if key == "appearance":
                merged[key] = _normalize_appearance(settings[key])
            else:
                merged[key] = {**DEFAULTS.get(key, {}), **settings.get(key, {})}
    return merged


def _deep_merge(base: Dict, updates: Dict) -> Dict:
    result = {**base}
    for k, v in updates.items():
        if k in result and isinstance(result[k], dict) and isinstance(v, dict):
            if k == "appearance":
                result[k] = _normalize_appearance(_deep_merge(result[k], v))
            else:
                result[k] = _deep_merge(result[k], v)
        else:
            result[k] = v
    return result


@router.get("")
def get_settings(user: dict = Depends(get_current_user)) -> Dict:
    return _get_or_create(user["uid"])


@router.patch("")
def update_settings(payload: SettingsUpdate, user: dict = Depends(get_current_user)) -> Dict:
    try:
        updates = {k: v for k, v in payload.model_dump().items() if v is not None}
        existing = db.get_record("settings", user["uid"], "default")
        if existing is None:
            db.insert_record("settings", user["uid"], {**DEFAULTS, "id": "default"})
            existing = DEFAULTS
        merged = _deep_merge(existing, updates)
        db.update_record("settings", user["uid"], "default", merged)
        db.log_activity(user["uid"], "settings_updated", "Business settings updated")
        return _get_or_create(user["uid"])
    except Exception as e:
        try:
            import traceback
            from pathlib import Path
            from ..config import BASE_DIR
            log_path = Path(BASE_DIR) / "data" / "settings_error.log"
            log_path.parent.mkdir(parents=True, exist_ok=True)
            log_path.write_text(traceback.format_exc(), encoding="utf-8")
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


@router.get("/meta")
def get_meta(user: dict = Depends(get_current_user)) -> Dict:
    """Available business types / platforms / campaign types for dropdowns."""
    from ..config import BUSINESS_TYPES, CAMPAIGN_TYPES, PLATFORMS

    return {
        "business_types": BUSINESS_TYPES,
        "platforms": PLATFORMS,
        "campaign_types": CAMPAIGN_TYPES,
    }


COLLECTIONS = ["campaigns", "posts", "email_campaigns", "whatsapp_messages", "google_posts", "activities", "settings"]


@router.get("/export")
def export_data(user: dict = Depends(get_current_user)) -> Dict:
    """Export every record belonging to the user as a portable backup."""
    try:
        from datetime import datetime, timezone
        from ..config import APP_NAME, APP_VERSION

        return {
            "app": APP_NAME,
            "version": APP_VERSION,
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "user": {"uid": user["uid"], "email": user.get("email", ""), "name": user.get("name", "")},
            "data": {name: db.list_records(name, user["uid"], order_by=None) for name in COLLECTIONS},
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


class ImportPayload(BaseModel):
    data: Dict[str, Any] = Field(default_factory=dict)


@router.post("/import")
def import_data(payload: ImportPayload, user: dict = Depends(get_current_user)) -> Dict:
    """Restore a previously exported backup for the current user."""
    try:
        imported = payload.data or {}
        counts = {}
        for name in COLLECTIONS:
            records = imported.get(name) or []
            if not isinstance(records, list):
                continue
            for rec in records:
                if not isinstance(rec, dict):
                    continue
                rec = dict(rec)
                rec.pop("id", None)
                rec.pop("uid", None)
                db.insert_record(name, user["uid"], rec)
            counts[name] = len(records)
        db.log_activity(user["uid"], "data_imported", "Data backup imported")
        return {"imported": counts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


class ClearAllPayload(BaseModel):
    pass


@router.post("/clear-all")
def clear_all(user: dict = Depends(get_current_user)) -> Dict:
    """Delete every record for the user (destructive, must be confirmed)."""
    try:
        for name in COLLECTIONS:
            for rec in db.list_records(name, user["uid"], order_by=None):
                db.delete_record(name, user["uid"], rec.get("id", ""))
        return {"cleared": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")


class PasswordChange(BaseModel):
    current_password: str = ""
    new_password: str = Field(..., min_length=6)


@router.post("/change-password")
def change_password(payload: PasswordChange, user: dict = Depends(get_current_user)) -> Dict:
    """Change the account password.

    In DEV mode there is no real credential store, so we simply record the
    change and return success. In production this delegates to Firebase Admin.
    """
    try:
        if firebase.is_dev_mode():
            db.log_activity(user["uid"], "password_changed", "Password updated")
            return {"changed": True, "dev": True}
        from firebase_admin import auth as fb_auth

        fb_auth.update_user(user["uid"], password=payload.new_password)
        db.log_activity(user["uid"], "password_changed", "Password updated")
        return {"changed": True, "dev": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")