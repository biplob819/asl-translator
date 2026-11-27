# ASL Translator — User Guide

> Last updated: 2026-03-15

---

## Table of Contents

- [End-User Guide](#end-user-guide)
  - [Getting Started](#getting-started)
  - [Fingerspelling Mode](#fingerspelling-mode)
  - [Word Recognition Mode](#word-recognition-mode)
  - [Conversation Mode](#conversation-mode)
  - [Text-to-Speech](#text-to-speech)
  - [Multi-Language Support](#multi-language-support)
  - [Recognition History](#recognition-history)
  - [Settings](#settings)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
  - [Troubleshooting](#troubleshooting)
- [Developer Guide](#developer-guide)
  - [Architecture Overview](#architecture-overview)
  - [Local Development Setup](#local-development-setup)
  - [Running with Docker](#running-with-docker)
  - [Project Structure](#project-structure)
  - [Backend API Reference](#backend-api-reference)
  - [WebSocket Protocol](#websocket-protocol)
  - [ML Models](#ml-models)
  - [Testing](#testing)
  - [Eval System](#eval-system)
  - [Adding a New Sign Language](#adding-a-new-sign-language)
  - [Environment Variables](#environment-variables)
  - [Database Migrations](#database-migrations)

---

# End-User Guide

## Getting Started

### Requirements

- A modern web browser (Chrome, Firefox, or Edge recommended)
- A webcam (built-in or external)
- Adequate lighting (the app will warn you if it's too dark)

### First Launch

1. Open the app in your browser
2. A welcome overlay walks you through 3 steps:
   - **Allow Camera** — grant webcam access when prompted
   - **Position Your Hand** — a translucent hand silhouette shows optimal placement
   - **Try It** — sign any letter to see recognition in action
3. You're ready to go! The tutorial can be replayed from Settings at any time.

### Camera Tips

- Position your hand at chest height, centred in the frame
- Keep your hand 30–60 cm from the camera
- Use a plain, non-cluttered background for best results
- Ensure good, even lighting (avoid backlighting)

---

## Fingerspelling Mode

Signs individual ASL alphabet letters (A–Z) one at a time.

### How It Works

1. Go to the **Practice** page
2. Select **Fingerspelling** mode from the toggle
3. Sign a letter with your dominant hand
4. The predicted letter appears on screen with a confidence score
5. **Hold** the letter steady — a progress ring fills up
6. When the ring completes, the letter is committed to the text buffer
7. Continue signing to spell out words

### Special Gestures

| Gesture | Action |
|---------|--------|
| Open palm (flat hand) | Insert a space |
| Delete gesture | Remove last character |

### Text Buffer

- Shows your accumulated text (e.g., "HELLO WORLD")
- A blinking cursor marks the insertion point
- Use the **Clear All** button to reset

---

## Word Recognition Mode

Recognises 250 common ASL signs involving motion (dynamic gestures).

### How It Works

1. Select **Word** mode from the toggle
2. A recording indicator (pulsing dot) appears
3. Sign a word — the system collects 30 frames of motion
4. A progress bar shows collection progress
5. The predicted word appears with confidence: "thank you (94%)"
6. The system resets, ready for your next sign

### Supported Signs

The word model recognises 250 common ASL signs from the PopSign dataset. These include everyday words like "hello", "thank you", "help", "please", "sorry", and many more.

---

## Conversation Mode

Continuous recognition that automatically alternates between fingerspelling and word recognition.

### How It Works

1. Select **Conversation** mode from the toggle
2. Just start signing naturally — no start/stop buttons needed
3. The system auto-detects:
   - **Static poses** → fingerspelling (letters)
   - **Motion gestures** → word recognition
4. A growing transcript appears below, chat-style
5. Auto-punctuation adds spaces (1s pause) and periods (2s pause)

### Transcript

- Each item shows as a coloured badge (letter = accent, word = green, punctuation = grey)
- The transcript auto-scrolls to the latest item
- Use **Clear** to reset the transcript

### Sub-Mode Indicator

A small badge shows the current detection state:
- **idle** — no hand detected
- **fingerspelling** — static pose detected, sending letters
- **word-collecting** — motion detected, collecting frames

---

## Text-to-Speech

The app speaks your recognised text aloud using the browser's built-in speech engine.

### Controls

- **Speak Button** — reads the current text buffer or transcript aloud
- **Auto-Speak** — automatically speaks when a word is completed (toggle in Settings)
- **Voice Selector** — choose from available system voices
- **Speech Rate** — adjust speed from 0.5x to 2.0x

### Multi-Lingual Speech (F28)

You can have recognised text translated and spoken in another language:

1. Go to **Settings** > **Speech Language**
2. Choose from: English, Spanish, Hindi, French, German
3. Recognised text is automatically translated before being spoken
4. A language badge appears near speech controls showing the active language

Translation uses the free MyMemory API (no API key). This is the one feature that leaves your machine: the recognised text, never video or landmarks, is sent to MyMemory for translation. Leave Speech Language on English to keep everything local.

---

## Multi-Language Support

### Sign Languages

The app currently supports **American Sign Language (ASL)** with full model coverage.

Two additional sign languages are registered for future support:
- **British Sign Language (BSL)** — coming soon
- **Indian Sign Language (ISL)** — coming soon

To view or switch languages, go to **Settings** > **Sign Language**.

---

## Recognition History

### Saving Phrases

On the Practice page, click **Save Phrase** to save the current text to your history.

### Viewing History

Go to the **History** page to see all saved phrases. Each entry shows:
- The recognised text
- Recognition mode (fingerspelling or word)
- Average confidence score
- Date saved

### Actions

- **Speak** — hear any saved phrase read aloud
- **Delete** — remove individual entries
- **Clear All** — delete all history (requires confirmation)

---

## Settings

Accessible via the **Settings** page. All preferences persist across sessions.

### Recognition Settings

| Setting | Range | Default | Description |
|---------|-------|---------|-------------|
| Confidence Threshold | 0.50–1.00 | 0.85 | Minimum confidence to show a prediction |
| Hold Frames | 5–30 | 15 | How long to hold a letter before committing |
| Send FPS | 5–30 | 10 | Landmark send rate to server |
| Word Frame Buffer | 15–60 | 30 | Frames to collect in word mode |

### Speech Settings

| Setting | Options | Default |
|---------|---------|---------|
| TTS Enabled | On/Off | On |
| TTS Voice | System voices | First English voice |
| TTS Rate | 0.5x–2.0x | 1.0x |
| Speech Language | EN, ES, HI, FR, DE | English |

### Display Settings

| Setting | Options | Default |
|---------|---------|---------|
| Show Landmarks | On/Off | On |
| Show Confidence | On/Off | On |
| Sign Language | ASL, BSL, ISL | ASL |

### Other

- **Reset to Defaults** — restore all settings to factory values
- **Replay Tutorial** — re-run the onboarding walkthrough

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Tab / Shift+Tab | Navigate between elements |
| Enter / Space | Activate focused button |
| Arrow keys | Switch recognition mode (in mode toggle) |
| Ctrl+Enter | Speak current text |
| Ctrl+Backspace | Clear text buffer |
| Escape | Close overlays and modals |

---

## Troubleshooting

### Camera Not Working

- Check browser permissions (click the lock icon in the address bar)
- Ensure no other app is using the camera
- Try a different browser (Chrome recommended)
- Restart the browser if permissions were recently changed

### Low Accuracy

- Improve lighting (the app warns if it's too dark)
- Position hand in centre frame, 30–60 cm from camera
- Use a plain background
- Sign clearly and hold letters steady
- Lower the confidence threshold in Settings if predictions are rarely shown

### WebSocket Disconnected

- The app auto-reconnects with exponential backoff (2s → 4s → 8s → 16s)
- Check that the backend server is running
- A red status indicator appears when disconnected

### No Sound

- Check browser volume and system audio
- Ensure TTS is enabled in Settings
- Try selecting a different voice in Settings
- Some browsers require a user interaction before audio plays — click the Speak button manually first

---

# Developer Guide

## Architecture Overview

```
Browser (Client)                    Server (FastAPI)
┌─────────────────────┐            ┌──────────────────────┐
│ Next.js 14 + TS     │            │ FastAPI (Python 3.11) │
│                     │            │                      │
│ MediaPipe WASM      │──WS JSON──│ /ws/predict          │
│ (HandLandmarker +   │  landmarks │ /ws/predict-word     │
│  PoseLandmarker)    │           │ /ws/conversation     │
│                     │            │                      │
│ Web Speech API      │──HTTP──── │ /api/v1/settings     │
│ (TTS output)        │  REST     │ /api/v1/history      │
│                     │           │ /api/v1/languages    │
│                     │           │ /api/v1/translate    │
│                     │           │ /api/v1/health       │
└─────────────────────┘           │ /api/v1/eval/*       │
                                   │                      │
                                   │ SQLite (async)       │
                                   │ RF + LSTM classifiers│
                                   └──────────────────────┘
```

**Key design decisions:**
- Landmarks extracted client-side (no video leaves the browser)
- Lightweight JSON payloads (~1-2KB/frame) over WebSocket
- Models loaded once at startup, shared across connections
- < 200ms end-to-end latency target

---

## Local Development Setup

### Prerequisites

- Python 3.11+ with pip
- Node.js 18+ with npm
- Git

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Run database migrations
alembic upgrade head

# Start the server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Verify: `curl http://localhost:8000/api/v1/health`

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local  # if exists

npm run dev
```

Open: `http://localhost:3000`

### Training Models (Required on a Fresh Clone)

Trained models are not in the repo: `*.joblib` and `*.onnx` are gitignored, so `backend/models/` does not exist after cloning. Train both models before starting the server:

```bash
cd backend
pip install -r requirements-train.txt

# Fingerspelling: download the ASL Alphabet dataset from Kaggle
# (needs Kaggle credentials at ~/.kaggle/kaggle.json), extract landmarks, train
python training/download_dataset.py
python training/extract_landmarks.py
python training/train_fingerspelling.py

# Word LSTM: put the PopSign gislr-mean-agg.zip and
# sign_to_prediction_index_map.json in training/datasets/popsign/, then train
python training/train_word_lstm.py
```

The scripts write `models/fingerspelling_rf.joblib`, `models/word_lstm.onnx` and the label maps in `ml/label_maps/`.

---

## Running with Docker

```bash
# Build and start both services
docker compose up --build

# Backend: http://localhost:8000
# Frontend: http://localhost:3000
```

The Docker setup uses:
- `backend/Dockerfile` — Python 3.11-slim with runtime deps only (~500MB vs ~2.5GB with training deps)
- `frontend/Dockerfile` — Node 22-alpine, multi-stage standalone build
- `docker-compose.yml` — orchestrates both with SQLite volume and healthchecks

---

## Project Structure

```
├── CLAUDE.md              # Agent rules and conventions
├── spec.md                # Full technical specification
├── features.md            # All features with acceptance criteria
├── to-do.md               # Live milestone checklist
├── metrics.md             # Project metrics dashboard
├── lessons.md             # Patterns and lessons learned
├── USER_GUIDE.md          # This file
│
├── frontend/
│   └── src/
│       ├── app/           # Next.js pages (practice, settings, history)
│       ├── components/    # UI components (camera, recognition, speech, etc.)
│       ├── hooks/         # React hooks (useMediaPipe, useWebSocket, etc.)
│       ├── lib/           # Utilities (api.ts, landmarks.ts)
│       └── types/         # TypeScript interfaces
│
├── backend/
│   ├── main.py            # FastAPI app with lifespan
│   ├── api/v1/            # REST + WebSocket endpoints
│   ├── ml/                # Classifiers and normalisation
│   ├── services/          # Business logic (settings, history, translation)
│   ├── core/              # Config, database, constants
│   ├── models/            # Trained ML model files
│   ├── models_db/         # SQLAlchemy ORM models
│   ├── training/          # Training scripts
│   ├── evals/             # Eval suite
│   └── tests/             # pytest test suite
│
└── docker-compose.yml     # Docker orchestration
```

---

## Backend API Reference

### REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check (status, models loaded, version) |
| GET | `/api/v1/settings` | Get all settings |
| PUT | `/api/v1/settings` | Update settings |
| GET | `/api/v1/history` | List saved phrases |
| POST | `/api/v1/history` | Save a phrase |
| DELETE | `/api/v1/history/{id}` | Delete a phrase |
| DELETE | `/api/v1/history` | Clear all history |
| GET | `/api/v1/languages` | List supported sign languages |
| POST | `/api/v1/languages/switch` | Switch active sign language |
| POST | `/api/v1/translate` | Translate text to target language |
| GET | `/api/v1/eval/metrics` | Eval accuracy metrics |
| GET | `/api/v1/eval/confusion-matrix/{model}` | Confusion matrix |
| GET | `/api/v1/eval/latency` | Latency percentiles |

### WebSocket Endpoints

| Endpoint | Purpose | Input | Output |
|----------|---------|-------|--------|
| `/ws/predict` | Fingerspelling | `{type, landmarks[63], handedness}` | `{type, sign, confidence, mode}` |
| `/ws/predict-word` | Word recognition | `{type, frames[10×225]}` | `{type, sign, confidence, mode}` |
| `/ws/conversation` | Conversation mode | `{type, landmarks[63]}` or `{type, frames[10×225]}` | `{type, action, text, confidence}` |

---

## WebSocket Protocol

### Fingerspelling (`/ws/predict`)

**Send:**
```json
{
  "type": "landmarks",
  "landmarks": [0.123, 0.456, ...],
  "handedness": "right"
}
```

**Receive:**
```json
{
  "type": "prediction",
  "sign": "H",
  "confidence": 0.97,
  "mode": "fingerspelling",
  "inference_ms": 4.2
}
```

### Word Mode (`/ws/predict-word`)

**Send:**
```json
{
  "type": "sequence",
  "frames": [[225 floats], ..., [225 floats]]
}
```

**Receive:**
```json
{
  "type": "prediction",
  "sign": "thank you",
  "confidence": 0.94,
  "mode": "word",
  "inference_ms": 0.42
}
```

### Conversation Mode (`/ws/conversation`)

Accepts both `landmarks` and `sequence` message types on a single connection. Returns transcript items:

```json
{
  "type": "transcript",
  "action": "letter",
  "text": "H",
  "confidence": 0.97,
  "mode": "conversation"
}
```

Actions: `letter`, `word`, `punctuation` (space or period from pause detection).

### Error Handling

All WebSocket endpoints return errors as:
```json
{
  "type": "error",
  "message": "Expected 63 features, got 42"
}
```

The connection stays open after errors — send a valid message to continue.

---

## ML Models

### Fingerspelling (Random Forest)

| Property | Value |
|----------|-------|
| Architecture | scikit-learn Random Forest (100 estimators) |
| Input | 63 floats (21 landmarks x 3 coords, normalised) |
| Output | 29 classes (A-Z + space + delete + nothing) |
| Accuracy | 98.0% test, 99.6% golden |
| Inference | ~25ms average |
| File | `backend/models/fingerspelling_rf.joblib` |
| Label map | `backend/ml/label_maps/fingerspelling_labels.json` |

### Word Recognition (BiLSTM + Attention)

| Property | Value |
|----------|-------|
| Architecture | Bidirectional LSTM (2 layers, 128 hidden) + additive attention |
| Input | 10 frames x 225 floats (hand + pose landmarks) |
| Output | 250 common ASL signs |
| Accuracy | 83.8% test |
| Inference | 0.42ms mean |
| File | `backend/models/word_lstm.onnx` (114.8 KB) |
| Label map | `backend/ml/label_maps/word_label_map.json` |
| Normalisation | `backend/models/word_norm_stats.npz` (z-score) |

### Normalisation

Both models use normalisation that **must match** between training and inference:

- **Fingerspelling:** Centre on wrist (landmark 0), scale by bounding box diagonal
- **Word:** Z-score normalisation (per-feature mean/std computed on training set)

---

## Testing

### Running Tests

```bash
# Backend (all 84 tests)
cd backend
.venv/Scripts/activate  # or source .venv/bin/activate
pytest -v

# Frontend (16 tests)
cd frontend
npx vitest run

# Backend with accuracy gate
pytest --accuracy-threshold 0.95
```

### Test Categories

| Category | Count | Description |
|----------|-------|-------------|
| Health & settings | 7 | API endpoints, settings CRUD |
| WebSocket fingerspelling | 7 | WF1-WF6 + rapid fire |
| WebSocket word | 6 | WW1-WW3 + edge cases |
| WebSocket conversation | 9 | WC1-WC9 connection, modes, errors |
| Normalisation | 8 | Wrist origin, bounded, identity |
| History | 11 | CRUD, pagination, edge cases |
| Languages | 10 | API + registry unit tests |
| Translation | 7 | API + service unit tests |
| Behavioral (E2E) | 7 | Full user flows end-to-end |
| Eval suite | 10 | Accuracy, confusion, latency |
| Frontend (Vitest) | 16 | Landmarks, API parsing |

---

## Eval System

### Running Evals

```bash
cd backend

# Full eval suite (console output)
python -m evals.eval_suite

# With accuracy threshold (CI gate)
python -m evals.eval_suite --accuracy-threshold 0.95

# Via pytest
pytest --accuracy-threshold 0.95
```

### Eval API

| Endpoint | Returns |
|----------|---------|
| `GET /api/v1/eval/metrics` | Overall + per-class accuracy for all models |
| `GET /api/v1/eval/confusion-matrix/fingerspelling` | NxN confusion matrix |
| `GET /api/v1/eval/latency` | P50, P95, P99 inference times |

---

## Adding a New Sign Language

1. **Register the language** in `backend/main.py` lifespan:
   ```python
   registry.register(SignLanguageConfig(
       code="bsl",
       name="British Sign Language",
       alphabet="A-Z (two-handed)",
       available=True,  # Set True when model is ready
       fingerspelling_model_path="models/bsl_fingerspelling.joblib",
       fingerspelling_label_map_path="ml/label_maps/bsl_labels.json",
   ))
   ```

2. **Train the model** using the training scripts as a template — ensure the same normalisation pipeline.

3. **Place model files** in `backend/models/` and label maps in `backend/ml/label_maps/`.

4. **Set `available=True`** — the language will appear in the Settings UI and can be hot-swapped at runtime.

The `SignLanguageRegistry` handles model caching and hot-swap. No server restart needed.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./asl.db` | Database connection string |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | CORS allowed origins (comma-separated) |
| `FINGERSPELLING_MODEL_PATH` | `models/fingerspelling_rf.joblib` | Path to fingerspelling model |
| `WORD_MODEL_PATH` | `models/word_lstm.onnx` | Path to word LSTM model |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8000` | WebSocket server URL |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | REST API server URL |

---

## Database Migrations

Uses Alembic for schema migrations. The database is SQLite by default but can switch to PostgreSQL by changing `DATABASE_URL`.

```bash
cd backend

# Create a new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1
```

### Switching to PostgreSQL

1. Install asyncpg: `pip install asyncpg`
2. Set `DATABASE_URL=postgresql+asyncpg://user:pass@host/dbname`
3. Run `alembic upgrade head`

See `docs/migrate-to-postgres.md` for detailed instructions.

---

*End of User Guide. For technical specification, see [spec.md](spec.md). For feature details, see [features.md](features.md).*
