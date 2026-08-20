"""
Firebase / Firestore setup & diagnostics.

Exposes endpoints that verify the backend can talk to Firebase Auth and
Firestore, and a small guard endpoint for the settings module.
"""

from __future__ import annotations

from typing import Dict

from fastapi import APIRouter, Depends

from .. import firebase
from ..config import FIREBASE_PROJECT_ID, DEV_MODE, GEMINI_MODEL, GEMINI_API_KEY
from ..models import gemini_client

router = APIRouter(prefix="/setup", tags=["setup"])


@router.get("/status")
def setup_status() -> Dict:
    """Full Firebase connection status for dashboard diagnostics."""
    project = FIREBASE_PROJECT_ID or ""
    cred_path_set = bool(firebase.config.FIREBASE_SERVICE_ACCOUNT_PATH)
    cred_json_set = bool(firebase.config.FIREBASE_SERVICE_ACCOUNT_JSON)
    adc_set = bool(firebase.config.GOOGLE_APPLICATION_CREDENTIALS)

    firestore_connected = False
    if not firebase.is_dev_mode() and firebase.db is not None:
        try:
            # Cheap connectivity probe against the first tenable collection.
            firebase.db.collection("users").limit(1).get()
            firestore_connected = True
        except Exception:  # noqa: BLE001
            firestore_connected = False

    gem = gemini_client.status()

    return {
        "configured": not firebase.is_dev_mode(),
        "project_id": project,
        "service_account_path_set": cred_path_set,
        "service_account_json_set": cred_json_set,
        "application_default_credentials_set": adc_set,
        "firestore_connected": firestore_connected,
        "dev_mode": firebase.is_dev_mode(),
        "gemini": gem,
        "hint": (
            "Running in DEV mode with a local JSON file. Add Firebase credentials to "
            "backend/.env (FIREBASE_PROJECT_ID + FIREBASE_SERVICE_ACCOUNT_PATH) to enable "
            "real Firestore storage and token verification."
            if firebase.is_dev_mode()
            else "Firebase configured."
        ),
    }
