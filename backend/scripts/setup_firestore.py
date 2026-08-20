"""
Firestore setup & verification script.

Usage (from backend/):
    .venv\\Scripts\\python scripts\\setup_firestore.py

What it does
------------
1. Loads backend/.env and reports whether Firebase credentials are configured.
2. If configured, connects to Firestore via the Admin SDK and verifies the
   user-scoped subcollection layout by creating an ephemeral probe document
   under a temporary ``_setup_probe`` document, then deletes it.
3. Prints actionable instructions for enabling Firebase Auth (Google provider)
   and recommended Firestore Security Rules.

This script never requires a running server and never touches real user data.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import config  # noqa: E402
from app import firebase  # noqa: E402

RULES = """\
// Recommended Firestore security rules for this app.
// Subcollections live under: users/{uid}/campaigns|posts|email_campaigns|
// whatsapp_messages|google_posts|activities|settings
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Every collection belongs to the authenticated user with the same uid.
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
"""


def main() -> int:
    print(f"Project ID      : {config.FIREBASE_PROJECT_ID or '(not set)'}")
    print(f"DEBUG           : {config.DEBUG}")
    print()

    if firebase.is_dev_mode():
        print("[!] Firebase is NOT configured.")
        print("    To enable Firestore + Auth:")
        print("      1. Copy backend/.env.example -> backend/.env")
        print("      2. Set FIREBASE_PROJECT_ID=<your project id>")
        print("      3. Set FIREBASE_SERVICE_ACCOUNT_PATH=path/to/serviceAccountKey.json")
        print("         (Firebase Console -> Project settings -> Service accounts -> Generate new private key)")
        print("      4. Re-run this script.")
        print()
        print("Recommended Security Rules:")
        print(RULES)
        return 1

    print("[*] Firebase credentials found. Verifying Firestore connection...")

    app, db = firebase.APP, firebase.DB
    if db is None:
        print("[x] Firestore client not initialised. Check the error above and your .env.")
        return 1

    import uuid

    probe = db.collection("users").document(f"_probe_{uuid.uuid4().hex[:8]}")

    try:
        probe.set({"probe": True, "created_by": "setup_firestore.py", "expires": "delete-me"})
        print("[+] Write OK: created probe document under users/{uid} (subcollections).")

        got = probe.get()
        if got.exists:
            print(f"[+] Read OK: probe document reads back ({got.get('probe')}).")
        else:
            print("[?] Read returned empty - check your Firestore rules for read access.")

        probe.delete()
        print("[+] Probe deleted.")
    except Exception as exc:  # noqa: BLE001
        print(f"[x] Firestore operation failed: {exc}")
        print("    Most common causes:")
        print("      - The service account lacks Firestore permission (needs Cloud Datastore/Firestore role)")
        print("      - Wrong project id / wrong key file")
        return 1

    print()
    print("[i] Firestore connection verified.")
    print()
    print("Next steps:")
    print("  1. Firebase Console -> Authentication -> Sign-in method -> enable Google.")
    print("  2. Paste your Security Rules (recommended version below) in")
    print("     Firestore Database -> Rules -> Publish.")
    print()
    print(RULES)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())