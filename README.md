# AI Local Business Marketing Agent

![Business Marketing Agent](marketingAgent.png)

A modern full-stack application that helps small businesses create, schedule and track
their digital marketing with a single AI assistant.

---

## 🛠️ Built With

<!-- Frontend -->
<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
<img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
<img src="https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=react-router&logoColor=white" />
<img src="https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" />
<img src="https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" />

<!-- Backend -->
<img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" />
<img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
<img src="https://img.shields.io/badge/Uvicorn-1F2937?style=for-the-badge&logo=gunicorn&logoColor=white" />
<img src="https://img.shields.io/badge/Pydantic-E92063?style=for-the-badge&logo=pydantic&logoColor=white" />
<img src="https://img.shields.io/badge/Firebase_Admin-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" />
<img src="https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" />
<img src="https://img.shields.io/badge/dotenv-ECD53F?style=for-the-badge&logo=dotenv&logoColor=black" />

> **Backend** — Python 🐍 · FastAPI 🚀 · Uvicorn ⚡ · Pydantic ✅ · Firebase Admin 🔥 · Gemini ✨ · python-dotenv 🧪
>
> **Frontend** — React ⚛️ · Vite ⚡ · React Router 🧭 · Firebase Web 🔐 · Chart.js 📊 · Material Symbols 🎨

---

## ✨ Features

- 🤖 **AI content generation** — one prompt generates captions, emails, WhatsApp
  messages and Google posts (live via Gemini, or template-based fallback).
- 📱 **Multi-channel publishing** — Social (Facebook/Instagram), Email, WhatsApp,
  Google Business.
- 👁️ **Live previews** — see exactly how your Facebook feed, Instagram post, WhatsApp
  chat bubble and Google search result will look before sending.
- 📊 **Analytics dashboard** — reach, engagement, conversions, trend charts,
  per-platform breakdowns and AI recommendations.
- 🗂️ **Campaign history** — search, filter, duplicate and re-run past campaigns.
- 🎨 **Custom theming** — change the app accent color, font size, business logo and
  business profile from Settings, applied instantly across the whole app.
- 💾 **Data backup** — export / import your full data as JSON, or clear all data.
- 🔁 **Business switcher** — quickly switch between business types
  (Restaurant, Gym, Shop, Clinic).

---

## 🧩 Modules

| # | Module | Route | Backend endpoint |
|---|--------|-------|------------------|
| 1 | Overview Dashboard | `/` | `GET /dashboard/*` |
| 2 | Campaign Creator | `/create` | `POST /campaigns` |
| 3 | Social Media | `/social` | `/social/*` |
| 4 | Email Marketing | `/email` | `/email/*` |
| 5 | WhatsApp Marketing | `/whatsapp` | `/whatsapp/*` |
| 6 | Google Business | `/google` | `/google/*` |
| 7 | Analytics & Insights | `/analytics` | `/analytics/*` |
| 8 | Campaign History | `/history` | `/campaigns/*` |
| 9 | Settings | `/settings` | `/settings/*` |

---

## 📁 Project structure

```
AI_local_business_marketing_agent/
├── backend/                       # FastAPI application (Python)
│   ├── app/
│   │   ├── main.py                # App entry point + CORS + routers
│   │   ├── config.py              # Env-driven configuration
│   │   ├── firebase.py            # Firebase Admin bootstrap / dev fallback
│   │   ├── auth.py                # Bearer-token verification dependency
│   │   ├── db.py                  # Firestore + local-JSON persistence layer
│   │   ├── schemas.py             # Pydantic models
│   │   ├── models/                # Content generator (template-based "AI")
│   │   └── routers/               # dashboard, campaigns, social, email,
│   │                              # whatsapp, google, analytics, settings
│   ├── scripts/                   # Helper scripts (e.g. seed_dummy_data.py)
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py                     # `python run.py` -> http://127.0.0.1:8000
└── frontend/                      # React + Vite SPA
    ├── src/
    │   ├── firebase.js            # Web SDK init (skipped in demo mode)
    │   ├── api.js                 # Typed API client (fetch wrapper)
    │   ├── theme.js               # Live accent-color / font-size theming
    │   ├── auth/                  # AuthContext + token/session helpers
    │   ├── components/            # Layout, Icon, UI components
    │   ├── pages/                 # One page per module
    │   └── styles/                # Global CSS (design tokens)
    ├── package.json
    └── .env.example
```

