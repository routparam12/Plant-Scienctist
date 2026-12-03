<div align="center">

# Plant Scientist

**AI-powered multilingual plant pathology diagnosis, voice-first agronomy assistant, and crop lifecycle tracking platform across Web and Mobile.**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Expo](https://img.shields.io/badge/Expo-SDK%2057%20%7C%20RN%200.86-000020?style=flat-square&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B%20%2F%206.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB%20%2B%20Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows/backend.yml)

[Features](#key-features) · [Architecture](#system-architecture) · [Tech Stack](#tech-stack) · [Project Structure](#monorepo-structure) · [API Reference](#core-api-endpoints) · [Getting Started](#getting-started) · [Deployment](#cicd--production-deployment)

</div>

---

## Overview

**Plant Scientist** is a farmer-centric agricultural intelligence monorepo designed to make plant disease diagnosis and agronomy guidance accessible without bureaucratic friction. Farmers can register crops in seconds without mandatory acreage or land survey forms, capture leaf photos for multimodal AI pathology analysis, ask crop questions by voice in **English** or **Hindi** (with Marathi label support on pathology & catalog layers), and track growth stages computed in Indian Standard Time (IST).

### Core Design Principles

- **Zero-Friction Crop Onboarding:** Add crops directly from a seeded catalog of Indian crops (Tomato, Wheat, Cotton, Paddy/Rice, Chilli, Onion, Potato, Soybean) or as custom entries; planted date and acreage are optional.
- **Unified Multimodal Assistant Pipeline:** Voice-only, voice + image, photo + text, frame + text, and plain-text queries converge on a single backend orchestrator (`POST /v1/assistant/message`) with a `0.70` confidence follow-up gate.
- **Resilient Field Execution:** Private Supabase Storage uploads (`crop-images`) paired with local disk caching, PyJWT JWKS verification with API fallback, and explicit `Live AI` vs. `Offline Reference` tagging when external AI services are unavailable.

---

## Key Features

### Backend API (`backend/`)

- **Passwordless Authentication:** Email 6-digit OTP request/verification (`POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`), token refresh, OAuth code exchange, and Supabase JWT verification (`PyJWT` JWKS + `auth.get_user` fallback).
- **Farmer Profile & Crop Lifecycle:** Profile management (`/v1/me`) and IST-computed crop growth stages (`compute_progress`) with automatic `on_track` / `needs_care` status evaluation based on overdue high-priority tasks and unresolved diagnoses.
- **Multimodal Leaf Pathology (`POST /v1/diagnoses`):** Accepts leaf/stem images (`JPEG`, `PNG`, `WEBP`) and farmer field notes; runs Gemini multimodal vision (`gemini-3.5-flash`) with an ICAR-aligned offline specimen fallback; persists private images and structured organic/chemical/preventive treatment plans.
- **Unified AI Assistant (`POST /v1/assistant/message`):** Deterministic 5-stage pipeline:
  1. `faster-whisper` / `SpeechRecognition` transcription (when `audio_media_id` is supplied) merged with typed text.
  2. Multi-tier Indian crop-alias detection (`CROP_ALIASES` + Supabase `farm_crops`, active diagnoses, and pending tasks memory) *before* LLM invocation.
  3. Structured Gemini advisory (`get_structured_plant_advisory`) with multimodal image frame support.
  4. Confidence gate at `0.70` returning a targeted clarification/retake question when certainty is low.
  5. Conditional `edge-tts` / `gTTS` speech synthesis (`input_mode: "voice"` only, skipped in `"text"` mode).
- **Observability:** End-to-end Langfuse trace spans covering root turns, STT latency, crop memory lookup, Gemini token usage, TTS synthesis, and `gemini_call_failed` vs. `genuine_offline` error tagging.

### Web Application (`website/`)

Built with Next.js App Router, React, and Tailwind CSS v4, featuring a server-side BFF layer (`/api/auth/[action]` and `/api/proxy/[...path]`) with encrypted `HttpOnly` session cookies and CSRF checks:

- **Public Routes:**
  - `/` — Editorial botanical landing page showcasing optical specimen framing and platform capabilities.
  - `/explore` — Searchable botanical discovery stage synced with the live `/v1/crops/catalog` endpoint.
  - `/login` & `/onboarding` — Passwordless Email OTP sign-in and farmer onboarding flow.
- **Authenticated Workspace (`/app`):**
  - `/app` — Farmer dashboard summarizing tracked plants, recent diagnoses, and time-based greetings.
  - `/app/identify` & `/app/diagnose` — Optical specimen upload, crop association, diagnosis history, and resolution toggling.
  - `/app/assistant` — Multimodal chat and audio-recording assistant connected to `/v1/media/upload` and `/v1/assistant/message`.
  - `/app/voice` — Live HTML5 Canvas acoustic waveform recorder wired to `/v1/voice/transcribe`, `/v1/voice/query`, and `/v1/voice/tts`.
  - `/app/my-plants`, `/app/my-plants/[id]`, & `/app/crops` — Crop portfolio, growth stage detail views, task inspection, and farm plot creation.
  - `/app/profile` & `/app/settings` — Profile editing, language preference (`en`/`hi`/`mr`), token refresh, and sign-out.

### Mobile App (`mobile-app/`)

Native cross-platform Android and iOS application built with Expo SDK 57, React Native 0.86, and TypeScript:

- **Home Dashboard (`HomeScreen.tsx`):** Time-of-day localized greeting, GPS/manual location selector, 7-day Open-Meteo weather & foliar spray suitability advisory (`WeatherAdvisoryModal.tsx`), live Krishi Jagran RSS agronomy news (`AgriNewsModal.tsx`, `newsService.ts`), priority crop task summary, and direct launcher for the assistant.
- **AI Pathology Scanner (`DiagnosticScannerModal.tsx`):** Camera and gallery image capture via `expo-image-picker`, field symptom notes, crop linking, structured remedies, and backend error states.
- **Multilingual Voice Assistant (`VoiceAssistantModal.tsx`):** Low-bandwidth audio recording via `expo-audio`, editable speech transcripts, image attachment, low-confidence follow-up handling, spoken TTS replay, and visible `Live AI` / `Offline Reference` badges.
- **Crop Portfolio (`Crop.tsx` & `CropDetailModal.tsx`):** Growth stage timelines, pending care task filtering, offline reference pathology library, and add/edit/delete crop workflows (`AddCropModal.tsx`).
- **Profile & Theme Engine (`ProfileScreen.tsx` & `ThemeContext.tsx`):** Persistent English / Hindi localization (`translations.ts`), Light / Dark / System theme switching persisted via `AsyncStorage`, and `expo-secure-store` JWT session management with silent token refresh (`apiClient.ts`).
- **Demo Experts Directory (`Expert.tsx`):** Preview marketplace UI showcasing sample agronomist profiles and consultation booking flows clearly labeled as demo data.

---

## System Architecture

```text
  ┌──────────────────────────────┐        ┌──────────────────────────────┐
  │    Mobile App (Expo / RN)    │        │     Web App (Next.js BFF)    │
  │  Android & iOS (TypeScript)  │        │  SSR + /api/auth + /api/proxy│
  └──────────────┬───────────────┘        └──────────────┬───────────────┘
                 │  REST / Multipart / JWT               │  Encrypted Cookie -> Bearer JWT
                 └───────────────────┬───────────────────┘
                                     ▼
                 ┌───────────────────────────────────────┐
                 │     FastAPI Backend (Docker / Render) │
                 │  Auth · Crops · Diagnoses · Media     │
                 │  Unified Assistant (/v1/assistant)    │
                 └──────┬────────────────┬───────────────┘
                        │                │
         ┌──────────────┘                └───────────────┬─────────────────┐
         ▼                                               ▼                 ▼
┌─────────────────────┐                         ┌─────────────────┐ ┌──────────────┐
│      Supabase       │                         │    AI Layer     │ │ Observability│
│ • Auth (Email OTP)  │                         │ • Gemini 3.5    │ │ • Langfuse   │
│ • PostgreSQL + RLS  │                         │   Flash Vision  │ │   Traces,    │
│ • Private Storage   │                         │ • Faster-Whisper│ │   Spans &    │
│   (crop-images)     │                         │ • Edge-TTS/gTTS │ │   Token Logs │
└─────────────────────┘                         └─────────────────┘ └──────────────┘
```

---

## Tech Stack

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Backend API** | Python `3.11`, FastAPI (`>=0.110.0`), Uvicorn (`>=0.29.0`), Pydantic (`>=2.7.0`), `pydantic-settings` | Async REST endpoints, schema validation, OpenAPI docs, CORS |
| **Database & Auth** | Supabase (`supabase>=2.10.0`), PostgreSQL + RLS, `PyJWT[crypto]`, `sqlalchemy`, `asyncpg` | Passwordless Email OTP auth, JWKS verification, farmer/crop/diagnosis persistence, private storage |
| **AI, Vision & Voice** | `google-genai` (`gemini-3.5-flash`), `faster-whisper>=1.2.1`, `SpeechRecognition`, `edge-tts`, `gTTS`, `sarvamai` | Multimodal leaf pathology diagnosis, bilingual STT, crop advisory, neural/fallback TTS |
| **Observability** | Langfuse (`>=4.18.0`), Python `logging` | Nested span tracing, token usage tracking, and failure vs. offline tagging |
| **Web Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS v4 (`@tailwindcss/postcss`), `lucide-react` | Marketing site, botanical catalog explorer, authenticated SSR/client workspace & BFF proxy |
| **Mobile App** | Expo (`~57.0.30`), React Native (`0.86.3`), React (`19.2.3`), TypeScript (`~6.0.3`), `lucide-react-native` | Cross-platform mobile UI, camera/audio capture, weather & RSS news integration |
| **Mobile Storage & Device** | `expo-secure-store`, `@react-native-async-storage/async-storage`, `expo-audio`, `expo-image-picker`, `expo-location` | Encrypted JWT storage, offline theme/cache state, audio/photo capture, GPS weather |
| **Infrastructure & CI/CD** | Docker (`python:3.11-slim`), Docker Compose, GitHub Actions, Render | Containerized deployment, automated CI import/pytest checks, Render webhook deploys |

---

## Monorepo Structure

```text
Plant-Scienctist/
├── .github/
│   └── workflows/
│       └── backend.yml              # Docker build, pytest CI, and Render deploy hook
├── backend/
│   ├── app/
│   │   ├── api/v1/                  # FastAPI routers (auth, me, crops, farms, diagnoses, assistant, media, voice)
│   │   ├── core/                    # Config settings, Supabase client, JWT security, dependencies, exceptions
│   │   ├── models/                  # SQLAlchemy user & profile models
│   │   ├── schemas/                 # Pydantic request/response schemas
│   │   ├── services/                # Crop lifecycle, IST progress, diagnosis, farm, profile & storage services
│   │   └── voice_module/            # SpeechToText (stt.py), async TTS (tts.py), Gemini advisor (plant_advisor.py)
│   ├── supabase/
│   │   └── schema.sql               # PostgreSQL tables, RLS policies, seed catalog & storage bucket
│   ├── tests/                       # Pytest suite (test_assistant_api.py, test_crops_api.py, test_crop_progress.py)
│   ├── Dockerfile                   # Python 3.11-slim container definition
│   ├── docker-compose.yml           # Local backend container orchestration on port 8000
│   ├── main.py                      # FastAPI entry point & router registration
│   ├── pyproject.toml               # Project metadata & dependency ranges
│   └── requirements.txt             # Pip/Docker dependencies
├── mobile-app/
│   ├── src/
│   │   ├── components/              # Modals (Scanner, Voice Assistant, Add/Detail Crop, Weather, News, Login)
│   │   ├── constants/               # Theme palettes & English/Hindi translations
│   │   ├── context/                 # ThemeContext (Light, Dark, System persistence)
│   │   ├── data/                    # Offline pathology specimen library & demo expert profiles
│   │   ├── screens/                 # HomeScreen, Crop, Expert, ProfileScreen
│   │   ├── services/                # apiClient (LAN/USB/Prod fallback), authStorage, weatherService, newsService
│   │   └── types/                   # Shared TypeScript interfaces
│   ├── App.tsx                      # Root navigation, error boundary, auth gate & modal orchestration
│   ├── app.json                     # Expo & Android permissions/package configuration
│   └── package.json                 # Expo 57 / React Native 0.86 dependencies
├── website/
│   ├── public/images/               # Botanical hero, scanner & specimen imagery
│   ├── src/
│   │   ├── app/                     # Next.js App Router pages (/, /explore, /login, /onboarding, /app/*, /api/*)
│   │   └── components/              # SiteHeader, HeroLeafStage, AuthFlowClient, ExploreClient, AppShell
│   ├── next.config.ts               # Next.js configuration
│   ├── postcss.config.mjs           # Tailwind CSS PostCSS pipeline
│   └── tsconfig.json                # TypeScript path aliases (@/* -> ./src/*)
├── docs/
│   └── Plant_Scientist_MVP_Cost_and_Technology_Plan.md
├── scripts/                         # Windows batch helpers (start-backend, start-app, fix-adb, build-apk)
└── README.md
```

---

## Core API Endpoints

Interactive OpenAPI / Swagger documentation is hosted at: **[https://plant-scienctist.onrender.com/docs](https://plant-scienctist.onrender.com/docs)**

| Domain | Method & Path | Description |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /v1/health` | Service health and version check |
| **Auth** | `POST /v1/auth/otp/request` | Send 6-digit passwordless Email OTP via Supabase |
| **Auth** | `POST /v1/auth/otp/verify` | Verify Email OTP and issue JWT session + onboarding status |
| **Auth** | `POST /v1/auth/refresh` | Exchange refresh token for a new session |
| **Auth** | `GET /v1/auth/me` | Validate Bearer JWT and return user identity |
| **Auth** | `POST /v1/auth/logout` | Sign out and revoke active Supabase session |
| **Auth** | `POST /v1/auth/oauth/callback` | Exchange OAuth authorization code for Supabase tokens |
| **Profile** | `GET /v1/me` | Fetch authenticated farmer profile |
| **Profile** | `PATCH /v1/me` | Update name, language (`en`/`hi`/`mr`), location, or acreage |
| **Profile** | `POST /v1/me/onboarding/complete` | Mark onboarding completed |
| **Crops** | `GET /v1/crops/catalog` | Public catalog of Indian crops with stages and aliases |
| **Crops** | `GET /v1/crops` | List farmer crops with IST growth stage progress & care status |
| **Crops** | `POST /v1/crops` | Register a crop manually, via diagnosis, or voice |
| **Crops** | `GET /v1/crops/{crop_id}` | Retrieve crop details, care tasks, diagnoses, and signed URLs |
| **Crops** | `PATCH /v1/crops/{crop_id}` | Update crop variety, acreage, planted date, stage, or notes |
| **Crops** | `DELETE /v1/crops/{crop_id}` | Remove a farmer crop |
| **Farms** | `GET /v1/farms`, `POST /v1/farms` | List or register farm plots (optional acreage & soil metadata) |
| **Farms** | `POST / PATCH / DELETE /v1/farms/{farm_id}/crops...` | Manage crops attached to a specific farm plot |
| **Diagnoses** | `POST /v1/diagnoses` | Multimodal image + notes pathology analysis and persistence |
| **Diagnoses** | `GET /v1/diagnoses` | Retrieve farmer pathology diagnosis history |
| **Diagnoses** | `PATCH /v1/diagnoses/{diagnosis_id}` | Mark a diagnosis record as resolved or active |
| **Assistant** | `POST /v1/assistant/message` | Unified voice/text/image-frame assistant pipeline with `0.70` gate |
| **Media** | `POST /v1/media/upload` | Unified upload for audio & image frames returning `media_id` |
| **Media** | `GET /v1/media/{media_path}` | Stream stored media asset by path |
| **Voice** | `POST /v1/voice/transcribe`, `/tts`, `/query` | Standalone STT, MP3 TTS streaming, and legacy voice query routes |

---

## Getting Started

### Prerequisites

- **Python** `3.11+` (with `uv` or `pip`)
- **Node.js** `20+` and `npm`
- **Docker Desktop** (for containerized backend runs)
- **Supabase Project** (apply [`backend/supabase/schema.sql`](backend/supabase/schema.sql) in the Supabase SQL Editor)
- **Gemini API Key** (Google AI Studio) and optional **Langfuse** project keys

---

### 1. Backend (`backend/`)

#### Option A — Local Virtual Environment

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Or using `uv`:

```bash
cd backend
uv run uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

#### Option B — Docker Compose

```bash
cd backend
docker compose up --build
```

Run the backend test suite:

```bash
cd backend
uv run --with pytest pytest tests
```

---

### 2. Website (`website/`)

The Next.js App Router pages, API proxy routes, and components reside in `website/src/`. Note that `website/package.json` and shared `website/src/lib/*` helper modules must be present in `website/` before running locally:

```bash
cd website
npm install
npm run dev
```

The app serves on `http://localhost:3000` and proxies `/api/proxy/*` and `/api/auth/*` calls to the FastAPI backend.

---

### 3. Mobile App (`mobile-app/`)

```bash
cd mobile-app
npm install
npx expo start
```

#### Connecting Physical Android Devices

- **USB (`adb reverse`):** Connect your phone with USB Debugging enabled and forward local ports (or run `scripts/fix-adb.bat` / `scripts/start-app.bat` on Windows):
  ```bash
  adb reverse tcp:8000 tcp:8000
  adb reverse tcp:8081 tcp:8081
  ```
- **Wi-Fi LAN:** Physical devices cannot resolve `localhost` over Wi-Fi. Set `EXPO_PUBLIC_API_URL` in `mobile-app/.env` to your workstation's LAN IP (e.g., `http://192.168.1.36:8000`) and ensure the backend binds to `0.0.0.0:8000`.
- **Android Emulator:** Automatically resolves `http://10.0.2.2:8000` via [`mobile-app/src/services/apiClient.ts`](mobile-app/src/services/apiClient.ts).

---

## Environment Variables

Create the respective `.env` files locally (never commit real secrets).

| File | Variable | Description | Example / Default |
| :--- | :--- | :--- | :--- |
| `backend/.env` | `APP_ENV` | Runtime environment (`development` / `production`) | `development` |
| `backend/.env` | `SUPABASE_URL` | Supabase project REST URL | `https://<project-ref>.supabase.co` |
| `backend/.env` | `SUPABASE_PUBLISHABLE_KEY` | Supabase anon / publishable API key | `<your-supabase-publishable-key>` |
| `backend/.env` | `SUPABASE_SECRET_KEY` | Supabase service role key (server-only) | `<your-supabase-secret-key>` |
| `backend/.env` | `SUPABASE_JWKS_URL` | Supabase Auth JWKS endpoint for JWT verification | `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json` |
| `backend/.env` | `GEMINI_API_KEY` | Google Gemini API key for vision & plant advisory | `<your-gemini-api-key>` |
| `backend/.env` | `LANGFUSE_PUBLIC_KEY` | Langfuse public key for LLM trace export (optional) | `<your-langfuse-public-key>` |
| `backend/.env` | `LANGFUSE_SECRET_KEY` | Langfuse secret key (optional) | `<your-langfuse-secret-key>` |
| `backend/.env` | `LANGFUSE_HOST` | Langfuse ingestion endpoint | `https://us.cloud.langfuse.com` |
| `backend/.env` | `LANGFUSE_BASE_URL` | Langfuse SDK base URL alias | `https://us.cloud.langfuse.com` |
| `mobile-app/.env` | `EXPO_PUBLIC_API_URL` | Backend API base URL for LAN dev or production HTTPS | `http://<your-lan-ip>:8000` |
| `website/.env.local` | `PLANT_SCIENTIST_API_URL` | Upstream FastAPI URL consumed by Next.js server routes | `https://plant-scienctist.onrender.com` |

---

## CI/CD & Production Deployment

Automated backend verification and deployment are configured in [`.github/workflows/backend.yml`](.github/workflows/backend.yml):

1. **Trigger:** Runs on `push` and `pull_request` to `main` whenever files under `backend/**` or `.github/workflows/backend.yml` change.
2. **Build & Import Check (`build-and-test`):** Builds `./backend/Dockerfile` (`python:3.11-slim`) and verifies imports for `fastapi`, `langfuse`, `google.genai`, and `uvicorn` inside the container.
3. **Test Execution:** Installs `pytest` inside the built image and runs the test suite with `ENV=test`.
4. **Render Deployment (`deploy-render`):** On successful `push` to `main`, triggers `secrets.RENDER_BACKEND_DEPLOY_HOOK` to deploy the live backend API at `https://plant-scienctist.onrender.com`.

---

## Roadmap

- Restore `website/package.json` and shared `website/src/lib/*` modules into `website/` for standalone Next.js builds and deployments.
- Add `PATCH /v1/crops/{crop_id}/tasks/{task_id}` so crop care task checkboxes persist to Supabase `farm_crop_tasks` across mobile and web refreshes.
- Wire background Redis + ARQ workers (package present in `backend/requirements.txt`) for asynchronous heavy image/audio processing and scheduled pest alerts.
- Replace the mobile demo experts directory (`Expert.tsx`) with verified live agronomist profiles and backend booking persistence.

---

<!-- ## License & Contributing

This project is licensed under the **MIT License**. Contributions, bug reports, and pull requests are welcome — please open an issue or branch from `main` with focused, well-tested changes. -->
