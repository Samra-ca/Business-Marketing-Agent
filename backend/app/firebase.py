"""
Firebase Admin SDK bootstrap.

If valid Firebase credentials are found we initialise Firebase Admin (used for
ID-token verification and Firestore access). Otherwise we run in DEV mode and
every request is treated as the demo user.
"""

from __future__ import annotations

import json
import os
from typing import Optional

from . import config

app: Optional[object] = None
db = None  # Firestore client

try:
    import firebase_admin
    from firebase_admin import credentials as fb_credentials
    from firebase_admin import firestore as fb_firestore
except ImportError:  # pragma: no cover
    firebase_admin = None
    fb_credentials = None
    fb_firestore = None


def _load_credentials():
    """Return a credentials object or None."""
    if not firebase_admin:
        return None

    if config.FIREBASE_SERVICE_ACCOUNT_JSON:
        return fb_credentials.Certificate(json.loads(config.FIREBASE_SERVICE_ACCOUNT_JSON))
    if config.FIREBASE_SERVICE_ACCOUNT_PATH:
        return fb_credentials.Certificate(config.FIREBASE_SERVICE_ACCOUNT_PATH)
    if config.GOOGLE_APPLICATION_CREDENTIALS:
        return fb_credentials.ApplicationDefault()
    return None


def init_firebase():
    """Initialise the Firebase Admin app once."""
    global app, db

    if config.DEV_MODE:
        return None, None

    if app is not None:
        return app, db

    options = {}
    if config.FIREBASE_PROJECT_ID:
        options["projectId"] = config.FIREBASE_PROJECT_ID
    if config.FIREBASE_STORAGE_BUCKET:
        options["storageBucket"] = config.FIREBASE_STORAGE_BUCKET

    cred = _load_credentials()
    try:
        app = firebase_admin.initialize_app(cred, options)
        db = fb_firestore.client(app)
    except Exception:  # noqa: BLE001 - fall back to DEV mode on any failure
        app = None
        db = None
        config.DEV_MODE = True

    return app, db


APP, DB = init_firebase()


def is_dev_mode() -> bool:
    return config.DEV_MODE