---

## 🚀 Getting started

### Option A — Quick start (no Firebase, DEV mode)

```bash
# 1. Backend  ->  http://127.0.0.1:8000
cd backend
python -m venv .venv
.venv\Scripts\activate                       # Windows
# source .venv/bin/activate                  # Linux/macOS
pip install -r requirements.txt
python run.py

# 2. Frontend (new terminal)  ->  http://localhost:5174
cd frontend
npm install
npm run dev
```

Open **http://localhost:5174**, click **Continue with Google** and you'll be signed
in as the demo user. Without Firebase configured the backend runs in **DEV mode**:
authentication is bypassed and data is stored in a local JSON file
(`backend/data/local_db.json`). Vite proxies `/api` → the backend, so the dev server
is all you need.

> To use dummy data for demo: `python backend/scripts/seed_dummy_data.py` (DEV mode only).

### Option B — Enable Firebase (production mode)

1. **Backend**: copy `backend/.env.example` → `backend/.env`, set
   `FIREBASE_PROJECT_ID` and download the service-account JSON to
   `FIREBASE_SERVICE_ACCOUNT_PATH` (Firebase Console → Project settings →
   Service accounts → Generate new private key).
2. **Frontend**: copy `frontend/.env.example` → `frontend/.env` and paste the web-app
   values from Firebase Console → Project settings → General → Your apps.
3. Enable **Google sign-in**: Firebase Console → Authentication → Sign-in method.
4. Restart both servers.

In production mode the backend verifies every request's Firebase ID token and stores
data in Firestore under user-scoped subcollections (`users/{uid}/...`):
`campaigns`, `posts`, `email_campaigns`, `whatsapp_messages`, `google_posts`,
`activities`, `settings`.

You can **force DEV mode** even with Firebase configured by setting
`FORCE_DEV_MODE=true` in `backend/.env`.

---

## 🌐 Environment variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `FIREBASE_PROJECT_ID` | Firebase project id |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Path to service-account JSON |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Raw service-account JSON (alternative) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to ADC credentials (alternative) |
| `FORCE_DEV_MODE` | `true` to always run DEV mode (local JSON DB) |
| `GEMINI_API_KEY` | Gemini key for live AI content (optional) |
| `GEMINI_MODEL` | Gemini model name |
| `DEV_USER_ID` / `DEV_USER_EMAIL` | Demo user used in DEV mode |
| `FRONTEND_ORIGINS` | Comma-separated allowed CORS origins |
| `DEBUG` | `true` for debug mode |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project id |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase sender id |
| `VITE_FIREBASE_APP_ID` | Firebase web app id |
| `VITE_API_URL` | Backend base URL (`/api` when using Vite proxy) |

---

## 🔌 Backend API summary

- `GET /health` — status + `dev_mode` flag
- `GET /setup/status` — configuration check (Firebase / Gemini / dev mode)
- `GET /dashboard/overview | performance | platform-distribution | recent-activity | quick-actions | performance-chart` — dashboard data
- `CRUD /campaigns` — list (+ filters), create, get, patch, delete, duplicate
- `/social/*` — generate content, create/schedule/publish posts, performance, "perfect" posts
- `/email/*` — create/send email campaigns, analytics
- `/whatsapp/*` — create/send broadcast messages, analytics
- `/google/*` — create/publish Google posts, analytics
- `/analytics/*` — summary, trend, per-platform breakdown, sentiment
- `/settings` — get/update business profile; `/settings/meta`; `/settings/export`,
  `/settings/import`, `/settings/clear-all`, `/settings/change-password`
- `/upload` — multi-file media upload (served back at `/uploaded/<file>`)

Interactive API docs: **http://127.0.0.1:8000/docs**

---

## 🧪 Scripts

| Script | Purpose |
|--------|---------|
| `backend/scripts/seed_dummy_data.py` | Seed sample campaigns / posts / activities (DEV mode) |
