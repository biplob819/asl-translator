# ASL Translator — Specification

> Version: 2.0.0
> Last updated: 2026-03-15
> Status: Complete (M0–M6 + Stretch A/B/C)

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [User Personas](#2-user-personas)
3. [User Flows & Journeys](#3-user-flows--journeys)
4. [System Architecture](#4-system-architecture)
5. [Data Models](#5-data-models)
6. [API Specification](#6-api-specification)
7. [Real-Time Communication Design](#7-real-time-communication-design)
8. [ML Pipeline & Model Architecture](#8-ml-pipeline--model-architecture)
9. [MediaPipe Integration](#9-mediapipe-integration)
10. [Speech Output (Web Speech API)](#10-speech-output-web-speech-api)
11. [Settings & Preferences](#11-settings--preferences)
12. [Design System](#12-design-system)
13. [Directory Structure](#13-directory-structure)
14. [Test Cases](#14-test-cases)
15. [Eval Specification](#15-eval-specification)
16. [Deployment & Infrastructure](#16-deployment--infrastructure)

> **See also:** [features.md](features.md) — All features with user stories, acceptance criteria, and detailed user journeys.

---

## 1. Product Overview

### 1.1 What It Is

A real-time web application that translates American Sign Language into text and speech. Three recognition modes:

- **Fingerspelling Mode** — Recognises static ASL alphabet letters (A–Z) from hand landmarks. Accumulates letters into words and sentences.
- **Word Mode** — Recognises common ASL signs (dynamic gestures involving motion) from temporal landmark sequences.
- **Conversation Mode** — Continuous recognition that auto-detects fingerspelling vs word signs via motion velocity, with auto-punctuation from pause detection.

All modes share a unified text display with multi-lingual TTS output via the browser's Web Speech API. Supports ASL with BSL/ISL registered as coming-soon stubs. Translation to 5 languages (EN, ES, HI, FR, DE) via MyMemory API.

### 1.2 How It Works (One Sentence)

The browser captures webcam video, MediaPipe extracts hand landmarks client-side at 30+ FPS, tiny JSON payloads (~1–2KB) are sent over WebSocket to a FastAPI backend running lightweight classifiers, and predictions are displayed as text and spoken aloud — all under 200ms end-to-end.

### 1.3 Out of Scope (MVP)

- Authentication / user accounts (future goal)
- Mobile-responsive layout (desktop-first)
- Real-time co-viewing / multi-user sessions
- Sign language *production* (text-to-ASL)
- Webcam recording / playback
- Offline mode
- Payment / billing

### 1.4 Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | Next.js 14+ + TypeScript (strict) | App Router, SSR capability, Vercel deploy |
| Webcam | `react-webcam` | Mature React webcam component |
| Hand tracking | `@mediapipe/tasks-vision` HandLandmarker | 21 3D landmarks per hand, runs in-browser via WASM, 30+ FPS |
| Body tracking | MediaPipe Hand + Pose Landmarkers (M4) | 225 features (hands + pose, no face) for word-level signs |
| Backend | FastAPI (Python 3.11+) | Async WebSocket, auto OpenAPI docs, ML-friendly ecosystem |
| Fingerspelling classifier | scikit-learn Random Forest | 95–99% accuracy on 63-dim landmark vectors, <10ms inference |
| Word classifier | PyTorch LSTM → ONNX | Bidirectional LSTM on temporal landmark sequences |
| Speech output | Web Speech API (`window.speechSynthesis`) | Zero latency, zero cost, works offline, cross-browser |
| Database | SQLite (dev) → Postgres-ready | Settings, recognition history, saved phrases |
| ORM | SQLAlchemy 2.0 (async) | DB-agnostic, same code for SQLite + Postgres |
| Validation | Pydantic v2 | All API request/response schemas |
| Deploy (frontend) | Vercel | Free tier, optimised for Next.js |
| Deploy (backend) | Railway | Persistent service ($5/mo), no cold starts for WebSocket |

### 1.5 Key Constraints

| Constraint | Value | Why |
|-----------|-------|-----|
| End-to-end latency | < 200ms | Conversational feel; above 200ms feels laggy |
| Landmark send rate | 10 FPS | Sufficient for ASL (signs take 0.5–2s); saves bandwidth |
| Payload size | ~1–2KB/frame (fingerspelling), ~27KB/sequence (word) | 63 floats/hand (fingerspelling) or 30×225 floats (word) |
| Backend compute | CPU only | Landmark-based classifiers don't need GPU |
| Browser support | Chrome, Firefox, Edge, Safari | MediaPipe WASM works cross-browser |

---

## 2. User Personas

### Persona A — Learner Leo

| Attribute | Detail |
|-----------|--------|
| Role | College student learning ASL in an introductory course |
| Goal | Practice fingerspelling and basic signs with real-time feedback |
| Frustration | No way to verify signing accuracy outside class; human tutors are expensive |
| Tech savviness | 4/5 — comfortable with web apps |
| Use case | Opens the app, fingerspells words from vocabulary list, checks if recognised correctly |
| Key need | Fast feedback, clear indication of what was recognised, pronunciation of words |

### Persona B — Communicator Casey

| Attribute | Detail |
|-----------|--------|
| Role | Deaf individual wanting to communicate with hearing colleagues |
| Goal | Sign naturally and have speech output so hearing people understand |
| Frustration | Interpreters aren't always available; typing is slow |
| Tech savviness | 3/5 — uses technology daily but not a developer |
| Use case | Signs common phrases in meetings, app speaks them aloud |
| Key need | Accurate word recognition, reliable TTS, low latency, conversation flow |

### Persona C — Developer Dana

| Attribute | Detail |
|-----------|--------|
| Role | Developer exploring ASL recognition for their own accessibility project |
| Goal | Understand the architecture and potentially extend it |
| Frustration | Most ASL repos are notebooks, not deployable apps |
| Tech savviness | 5/5 — wants to inspect the pipeline |
| Use case | Runs the app locally, examines the ML pipeline, tests edge cases |
| Key need | Clean codebase, documented API, eval metrics, extensible architecture |

---

## 3. User Flows & Journeys

### 3.1 Flow Map

```
                    +-----------------+
                    |   Landing / Home |
                    +--------+--------+
                             |
              +--------------+--------+----------+
              |                       |           |
    +---------v-----------+     +----v-----+ +---v------+
    | /practice            |     |/history  | |/settings |
    | [Fingerspelling|Word]|     |Saved     | |Preferences|
    | Mode toggle (pill)   |     |Phrases   | |& Config  |
    +---------+-----------+     +----------+ +----------+
              |
              v
    Landmarks → WebSocket → Backend → Prediction → Text + TTS
```

### 3.2 Journey: Learner Practises Fingerspelling

| Step | Page | Action | System Response |
|------|------|--------|-----------------|
| 1 | `/` | Opens app | Camera permission requested |
| 2 | `/` | Grants camera | Live webcam feed with landmark overlay |
| 3 | `/practice` | Selects Fingerspelling Mode | Mode indicator shown, WebSocket connected |
| 4 | `/practice` | Signs letter "H" | Landmarks detected → sent to backend → "H" predicted → shown on screen |
| 5 | `/practice` | Holds "H" for 1 second | Progress ring fills → letter committed to text buffer |
| 6 | `/practice` | Signs "E", "L", "L", "O" | Each letter accumulates → "HELLO" shown |
| 7 | `/practice` | Signs space gesture (open palm) | Space inserted → "HELLO " |
| 8 | `/practice` | Clicks "Speak" button | Browser speaks "HELLO" aloud via TTS |
| 9 | `/practice` | Clicks "Save Phrase" | "HELLO" saved to recognition history |

### 3.3 Journey: Communicator Uses Word Mode

| Step | Page | Action | System Response |
|------|------|--------|-----------------|
| 1 | `/practice` | Toggles to Word Mode (pill switch) | PoseLandmarker activates, `/ws/predict-word` connected |
| 2 | `/practice` | Signs "thank you" (dynamic gesture) | 30 raw frames collected → averaged to 10 mean frames (recording indicator) → sent to backend → "thank you" predicted |
| 3 | `/practice` | Word appears with confidence score | "thank you (94%)" displayed |
| 4 | `/practice` | Auto-speak enabled | Browser speaks "thank you" automatically |
| 5 | `/practice` | Signs "help" → "please" | Each word appended to text buffer |
| 6 | `/practice` | Views growing transcript | "thank you help please" — text buffer display |

### 3.4 Journey: First-Time Setup

| Step | Page | Action | System Response |
|------|------|--------|-----------------|
| 1 | `/` | Opens app for first time | Onboarding overlay: "Welcome to ASL Translator" |
| 2 | — | Step 1: Camera permission | Browser prompt, app explains why camera is needed |
| 3 | — | Step 2: Hand placement guide | Shows silhouette of optimal hand position |
| 4 | — | Step 3: Try it | Signs any letter → sees recognition working |
| 5 | `/settings` | (Optional) Adjusts confidence threshold, TTS voice | Preferences saved |

---

## 4. System Architecture

### 4.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│  Next.js 14 + TypeScript + Tailwind CSS                         │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Webcam       │  │ Practice     │  │ Conversation │          │
│  │ + Landmarks  │  │ (Finger-     │  │ (Word Mode)  │          │
│  │              │  │  spelling)   │  │              │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                 │                 │                   │
│  ┌──────┴─────────────────┴─────────────────┴────────────┐     │
│  │              MediaPipe (WASM, in-browser)              │     │
│  │  HandLandmarker (21 × 3 = 63 coords/hand)             │     │
│  │  PoseLandmarker (33×3=99 coords — M4, word mode)        │     │
│  └──────────────────────┬────────────────────────────────┘     │
│                         │ JSON landmarks @ 10 FPS               │
│  ┌──────────────────────┴────────────────────────────────┐     │
│  │              WebSocket Client                          │     │
│  │  Sends: { mode, landmarks[], timestamp }               │     │
│  │  Receives: { sign, confidence, mode }                  │     │
│  └──────────────────────┬────────────────────────────────┘     │
│                         │                                       │
│  ┌──────────────────────┴────────────────────────────────┐     │
│  │  Text Display + Web Speech API (TTS)                   │     │
│  │  + Recognition History                                 │     │
│  └────────────────────────────────────────────────────────┘     │
└─────────────────────────┼───────────────────────────────────────┘
                          │
              WSS / HTTPS │
                          │
┌─────────────────────────┼───────────────────────────────────────┐
│                         │          SERVER (FastAPI)              │
│                                                                 │
│  ┌──────────────────────┴──────────────────────────────────┐    │
│  │                    API Layer                             │    │
│  │  /ws/predict          — WebSocket (fingerspelling)       │    │
│  │  /ws/predict-word     — WebSocket (word recognition)     │    │
│  │  /api/v1/settings     — GET/PUT preferences              │    │
│  │  /api/v1/history      — GET/POST/DELETE saved phrases    │    │
│  │  /api/v1/health       — Health check                     │    │
│  │  /api/v1/eval         — Eval metrics                     │    │
│  └──────────┬──────────────────┬───────────────────────────┘    │
│             │                  │                                 │
│  ┌──────────┴──────┐  ┌───────┴────────────────────────┐       │
│  │ Fingerspelling  │  │ Word Recognition               │       │
│  │ Classifier      │  │ Classifier                     │       │
│  │                 │  │                                │       │
│  │ Random Forest   │  │ Bidirectional LSTM             │       │
│  │ (scikit-learn)  │  │ (PyTorch → ONNX Runtime)        │       │
│  │                 │  │                                │       │
│  │ Input: 63 floats│  │ Input: 10 frames × 225 floats   │       │
│  │ Output: A-Z     │  │ Output: 250 common signs       │       │
│  │ Latency: <10ms  │  │ Latency: <50ms                 │       │
│  └─────────────────┘  └────────────────────────────────┘       │
│                                                                 │
│  ┌──────────────────────────────────────────────────────┐       │
│  │                   Data Layer                          │       │
│  │  SQLAlchemy (async) → SQLite (asl.db)                 │       │
│  │  Tables: settings, recognition_history                │       │
│  └──────────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 Why This Architecture Beats Alternatives

| Decision | Chosen | Rejected | Why |
|----------|--------|----------|-----|
| Landmark extraction | Browser (MediaPipe WASM) | Server-side (OpenCV) | Zero network latency for extraction; 50–100× less bandwidth than video frames |
| Classification | Server-side (FastAPI) | Browser (TF.js) | TF.js WebGL is 30.6× slower than native TF; server = fast CPU inference |
| Communication | WebSocket | REST polling | Persistent bidirectional; ~100ms vs 200–500ms for repeated HTTP |
| Speech output | Web Speech API | gTTS / ElevenLabs | Zero latency, zero cost, works offline; upgrade path for later |
| Fingerspelling model | Random Forest | CNN on images | 95–99% on 63 floats; trains in seconds; <10ms inference |
| Word model | LSTM on landmarks | Video Transformer | Runs on CPU; 84–92% on 50–250 signs; no GPU needed |

### 4.3 Latency Budget

```
Webcam frame capture          ~3ms
MediaPipe landmark extraction  ~30ms
WebSocket send (1–2KB)         ~5ms
Network round-trip             ~50–100ms
Classification inference       ~10ms (RF) / ~50ms (LSTM)
WebSocket receive              ~5ms
UI update + TTS trigger        ~5ms
─────────────────────────────────────
Total (fingerspelling):        ~108–158ms  (< 200ms target)
Total (word mode):             ~148–198ms  (< 200ms target)
```

---

## 5. Data Models

### 5.1 Table Definitions

#### `settings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT (UUID) | PK | Setting identifier |
| key | TEXT | UNIQUE, NOT NULL | Setting name |
| value | TEXT | NOT NULL | Setting value (JSON-serialisable) |
| updated_at | TEXT (ISO 8601) | NOT NULL | Last updated |

**Stored settings keys:** `confidence_threshold`, `hold_frames`, `tts_enabled`, `tts_voice`, `tts_rate`, `send_fps`, `show_landmarks`, `show_confidence`, `word_frame_buffer`

#### `recognition_history`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT (UUID) | PK | Entry identifier |
| text | TEXT | NOT NULL | Recognised text (word or sentence) |
| mode | TEXT | NOT NULL | `fingerspelling` or `word` |
| confidence_avg | REAL | NOT NULL | Average confidence across signs |
| signs_count | INTEGER | NOT NULL | Number of individual signs recognised |
| created_at | TEXT (ISO 8601) | NOT NULL | When this was saved |

---

## 6. API Specification

Base URL: `/api/v1`

### 6.1 WebSocket Endpoints

| Endpoint | Description |
|----------|-------------|
| `ws://host/ws/predict` | Fingerspelling: receives landmarks, returns letter predictions |
| `ws://host/ws/predict-word` | Word mode: receives landmark sequences, returns word predictions |
| `ws://host/ws/conversation` | Conversation mode: multiplexes fingerspelling + word on single connection |

**Client → Server (Fingerspelling):**
```json
{ "type": "landmarks", "landmarks": [0.123, 0.456, ...], "handedness": "right", "timestamp": "..." }
```

**Client → Server (Word Mode):**
```json
{ "type": "landmark_sequence", "frames": [[225 floats], ...], "frame_count": 30, "timestamp": "..." }
```

**Server → Client:**
```json
{ "type": "prediction", "sign": "H", "confidence": 0.97, "mode": "fingerspelling", "inference_ms": 4.2 }
```

### 6.2 Settings

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/settings` | Get all settings |
| PUT | `/settings` | Update settings |

### 6.3 Recognition History

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/history` | List saved phrases |
| POST | `/history` | Save a phrase |
| DELETE | `/history/{id}` | Delete a phrase |
| DELETE | `/history` | Clear all history |

### 6.4 Eval

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/eval/metrics` | Latest eval metrics |
| GET | `/eval/confusion-matrix/{model}` | Confusion matrix |
| GET | `/eval/latency` | Latency percentiles |

### 6.5 Languages

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/languages` | List supported sign languages + active |
| POST | `/languages/switch` | Hot-swap active sign language |

### 6.6 Translation

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/translate` | Translate text to target language (MyMemory API) |

### 6.7 Health

| Method | Endpoint | Response |
|--------|----------|----------|
| GET | `/health` | `{ status: "ok", models_loaded: true, version: "1.0.0" }` |

---

## 7. Real-Time Communication Design

### 7.1 WebSocket — Landmark Streaming

**Connection lifecycle:**
1. Client connects to `/ws/predict` or `/ws/predict-word`
2. Server validates connection, loads appropriate classifier
3. Client sends normalised landmarks at configured FPS (default 10)
4. Server returns predictions with confidence scores
5. Connection maintained until user switches mode or leaves page

### 7.2 Reconnection Strategy

Auto-reconnect with exponential backoff: 2s → 4s → 8s → 16s max. Show "Reconnecting..." indicator. Resume streaming immediately on reconnect.

---

## 8. ML Pipeline & Model Architecture

### 8.1 Model Inventory

| Model | Architecture | Input | Output | Dataset | Accuracy Target | Inference |
|-------|-------------|-------|--------|---------|----------------|-----------|
| Fingerspelling | Random Forest (scikit-learn) | 63 floats | A–Z + space + delete (29 classes) | ASL Alphabet (Kaggle, 87K images) | 95%+ | <10ms CPU |
| Word Recognition | Bidirectional LSTM (PyTorch → ONNX) | 10 frames × 225 floats | 250 common signs | PopSign ASL v1.0 | 80%+ | <50ms CPU |

### 8.2 Fingerspelling Pipeline

```
ASL Alphabet Dataset (87K images, 29 classes)
  → MediaPipe HandLandmarker (offline extraction) → 63 features/image
  → Normalise (centre on wrist, scale by bounding box)
  → Train Random Forest (100 estimators, stratified 80/20 split, 5-fold CV)
  → Export: fingerspelling_rf.joblib + label_map.json
```

### 8.3 Word Recognition Pipeline

> **Design decision (2026-03-14):** Uses hand + pose landmarks only (225 features/frame), not full holistic (543). Face landmarks add marginal accuracy but triple payload and complexity. Legacy `@mediapipe/holistic` is deprecated; we run `HandLandmarker` + `PoseLandmarker` separately from `@mediapipe/tasks-vision` and combine outputs.

```
PopSign ASL v1.0 / gislr-mean-agg (137K examples, 250 signs, 10 mean frames)
  → Extract hand (21+21) + pose (33) = 75 landmarks × 3 coords = 225 features/frame
  → 10 mean-aggregated frames per sequence (pre-computed in dataset)
  → Z-score normalisation (per-feature, computed on training set)
  → Train Bidirectional LSTM (2 layers, 128 units, attention, dropout 0.3)
  → Stratified 80/20 split
  → Export: word_lstm.onnx + word_label_map.json + word_norm_stats.npz
```

> **Design decision (2026-03-14):** Uses PyTorch + ONNX Runtime instead of TensorFlow/TFLite. TensorFlow doesn't support Python 3.14. PyTorch 2.10 does. ONNX Runtime provides fast cross-platform inference. The gislr-mean-agg fallback dataset uses 10 mean-aggregated frames (not raw 30-frame sequences) — the frontend collects 30 raw frames and averages them into 10 groups of 3 to match.

### 8.4 Landmark Normalisation

```python
def normalise_hand_landmarks(landmarks: list[float]) -> list[float]:
    coords = np.array(landmarks).reshape(21, 3)
    wrist = coords[0]
    coords = coords - wrist  # Centre on wrist
    bbox_diag = np.linalg.norm(coords.max(axis=0) - coords.min(axis=0))
    if bbox_diag > 0:
        coords = coords / bbox_diag  # Scale by bounding box
    return coords.flatten().tolist()
```

### 8.5 Mode Switching

> **Design decision (2026-03-14):** Both modes live on a single `/practice` page with a pill toggle, not separate routes. Simpler navigation, less layout duplication.

| Aspect | Fingerspelling | Word Mode |
|--------|---------------|-----------|
| Signs | Static poses (A–Z) | Dynamic gestures (motion) |
| Input | Single frame (63 floats) | 30-frame sequence (225 × 30 floats) |
| Landmarks | Hand only (21 per hand) | Hand + Pose (75 landmarks, no face) |
| MediaPipe | HandLandmarker | HandLandmarker + PoseLandmarker |
| Model | Random Forest | LSTM |
| Latency | <10ms | <50ms |

---

## 9. MediaPipe Integration

### 9.1 Browser-Side Setup

HandLandmarker initialised via `@mediapipe/tasks-vision` WASM. Runs in VIDEO mode, detects up to 2 hands, min confidence 0.5 for detection and tracking.

**Word mode (M4):** PoseLandmarker also initialised from `@mediapipe/tasks-vision` (lite model, GPU delegate). Both run per-frame in word mode. Outputs combined: pose (33×3=99) + left hand (21×3=63) + right hand (21×3=63) = 225 floats/frame.

### 9.2 Landmark Extraction Loop

`setInterval` at configured FPS (default 10). Each frame: run `detectForVideo`, flatten landmarks to array, send over WebSocket. Skip frame if no hand detected.

### 9.3 Landmark Visualisation

Canvas overlay draws coloured dots per finger (thumb=red, index=orange, middle=yellow, ring=green, pinky=blue) connected by thin lines. Wrist/palm in white.

---

## 10. Speech Output (Web Speech API)

`window.speechSynthesis` with configurable voice, rate, and auto-speak toggle. Voice selector populated from `speechSynthesis.getVoices()`. Auto-speak triggers after space gesture (fingerspelling) or word prediction (word mode).

---

## 11. Settings & Preferences

All settings persisted in SQLite `settings` table. Configurable: confidence threshold (0.5–1.0, default 0.85), hold frames (5–30, default 15), TTS enabled/voice/rate, send FPS (5–30, default 10), show landmarks toggle, show confidence toggle, word frame buffer (15–60, default 30).

---

## 11.5. UX Polish, Accessibility & Onboarding (M5)

### 11.5.1 Hand Placement Guide

SVG hand silhouette (open "5" handshape, stroke-only, 15% opacity `--text-muted`) overlaid centre-frame on video. Fades out (500ms transition) after first successful hand detection. Session-scoped via component state (re-appears on page refresh). Not a backend setting — ephemeral UX hint.

### 11.5.2 Lighting Detection

`useLightingDetection` hook samples webcam brightness every 2s via offscreen canvas (160x120 downscale). Average luminance < 60 (0-255) triggers `LightingWarning` amber banner above the video: "Low lighting detected — recognition may be less accurate." Auto-dismisses on improvement. Manual X dismiss has 30s cooldown.

### 11.5.3 Onboarding Tutorial

5-step progressive modal overlay on first visit (localStorage `asl-onboarding-complete` flag):

1. **"Welcome to ASL Translator"** — Privacy message ("video never leaves the browser") + "Allow Camera" CTA. Auto-advances to step 2 when camera granted.
2. **"Position Your Hand"** — HandPlacementGuide SVG preview + lighting advice.
3. **"Try Fingerspelling"** — Live recognition demo. Auto-advances to step 4 after 1.5s when first sign detected.
4. **"Three Modes"** — Visual explanation of Fingerspelling / Word / Conversation modes with icons.
5. **"You're Ready!"** — Keyboard shortcuts summary (Ctrl+Enter, Ctrl+Backspace, Arrow Keys, Escape).

Skip button at each step. Escape key dismisses. Step progress indicator. Re-triggerable from Settings ("Replay Tutorial"). Modal uses elevation level 2.

### 11.5.4 Recognition History Page

`/history` page lists saved phrases from backend API (already implemented in M3). Each entry: text, mode badge, confidence %, date. Actions: Speak, Delete (with confirm). "Clear All" at bottom. Empty state: "No saved phrases yet." `SavePhraseButton` on practice page saves buffer (fingerspelling) or last prediction (word mode). Max 100 entries.

### 11.5.5 Accessibility

**Keyboard:** Tab/Shift+Tab navigation, Enter/Space activation, Arrow keys for ModeToggle, Escape for overlays, Ctrl+Enter to speak, Ctrl+Backspace to clear buffer.

**ARIA:** `aria-live="polite"` on prediction region, `aria-live="assertive"` for errors, `role="alert"` on camera/connection errors, `role="radiogroup"` + `role="radio"` on ModeToggle, `aria-label` on all interactive elements.

**Error states:** Camera denied (instructions to re-enable), WS disconnected (auto-reconnect indicator), model load failed ("Retry" button), no hand (hand guide shown). Each has clear message + suggested action.

### 11.5.6 StatusBar

`StatusBar` component replaces inline indicators. Shows FPS counter, connection status (green/red dot + label), model loaded status. Compact row below header.

### 11.5.7 Implementation File Map

| New File | Purpose |
|----------|---------|
| `components/camera/HandPlacementGuide.tsx` | SVG hand silhouette overlay |
| `components/camera/LightingWarning.tsx` | Amber low-light banner |
| `components/onboarding/WelcomeOverlay.tsx` | 3-step onboarding modal + `resetOnboarding()` export |
| `components/history/HistoryList.tsx` | History entry list with speak/delete/clear |
| `components/history/SavePhraseButton.tsx` | Save current text to history API |
| `components/layout/StatusBar.tsx` | FPS + connection + model status row |
| `hooks/useLightingDetection.ts` | Canvas brightness sampling (160x120, 2s interval) |
| `app/history/page.tsx` | History page |

| Modified File | Changes |
|---------------|---------|
| `app/practice/page.tsx` | Add HandPlacementGuide, LightingWarning, StatusBar, SavePhraseButton, WelcomeOverlay, keyboard shortcuts, ARIA, error banners |
| `app/settings/page.tsx` | Add "Replay Tutorial" button, History nav link |
| `app/page.tsx` | Add History nav link |
| `components/recognition/ModeToggle.tsx` | Design tokens (neutral→system), ARIA radiogroup, Arrow key nav |
| `components/recognition/RecordingIndicator.tsx` | Design tokens (neutral→system), `role="status"` |
| `components/recognition/RecognisedText.tsx` | `aria-live="polite"` |
| `components/recognition/TextBuffer.tsx` | `aria-live="polite"` |
| `components/speech/SpeakButton.tsx` | `aria-label` |
| `components/speech/VoiceSelector.tsx` | `aria-label` |

**Execution order:** Token fixes → Hand guide → Lighting → History → StatusBar → Accessibility/ARIA → Error states → Onboarding → Verify → Commit

---

## 12. Design System

> This section is the single source of truth for all UI decisions.

### 12.1 Philosophy

Notion-like simplicity. The interface is invisible — only the content matters. Black text on white. No decorative colour. Functional colour only where it communicates state (success, warning, error). Every element earns its pixel.

### 12.2 Theme: Monochrome Minimal

Pure black and white. Clean. Flat. No shadows unless elevation is semantically meaningful.

### 12.3 Colour Palette

```
Background:       #FFFFFF (pure white)
Surface:          #FFFFFF (cards, panels — same as bg, separated by border)
Surface-alt:      #F9F9F8 (subtle alternate — code blocks, JSON panels)
Border:           #E8E8E6 (light grey — dividers, card edges)
Border-strong:    #D4D4D0 (medium grey — active inputs, hover borders)

Text-primary:     #191919 (near-black — headings, body)
Text-secondary:   #6B6B6B (medium grey — descriptions, labels)
Text-muted:       #A3A3A3 (light grey — hints, placeholders, disabled)

Accent:           #191919 (black — primary buttons, links, active states)
Accent-hover:     #404040 (dark grey — hover state)
Accent-subtle:    #F5F5F5 (near-white — accent backgrounds)

Success:          #16A34A (green-600 — hand detected, confident)
Success-subtle:   #F0FDF4 (green-50 — success backgrounds)
Warning:          #D97706 (amber-600 — low confidence, lighting)
Warning-subtle:   #FFFBEB (amber-50 — warning backgrounds)
Error:            #DC2626 (red-600 — no hand, disconnected)
Error-subtle:     #FEF2F2 (red-50 — error backgrounds)

Fingerspelling:   #191919 (black badge text)
Fingerspelling-bg:#F5F5F5 (light grey badge bg)
Word-mode:        #191919 (black badge text)
Word-mode-bg:     #F5F5F5 (light grey badge bg)
```

### 12.4 Typography

| Role | Font | Weight | Size |
|------|------|--------|------|
| Display / h1 | Inter | 600 | 40px (2.5rem) |
| Heading / h2 | Inter | 600 | 24px (1.5rem) |
| Subheading / h3 | Inter | 500 | 18px (1.125rem) |
| Body | Inter | 400 | 16px (1rem) |
| Small / labels | Inter | 500 | 14px (0.875rem) |
| Caption / hint | Inter | 400 | 12px (0.75rem) |
| Recognised text | IBM Plex Mono | 600 | 36px (2.25rem) |
| Code / data | IBM Plex Mono | 400 | 13px (0.8125rem) |

**Why Inter:** Notion uses Inter. It's the most readable UI font at all sizes. Not flashy — that's the point.
**Why IBM Plex Mono:** Clean, professional monospace. Distinguishes "model output" from "UI text" without being decorative.

### 12.5 Spacing & Layout

- **Page max-width:** 960px (max-w-4xl)
- **Page padding:** 24px (p-6)
- **Card padding:** 20px (p-5)
- **Component gap:** 16px (gap-4), 24px (gap-6) between sections
- **Border radius:** 8px (rounded-lg) for cards, 6px (rounded-md) for buttons/inputs, 9999px for badges/pills

### 12.6 Elevation

Flat by default. No box shadows on cards — use borders instead. Shadow only on overlays/modals.

| Level | CSS | Usage |
|-------|-----|-------|
| 0 | none | Everything by default |
| 1 | `0 1px 3px rgba(0,0,0,0.08)` | Dropdowns, popovers only |
| 2 | `0 8px 24px rgba(0,0,0,0.12)` | Modals only |

### 12.7 Components

**Primary button:** `bg-[#191919] text-white rounded-md px-4 py-2 text-sm font-medium hover:bg-[#404040] transition-colors`

**Secondary button:** `bg-white border border-[#E8E8E6] text-[#191919] rounded-md px-4 py-2 text-sm font-medium hover:bg-[#F5F5F5] transition-colors`

**Ghost button:** `text-[#6B6B6B] hover:text-[#191919] hover:bg-[#F5F5F5] rounded-md px-3 py-1.5 text-sm transition-colors`

**Badge/pill:** `rounded-full bg-[#F5F5F5] px-3 py-1 text-xs font-medium text-[#191919]`

**Card:** `bg-white border border-[#E8E8E6] rounded-lg p-5`

**Input:** `bg-white border border-[#E8E8E6] rounded-md px-3 py-2 text-sm focus:border-[#191919] focus:ring-1 focus:ring-[#191919]/10 outline-none`

### 12.8 Landmark Overlay Colours

Vivid against webcam feed (these sit on video, not on the white background):

| Finger | Hex |
|--------|-----|
| Thumb | `#EF4444` (red-500) |
| Index | `#F97316` (orange-500) |
| Middle | `#EAB308` (yellow-500) |
| Ring | `#22C55E` (green-500) |
| Pinky | `#3B82F6` (blue-500) |
| Wrist/Palm | `#FFFFFF` |

### 12.9 Accessibility

- `--text-primary` (#191919) on `--background` (#FFFFFF) = **16.75:1** contrast
- `--text-secondary` (#6B6B6B) on `--background` (#FFFFFF) = **5.74:1** (WCAG AA pass)
- `--text-muted` (#A3A3A3) on `--background` (#FFFFFF) = **2.66:1** (decorative only)
- Semantic colours (success/warning/error) only used with corresponding subtle backgrounds for AA compliance
- Focus rings on all interactive elements
- `prefers-reduced-motion` respected

---

## 13. Directory Structure

```
asl-translator/
├── spec.md / features.md / to-do.md / index.md / CLAUDE.md
├── lessons.md / permissions.md / manual-testing.md / metrics.md
├── .env.example / .gitignore
│
├── frontend/
│   ├── package.json / tsconfig.json / next.config.ts / tailwind.config.ts
│   ├── public/models/              # MediaPipe WASM model cache
│   └── src/
│       ├── app/                    # Next.js App Router pages
│       │   ├── page.tsx            # Landing
│       │   ├── practice/page.tsx   # Fingerspelling + Word mode (pill toggle)
│       │   ├── history/page.tsx    # Saved phrases
│       │   └── settings/page.tsx   # Preferences
│       ├── components/
│       │   ├── ui/                 # Base components
│       │   ├── camera/             # WebcamFeed, LandmarkOverlay, HandPlacementGuide, LightingWarning
│       │   ├── recognition/        # RecognisedText, ConfidenceMeter, ProgressRing, ModeToggle, TextBuffer
│       │   ├── speech/             # SpeakButton, VoiceSelector
│       │   ├── history/            # HistoryList, SavePhraseButton
│       │   ├── onboarding/         # WelcomeOverlay, TutorialSteps
│       │   └── layout/             # Navbar, StatusBar
│       ├── hooks/                  # useMediaPipe, usePoseLandmarks, useWebSocket, useFrameCollector, useTextBuffer, useSpeech, useSettings, useLightingDetection
│       ├── lib/                    # api.ts, landmarks.ts, constants.ts, utils.ts
│       └── types/                  # api.ts (matches Pydantic schemas)
│
├── backend/
│   ├── requirements.txt / pyproject.toml / alembic.ini
│   ├── alembic/
│   ├── main.py
│   ├── api/v1/                     # settings.py, history.py, eval_routes.py, health.py, ws_fingerspelling.py, ws_word.py, schemas.py
│   ├── ml/                         # classifier.py, normalisation.py, label_maps/
│   ├── training/                   # train_fingerspelling.py, train_word_lstm.py, extract_landmarks.py, evaluate_model.py, datasets/
│   ├── models/                     # fingerspelling_rf.joblib, word_lstm.onnx
│   ├── services/                   # settings_service.py, history_service.py
│   ├── core/                       # config.py, database.py, constants.py
│   ├── models_db/                  # tables.py (SQLAlchemy ORM)
│   ├── evals/                      # accuracy.py, confusion.py, latency.py, signer_independence.py, golden/
│   └── tests/
│
└── docs/
    └── deployment.md
```

---

## 14. Test Cases

### 14.1 WebSocket — Fingerspelling

| # | Test | Expected |
|---|------|----------|
| WF1 | Connect to `/ws/predict` | Accepted |
| WF2 | Send valid landmarks (63 floats) | Prediction with sign + confidence |
| WF3 | Send malformed JSON | Error message, connection stays open |
| WF4 | Send empty landmarks | Error: "No landmarks provided" |
| WF5 | Send wrong dimensionality | Error: "Expected 63 features" |
| WF6 | Rapid fire 30 msgs/sec | All processed, no crashes |

### 14.2 WebSocket — Word Mode

| # | Test | Expected |
|---|------|----------|
| WW1 | Connect to `/ws/predict-word` | Accepted |
| WW2 | Send 30-frame sequence | Word prediction returned |
| WW3 | Send incomplete sequence | Error or padded prediction |

### 14.3 Settings, History, ML Classifier, Eval

All test cases documented in to-do.md per milestone.

---

## 15. Eval Specification

### 15.1 Three Eval Methods

**Accuracy benchmarks** — Per-class and overall accuracy on held-out test sets. Catches model degradation and class imbalance. Free.

**Confusion matrix** — NxN matrix showing which signs are confused. Catches similar-sign confusion patterns. Free.

**Latency tracking** — P50/P95/P99 inference time per model. Catches performance regressions. Free.

### 15.2 Targets

| Metric | Fingerspelling | Word Model |
|--------|---------------|------------|
| Overall accuracy | ≥ 95% | ≥ 80% |
| Per-class accuracy | ≥ 80% every class | ≥ 60% every class |
| Inference P95 | < 10ms | < 50ms |
| Signer independence gap | Within 15% | Within 20% |

---

## 16. Deployment & Infrastructure

**Frontend:** Vercel (free tier, optimised for Next.js). **Backend:** Railway ($5/mo persistent service — no cold starts, critical for WebSocket). CORS configured for Vercel domain. ML models baked into Docker image. Environment variables for WebSocket URL switching between localhost and production.

---

---

## 17. Stretch Goals (Implemented)

### 17.1 Conversation Mode (F26)

Single multiplexed WebSocket (`/ws/conversation`) accepts both `landmarks` (fingerspelling) and `sequence` (word) message types. Client-side motion detection via Euclidean velocity between frames (`VELOCITY_THRESHOLD=0.015`) determines whether the user is fingerspelling (static poses) or signing a word (motion). Server-side pause detection adds auto-punctuation: gap >1s = space, >2s = period. Growing chat-style transcript with `aria-live` for accessibility.

### 17.2 Multi-Language Sign Support (F27)

`SignLanguageRegistry` pattern in `backend/ml/model_registry.py`. Each language registered as `SignLanguageConfig` with code, name, model paths, and availability flag. ASL is fully available; BSL and ISL registered as "coming soon" stubs. `POST /api/v1/languages/switch` hot-swaps the active language at runtime, updating `app.state` classifier pointers. Model caching prevents re-loading on switch-back.

### 17.3 Multi-Lingual TTS (F28)

`POST /api/v1/translate` endpoint using MyMemory free translation API (no API key, 5000 chars/day). Frontend `useTranslation` hook translates text then speaks via Web Speech API with BCP-47 language-filtered voice selection. Supported: English, Spanish, Hindi, French, German. Falls back to English speech on translation failure. Settings page has language selector grid.

---

---

## 18. Security Hardening (Production Refactor)

Applied in production refactor (2026-03-15). See [REFACTOR.md](REFACTOR.md) for full before/after.

### Input Validation
- **Settings key allowlist**: `Literal["confidence_threshold", "hold_frames", ...]` — rejects arbitrary keys.
- **History text bounds**: `max_length=5000`, `min_length=1`, mode constrained to `Literal["fingerspelling", "word", "conversation"]`.
- **Landmark NaN/Infinity rejection**: `math.isfinite()` check on all incoming landmark floats across all 3 WebSocket endpoints.

### Race Condition Prevention
- **Language switch lock**: `asyncio.Lock` guards model hot-swap so concurrent `/languages/switch` calls don't leave `app.state` in a half-updated state.

### CORS
- Removed `allow_credentials=True` (stateless app, no cookies needed).

### Reliability
- Specific exception catching (no bare `except Exception`), DB connection pooling, health check with DB ping, structured logging with stack traces, normalisation NaN guard.

### Performance
- Hash-based inference caching (skip re-computation for identical sequential inputs), 500ms settings debounce, module-scope function memoization.

### Accessibility (WCAG AA)
- `prefers-reduced-motion` CSS media query, `aria-live="assertive"` on delete confirmations, `.sr-only` utility class, guide opacity raised to 25%.

### Browser Compatibility
- Feature detection at app load: WebSocket, getUserMedia, WebAssembly. Shows error banner with recommended browsers if any API is missing.

---

*End of specification v2.1.*
