"""
Persistence layer.

PRODUCTION (Firebase configured):
    Firestore uses user-scoped subcollections:
        users/{uid}/campaigns/{id}
        users/{uid}/posts/{id}
        users/{uid}/email_campaigns/{id}
        users/{uid}/whatsapp_messages/{id}
        users/{uid}/google_posts/{id}
        users/{uid}/activities/{id}
        users/{uid}/settings (single doc "default")

    Separate top-level collections are NOT used so every query stays bounded
    to the authenticated user (no `where uid ==` filters, faster + properly
    partitioned).

DEV mode (no credentials):
    A single JSON file persisted to disk, scoped by uid.
"""

from __future__ import annotations

import json
import threading
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from . import firebase

_lock = threading.Lock()
_memory: Dict[str, List[Dict[str, Any]]] = {
    "campaigns": [],
    "posts": [],
    "email_campaigns": [],
    "whatsapp_messages": [],
    "google_posts": [],
    "activities": [],
}


def _utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


_EMPTY = {"campaigns": [], "posts": [], "email_campaigns": [], "whatsapp_messages": [], "google_posts": [], "activities": []}


def _load_local():
    global _memory
    path = firebase.config.LOCAL_DB_PATH
    if path.exists():
        try:
            _memory = {**_EMPTY, **json.loads(path.read_text(encoding="utf-8"))}
        except Exception:  # noqa: BLE001
            _memory = dict(_EMPTY)
    else:
        _memory = dict(_EMPTY)


def _save_local():
    path = firebase.config.LOCAL_DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(_memory, indent=2), encoding="utf-8")


# ---------------------------------------------------------------------------
# Firestore subcollection helpers
# ---------------------------------------------------------------------------

def _user_col(name: str, uid: str):
    """Firestore subcollection ref users/{uid}/{name}; None in DEV mode."""
    if firebase.is_dev_mode():
        return None
    return firebase.db.collection("users").document(uid).collection(name)


def _all_records(name: str, uid: str) -> List[Dict[str, Any]]:
    if firebase.is_dev_mode():
        with _lock:
            return [dict(r) for r in _memory.get(name, []) if r.get("uid") == uid]

    docs = _user_col(name, uid).get()
    return [{**doc.to_dict(), "id": doc.id} for doc in docs]


def _insert(name: str, uid: str, data: Dict[str, Any]) -> str:
    data = dict(data)
    data.setdefault("uid", uid)
    data.setdefault("created_at", _utcnow())

    if firebase.is_dev_mode():
        with _lock:
            rid = data.get("id") or uuid.uuid4().hex
            data["id"] = rid
            _memory.setdefault(name, []).append(data)
            _save_local()
            return rid

    doc_ref = _user_col(name, uid).document()
    doc_ref.set(data)
    return doc_ref.id


def _update(name: str, uid: str, record_id: str, updates: Dict[str, Any]) -> bool:
    updates = dict(updates)
    updates.pop("id", None)
    updates.pop("uid", None)
    updates.setdefault("updated_at", _utcnow())

    if firebase.is_dev_mode():
        with _lock:
            for rec in _memory.get(name, []):
                if rec.get("id") == record_id and rec.get("uid") == uid:
                    rec.update(updates)
                    _save_local()
                    return True
            return False

    doc_ref = _user_col(name, uid).document(record_id)
    doc = doc_ref.get()
    if not doc.exists:
        return False
    doc_ref.update(updates)
    return True


def _delete(name: str, uid: str, record_id: str) -> bool:
    if firebase.is_dev_mode():
        with _lock:
            before = len(_memory.get(name, []))
            _memory[name] = [r for r in _memory[name] if not (r.get("id") == record_id and r.get("uid") == uid)]
            _save_local()
            return len(_memory[name]) < before

    doc_ref = _user_col(name, uid).document(record_id)
    doc = doc_ref.get()
    if not doc.exists:
        return False
    doc_ref.delete()
    return True


# ---------------------------------------------------------------------------
# Public helpers
# ---------------------------------------------------------------------------

def list_records(name: str, uid: str, order_by: Optional[str] = "created_at", descending: bool = True) -> List[Dict]:
    records = _all_records(name, uid)
    if order_by:
        records.sort(key=lambda r: r.get(order_by, ""), reverse=descending)
    return records


def get_record(name: str, uid: str, record_id: str) -> Optional[Dict]:
    if firebase.is_dev_mode():
        for rec in _all_records(name, uid):
            if rec.get("id") == record_id:
                return rec
        return None

    doc = _user_col(name, uid).document(record_id).get()
    return {**doc.to_dict(), "id": record_id} if doc.exists else None


def insert_record(name: str, uid: str, data: Dict[str, Any]) -> Dict:
    rid = _insert(name, uid, data)
    return get_record(name, uid, rid) or {**data, "id": rid}


def update_record(name: str, uid: str, record_id: str, updates: Dict[str, Any]) -> Optional[Dict]:
    ok = _update(name, uid, record_id, updates)
    if not ok:
        return None
    return get_record(name, uid, record_id)


def delete_record(name: str, uid: str, record_id: str) -> bool:
    return _delete(name, uid, record_id)


def log_activity(uid: str, type_: str, message: str, extra: Optional[Dict] = None) -> None:
    """Append an entry to the activity feed (used by Recent Activity)."""
    record = {
        "type": type_,
        "message": message,
        "created_at": _utcnow(),
        **(extra or {}),
    }
    _insert("activities", uid, record)


# Initialise the local store on import.
_load_local()