"""
Authentication dependency.

In production the request must carry an `Authorization: Bearer <firebase-id-token>`
header. We verify it with the Firebase Admin SDK and return the user dict.

In DEV mode (no Firebase configured) the header is optional; a fixed demo user is
returned so the whole stack can be developed and tested locally.
"""

from __future__ import annotations

from typing import Dict

from fastapi import Depends, Header, HTTPException, status

from . import firebase


class AuthError(HTTPException):
    def __init__(self, detail: str = "Invalid authentication credentials"):
        super().__init__(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


def get_current_user(authorization: str = Header(None)) -> Dict[str, str]:
    """Resolve the authenticated user from the Firebase ID token."""
    if firebase.is_dev_mode():
        return {
            "uid": firebase.config.DEV_USER_ID,
            "email": firebase.config.DEV_USER_EMAIL,
            "name": firebase.config.DEV_USER_EMAIL.split("@")[0].title(),
            "dev": True,
        }

    if not authorization or not authorization.lower().startswith("bearer "):
        raise AuthError("Missing bearer token")

    token = authorization.split(" ", 1)[1].strip()
    try:
        from firebase_admin import auth as fb_auth

        decoded = fb_auth.verify_id_token(token)
    except Exception as exc:  # noqa: BLE001
        raise AuthError(f"Invalid token: {exc}") from exc

    return {
        "uid": decoded.get("uid", ""),
        "email": decoded.get("email", ""),
        "name": decoded.get("name", ""),
        "picture": decoded.get("picture", ""),
        "dev": False,
    }


# Convenience alias used by routers.
UserDep = Depends(get_current_user)
