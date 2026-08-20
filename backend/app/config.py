"""
Application configuration for the AI Local Business Marketing Agent API.
All values can be overridden via environment variables / .env file.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# ---------------------------------------------------------------------------
# Firebase configuration
# ---------------------------------------------------------------------------
FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "").strip()
FIREBASE_STORAGE_BUCKET = os.getenv("FIREBASE_STORAGE_BUCKET", "").strip()

# Path to a service-account JSON file (preferred for the backend).
FIREBASE_SERVICE_ACCOUNT_PATH = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip()
# Or the raw JSON content if you prefer not to reference a file.
FIREBASE_SERVICE_ACCOUNT_JSON = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
GOOGLE_APPLICATION_CREDENTIALS = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "").strip()

# If no Firebase credentials are configured the API runs in DEV mode:
# authentication is bypassed (any request is accepted as the demo user) and
# data is persisted to a local JSON file.
# Set FORCE_DEV_MODE=true in .env to always run in DEV mode even when
# Firebase credentials are present (useful for local testing).
_force_dev = os.getenv("FORCE_DEV_MODE", "false").strip().lower() == "true"
DEV_MODE = _force_dev or not (FIREBASE_PROJECT_ID and (
    FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS
))

DEV_USER_ID = os.getenv("DEV_USER_ID", "demo-user").strip()
DEV_USER_EMAIL = os.getenv("DEV_USER_EMAIL", "demo@business.com").strip()

# ---------------------------------------------------------------------------
# Gemini live AI content generation
# ---------------------------------------------------------------------------
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash").strip()
# When no API key is configured, generation falls back to templated copy so the
# app remains usable for local dev/demo.
GEMINI_ENABLED = bool(GEMINI_API_KEY)

# ---------------------------------------------------------------------------
# Server
# ---------------------------------------------------------------------------
APP_NAME = os.getenv("APP_NAME", "AI Local Business Marketing Agent")
APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
DEBUG = os.getenv("DEBUG", "false").lower() == "true"

# Comma separated list of allowed CORS origins.
FRONTEND_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5174,http://127.0.0.1:5174",
    ).split(",")
    if o.strip()
]

# ---------------------------------------------------------------------------
# Storage (DEV mode fallback)
# ---------------------------------------------------------------------------
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
LOCAL_DB_PATH = DATA_DIR / "local_db.json"

# ---------------------------------------------------------------------------
# Application constants
# ---------------------------------------------------------------------------
PLATFORMS = {
    "facebook": {
        "name": "Facebook",
        "icon": "📘",
        "max_length": 63206,
        "supports_media": True,
        "supports_links": True,
        "color": "#1877F2",
    },
    "instagram": {
        "name": "Instagram",
        "icon": "📸",
        "max_length": 2200,
        "supports_media": True,
        "supports_links": False,
        "color": "#E1306C",
    },
    "google_business": {
        "name": "Google Business",
        "icon": "📍",
        "max_length": 1500,
        "supports_media": True,
        "supports_links": True,
        "color": "#4285F4",
    },
    "whatsapp": {
        "name": "WhatsApp",
        "icon": "💬",
        "max_length": 4096,
        "supports_media": True,
        "supports_links": True,
        "color": "#25D366",
    },
    "email": {
        "name": "Email",
        "icon": "📧",
        "max_length": 50000,
        "supports_media": True,
        "supports_links": True,
        "color": "#EA4335",
    },
}

BUSINESS_TYPES = {
    "restaurant": {
        "name": "Restaurant",
        "icon": "🍽️",
        "content_themes": ["Food", "Dining", "Cuisine", "Ambiance", "Service"],
        "hashtags": ["#Foodie", "#Restaurant", "#Dining", "#Cuisine", "#FoodLovers"],
    },
    "gym": {
        "name": "Gym/Fitness",
        "icon": "💪",
        "content_themes": ["Fitness", "Workout", "Health", "Transformation", "Motivation"],
        "hashtags": ["#Fitness", "#Gym", "#Workout", "#Health", "#FitLife"],
    },
    "shop": {
        "name": "Shop/Retail",
        "icon": "🛍️",
        "content_themes": ["Products", "Sale", "Fashion", "Deals", "Style"],
        "hashtags": ["#Shop", "#Retail", "#Fashion", "#Deals", "#Shopping"],
    },
    "clinic": {
        "name": "Clinic/Healthcare",
        "icon": "🏥",
        "content_themes": ["Health", "Wellness", "Care", "Medical", "Wellbeing"],
        "hashtags": ["#Health", "#Wellness", "#Healthcare", "#Medical", "#Care"],
    },
}

CAMPAIGN_TYPES = {
    "promotional": {"name": "Promotional", "structure": "Hook → Value → Call to Action"},
    "educational": {"name": "Educational", "structure": "Question → Answer → Learning → CTA"},
    "engagement": {"name": "Engagement", "structure": "Question → Story → Engage → CTA"},
    "brand_story": {"name": "Brand Story", "structure": "Hook → Story → Connection → CTA"},
    "testimonial": {"name": "Testimonial", "structure": "Problem → Result → CTA"},
}

CAMPAIGN_STATUSES = ["draft", "scheduled", "published", "archived"]