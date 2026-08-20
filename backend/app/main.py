"""
FastAPI application entry point for the AI Local Business Marketing Agent.
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import config
from .routers import analytics, campaigns, dashboard, email, google, settings, social, setup, upload, whatsapp

app = FastAPI(
    title=config.APP_NAME,
    version=config.APP_VERSION,
    description="AI-powered marketing automation for local businesses.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router)
app.include_router(setup.router)
app.include_router(campaigns.router)
app.include_router(social.router)
app.include_router(email.router)
app.include_router(whatsapp.router)
app.include_router(google.router)
app.include_router(analytics.router)
app.include_router(settings.router)
app.include_router(upload.router)

# Serve uploaded media (registered after API routers so routes win).
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploaded", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/", tags=["health"])
def root():
    return {
        "app": config.APP_NAME,
        "version": config.APP_VERSION,
        "status": "ok",
        "dev_mode": config.DEV_MODE,
    }


@app.get("/health", tags=["health"])
def health():
    return {"status": "healthy", "dev_mode": config.DEV_MODE}
