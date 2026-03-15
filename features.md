# ASL Translator — Features, User Stories & Acceptance Criteria

> Version: 2.0.0
> Last updated: 2026-03-15
> Status: Complete (F1–F28 implemented)

---

## Feature-to-Milestone Map

| Milestone | Features | Theme |
|-----------|----------|-------|
| **M0** | F1, F2 | Project scaffold + DB setup |
| **M1** | F3, F4, F5 | Webcam + MediaPipe landmarks + visualisation |
| **M2** | F6, F7, F8, F9 | Fingerspelling classifier + WebSocket + letter display |
| **M3** | F10, F11, F12, F13 | Text accumulation, editing, hold-to-confirm, TTS |
| **M4** | F14, F15, F16 | Word/phrase recognition with LSTM |
| **M5** | F17, F18, F19, F20, F21 | UX polish, accessibility, onboarding, robustness |
| **M6** | F22, F23, F24, F25 | Deployment + performance optimisation |
| **Stretch A** | F26 | Conversation mode (continuous recognition) |
| **Stretch B** | F27 | Multi-language sign support (BSL, ISL) |
| **Stretch C** | F28 | Multi-lingual TTS (Spanish, Hindi, French, German) |

---

## F1 — Project Scaffold

**Milestone:** M0

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F1.1 | Developer | Have a working monorepo with frontend + backend | I can start building features immediately |
| F1.2 | Developer | Have strict TypeScript and linting from day one | Code quality is enforced early |

### Acceptance Criteria

- [ ] Monorepo `asl-translator/` with `frontend/` and `backend/` directories
- [ ] Frontend: Next.js 14+ with TypeScript strict mode, Tailwind CSS configured
- [ ] Backend: FastAPI with Python virtual environment, async SQLAlchemy, Pydantic v2
- [ ] `GET /api/v1/health` returns `{ status: "ok" }`
- [ ] Frontend dev server shows welcome page at `:3000`
- [ ] `.env.example`, `.gitignore` configured
- [ ] Both compile/run with zero errors

---

## F2 — Database & Settings Persistence

**Milestone:** M0

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F2.1 | User | Have my preferences saved across sessions | I don't reconfigure the app every time |
| F2.2 | Developer | Swap SQLite for Postgres via config only | The app scales to production without code changes |

### Acceptance Criteria

- [ ] SQLAlchemy ORM models: `settings`, `recognition_history` tables
- [ ] Alembic migration creates both tables
- [ ] `DATABASE_URL` env var controls database backend
- [ ] Only portable types used (Text, Integer, Real, Boolean — no PRAGMA)
- [ ] Default settings seeded on first run (confidence 0.85, hold_frames 15, TTS enabled, etc.)
- [ ] Settings CRUD works: GET returns all, PUT updates specific keys

---

## F3 — Webcam Capture

**Milestone:** M1

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F3.1 | User | See my live webcam feed in the app | I can position my hands correctly |
| F3.2 | User | Grant camera permission with a clear explanation | I understand why the camera is needed |
| F3.3 | User | See an error message if camera is denied | I know what went wrong and how to fix it |

### Acceptance Criteria

- [ ] `react-webcam` component renders live video feed
- [ ] Camera permission requested on page load with clear explanation text
- [ ] If denied: "Camera access is required for sign language recognition" message with retry button
- [ ] Video feed fills container at 16:9 aspect ratio with rounded corners
- [ ] No video leaves the browser — all processing is local via MediaPipe
- [ ] Works in Chrome, Firefox, Edge (Safari tested in M5)

---

## F4 — MediaPipe Hand Landmark Detection

**Milestone:** M1

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F4.1 | User | See coloured dots on my hand tracking finger positions | I know the system is tracking my hands |
| F4.2 | Developer | Extract 21 3D landmarks per hand at 30+ FPS | I have the raw data for classification |

### Acceptance Criteria

- [ ] `@mediapipe/tasks-vision` HandLandmarker initialised in browser
- [ ] 21 landmarks extracted per detected hand (63 floats: x, y, z per landmark)
- [ ] Canvas overlay draws landmarks as coloured dots with finger-specific colours
- [ ] Lines connect adjacent landmarks (finger bones, palm connections)
- [ ] Runs at 20+ FPS in Chrome on a modern laptop
- [ ] "No hand detected" message when no hand is in frame
- [ ] Raw landmark JSON displayed below video (dev mode, toggleable)

### User Journey

```
User opens /practice
  → Camera activates → live feed shown
  → Holds hand in front of camera
  → 21 coloured dots appear on hand, connected by lines
  → Dots track hand movements in real-time at 30 FPS
  → Moves hand out of frame → "No hand detected" appears
  → Returns hand → dots reappear immediately
```

---

## F5 — Landmark Normalisation

**Milestone:** M1

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F5.1 | Developer | Normalise landmarks before sending to classifier | Hand position, size, and distance from camera don't affect accuracy |

### Acceptance Criteria

- [ ] Landmarks centred on wrist (landmark 0) — wrist becomes origin (0,0,0)
- [ ] Scaled by hand bounding box diagonal — removes hand size variance
- [ ] Normalisation runs on every frame before WebSocket send
- [ ] Unit tests: normalised landmarks have wrist at origin, bounded magnitude
- [ ] Same normalisation used in training pipeline and in live inference

---

## F6 — Fingerspelling Classifier (Random Forest)

**Milestone:** M2

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F6.1 | Developer | Train a classifier on ASL Alphabet dataset landmarks | The backend can predict letters A–Z |
| F6.2 | User | See a recognised letter appear on screen within 200ms of signing | The feedback feels instant |

### Acceptance Criteria

- [ ] Training script: extract MediaPipe landmarks from ASL Alphabet dataset (87K images)
- [ ] Random Forest trained on 63 normalised features (21 landmarks × 3 coords)
- [ ] 29 classes: A–Z + space + delete + nothing
- [ ] Stratified train/test split (80/20), 5-fold cross-validation
- [ ] Model exported as `fingerspelling_rf.joblib`
- [ ] Label map exported as `fingerspelling_labels.json`
- [ ] Accuracy ≥ 95% on held-out test set
- [ ] Per-class accuracy ≥ 80% for every letter
- [ ] Inference < 10ms on CPU

---

## F7 — WebSocket Prediction Endpoint

**Milestone:** M2

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F7.1 | Frontend | Send landmarks and receive predictions in real-time | The UI can display recognised signs instantly |

### Acceptance Criteria

- [ ] `ws://host/ws/predict` endpoint accepts WebSocket connections
- [ ] Receives JSON: `{ type: "landmarks", landmarks: float[], handedness: string, timestamp: string }`
- [ ] Loads fingerspelling model once at startup (not per-request)
- [ ] Normalises landmarks server-side before classification
- [ ] Returns: `{ type: "prediction", sign: string, confidence: float, mode: "fingerspelling", inference_ms: float }`
- [ ] Returns `{ type: "error", message: string }` for malformed input
- [ ] Handles concurrent connections (multiple users)
- [ ] Connection stays alive until client disconnects

---

## F8 — Letter Display

**Milestone:** M2

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F8.1 | User | See the predicted letter in large text on screen | I know what the system recognised |
| F8.2 | User | See a confidence score next to the prediction | I know how sure the system is |

### Acceptance Criteria

- [ ] Current prediction shown in large monospace font (36px) below video
- [ ] Only shown when confidence ≥ threshold (from settings, default 0.85)
- [ ] Confidence meter: horizontal bar, green (>0.9), amber (0.7–0.9), red (<0.7)
- [ ] Below-threshold predictions hidden (or shown greyed out)
- [ ] Updates at WebSocket message rate (10 FPS)
- [ ] "No hand detected" when no predictions arriving

---

## F9 — Confidence Meter

**Milestone:** M2

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F9.1 | User | See a visual indicator of prediction confidence | I know when to trust the recognition and when to adjust my signing |

### Acceptance Criteria

- [ ] Horizontal bar below the recognised text
- [ ] Green (>0.9 confidence), amber (0.7–0.9), red (<0.7)
- [ ] Smoothly animated transitions between confidence levels
- [ ] Percentage shown as text label: "97%"
- [ ] Hidden when no prediction is active

---

## F10 — Text Accumulation & Hold-to-Confirm

**Milestone:** M3

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F10.1 | User | Have a letter committed only after I hold it steadily | Accidental or transitional poses don't add wrong letters |
| F10.2 | User | See a visual progress indicator while holding | I know when the letter will be committed |

### Acceptance Criteria

- [ ] Letter committed only when same prediction appears for N consecutive frames (configurable, default 15)
- [ ] Progress ring (SVG circle) fills clockwise during hold period
- [ ] Ring resets if prediction changes during hold
- [ ] Committed letter appended to text buffer displayed prominently
- [ ] Text buffer shows full accumulated text (e.g., "HELLO WORLD")
- [ ] Cursor blinks at end of text buffer

---

## F11 — Space and Delete Gestures

**Milestone:** M3

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F11.1 | User | Insert a space by signing the ASL space gesture | I can separate words naturally |
| F11.2 | User | Delete the last character by signing the ASL delete gesture | I can correct mistakes without keyboard |

### Acceptance Criteria

- [ ] Open palm (flat hand) recognised as "space" → inserts space in text buffer
- [ ] Delete gesture recognised → removes last character from text buffer
- [ ] Both use the same hold-to-confirm mechanism as letters
- [ ] Visual feedback: brief highlight flash on space/delete action
- [ ] "Clear All" button also available in UI

---

## F12 — Text-to-Speech (Web Speech API)

**Milestone:** M3

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F12.1 | User | Click a "Speak" button to hear my accumulated text spoken aloud | I can communicate with hearing people |
| F12.2 | User | Have words auto-spoken when completed | Communication flows without manual button clicks |

### Acceptance Criteria

- [ ] "Speak" button reads entire text buffer aloud via `window.speechSynthesis`
- [ ] Auto-speak: triggered after space gesture in fingerspelling mode
- [ ] Auto-speak: triggered after each word prediction in word mode
- [ ] Voice selection dropdown populated from `speechSynthesis.getVoices()`
- [ ] Speech rate configurable (0.5×–2.0×)
- [ ] TTS can be disabled entirely in settings
- [ ] Works in Chrome, Firefox, Edge, Safari

---

## F13 — Settings Page

**Milestone:** M3

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F13.1 | User | Adjust confidence threshold, hold duration, TTS voice | The app works best for my signing style and preferences |

### Acceptance Criteria

- [ ] `/settings` page with sliders and toggles
- [ ] Confidence threshold: slider 0.5–1.0 (default 0.85)
- [ ] Hold frames: slider 5–30 (default 15)
- [ ] TTS enabled: toggle (default on)
- [ ] TTS voice: dropdown (system voices)
- [ ] TTS rate: slider 0.5–2.0 (default 1.0)
- [ ] Show landmarks: toggle (default on)
- [ ] Show confidence: toggle (default on)
- [ ] Settings saved to backend on change, persist across sessions
- [ ] "Reset to Defaults" button

---

## F14 — Hand + Pose Landmark Upgrade

**Milestone:** M4

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F14.1 | Developer | Capture hand + pose landmarks (no face) | The word classifier has the data it needs for dynamic gestures |

### Acceptance Criteria

- [ ] Add PoseLandmarker alongside existing HandLandmarker (both from `@mediapipe/tasks-vision`)
- [ ] Word mode captures 75 landmarks (33 pose + 21 left hand + 21 right hand) × 3 = 225 floats/frame
- [ ] Fingerspelling mode continues using HandLandmarker only (63 floats)
- [ ] Mode toggle switches which landmarks are sent to backend
- [ ] Both landmarkers run at 15+ FPS in-browser

---

## F15 — Word Recognition LSTM

**Milestone:** M4

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F15.1 | Developer | Train an LSTM on PopSign ASL dataset | The backend can recognise 250 common signs |
| F15.2 | User | Sign a common word and see it recognised | I can communicate beyond fingerspelling |

### Acceptance Criteria

- [ ] Training script loads PopSign ASL v1.0 (250 signs, pre-extracted landmarks)
- [ ] Uses 10-frame mean-aggregated sequences, normalised (centre on nose, scale by shoulder width)
- [ ] Bidirectional LSTM: 2 layers, 128 units, attention, dropout 0.3
- [ ] Signer-independent split (never test on signers seen during training)
- [ ] Exported to ONNX with INT8 quantisation via ONNX Runtime
- [ ] Accuracy ≥ 80% top-1 on held-out set
- [ ] Inference < 50ms on CPU

---

## F16 — Word Mode UI

**Milestone:** M4

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F16.1 | User | Toggle between Fingerspelling and Word mode | I use the right mode for what I'm signing |
| F16.2 | User | See a recording indicator while frames are being collected | I know the system is watching my sign |

### Acceptance Criteria

- [ ] Mode toggle: pill-shaped switch between "Fingerspelling" and "Word"
- [ ] Word mode: collects 30 frames, sends sequence to `/ws/predict-word`
- [ ] Recording indicator: pulsing dot while collecting frames
- [ ] Predicted word shown with confidence: "thank you (94%)"
- [ ] Auto-speak triggers on word prediction (if enabled)
- [ ] "Sign again" prompt shown after prediction, ready for next sign
- [ ] WebSocket switches endpoint when mode changes

---

## F17 — Hand Placement Guide

**Milestone:** M5

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F17.1 | User | See a guide showing where to position my hands | I get accurate recognition from the start |

### Acceptance Criteria

- [ ] Semi-transparent hand silhouette overlay on video feed
- [ ] Shows optimal hand position (centre frame, chest height)
- [ ] Can be toggled off in settings or by clicking
- [ ] Fades away after first successful hand detection

---

## F18 — Lighting Detection

**Milestone:** M5

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F18.1 | User | Be warned when lighting is too dark for reliable recognition | I know why accuracy might be poor and can fix it |

### Acceptance Criteria

- [ ] Canvas API checks frame brightness (average pixel luminance)
- [ ] Warning shown when brightness < threshold: "Low lighting detected — recognition may be less accurate"
- [ ] Warning is amber banner, non-blocking (doesn't prevent usage)
- [ ] Dismissed when lighting improves or manually

---

## F19 — Onboarding Tutorial

**Milestone:** M5

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F19.1 | New user | Be guided through setup and first use | I don't feel lost when I first open the app |

### Acceptance Criteria

- [ ] 3-step overlay on first visit:
  1. "Allow camera access" — explains why camera is needed
  2. "Position your hand" — shows placement guide with example
  3. "Try it!" — user signs any letter, sees it recognised
- [ ] "Skip" button available at each step
- [ ] First-visit flag stored in localStorage
- [ ] Re-triggerable from settings: "Replay Tutorial" button

---

## F20 — Recognition History

**Milestone:** M5

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F20.1 | User | Save phrases I've signed for later reference | I can build a vocabulary log |
| F20.2 | User | View and manage my saved phrases | I can review what I've practiced |

### Acceptance Criteria

- [ ] "Save Phrase" button saves current text buffer + metadata
- [ ] `/history` page lists saved phrases (text, mode, confidence, date)
- [ ] Delete individual phrases or clear all
- [ ] "Speak" button per saved phrase
- [ ] Empty state: "No saved phrases yet"
- [ ] Max 100 entries (oldest auto-deleted)

---

## F21 — Accessibility & Error States

**Milestone:** M5

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F21.1 | User | Navigate the app with keyboard | I can use it without a mouse |
| F21.2 | User | See clear error states when things go wrong | I know how to recover |

### Acceptance Criteria

- [ ] Full keyboard navigation (Tab, Enter, Escape)
- [ ] Screen reader support (ARIA labels on all interactive elements)
- [ ] Error states: camera denied, WebSocket disconnected, model failed to load, no hand detected
- [ ] Each error has clear message + suggested action
- [ ] Connection status indicator in nav bar (green dot = connected, red = disconnected)
- [ ] Safari/iOS: persist MediaStream across route changes

---

## F22 — Production Deployment

**Milestone:** M6

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F22.1 | User | Access the app via a public URL | I can use it from any computer with a camera |

### Acceptance Criteria

- [ ] Frontend deployed to Vercel (free tier)
- [ ] Backend Dockerised with ML models baked into image
- [ ] Backend deployed to Railway (persistent, no cold starts)
- [ ] CORS configured for Vercel domain
- [ ] WebSocket URL switches via environment variable
- [ ] Health check endpoint for Railway monitoring
- [ ] Full flow works end-to-end on deployed app

---

## F23 — Performance Optimisation

**Milestone:** M6

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F23.1 | User | Have smooth recognition even on older hardware | The app doesn't lag or freeze |

### Acceptance Criteria

- [ ] MediaPipe runs in Web Worker (not blocking main thread)
- [ ] Model files cached in IndexedDB (no re-download on revisit)
- [ ] INT8 quantised ONNX model for word recognition
- [ ] Frame skipping if processing falls behind: process every 2nd–3rd frame
- [ ] Analytics: inference latency, prediction confidence distribution tracked

---

## F24 — Eval System

**Milestone:** M6

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F24.1 | Developer | Run accuracy benchmarks as part of CI | Model quality is tracked and regressions are caught |

### Acceptance Criteria

- [ ] `pytest backend/evals/ -v` runs full eval suite
- [ ] Accuracy benchmarks on held-out test sets per model
- [ ] Confusion matrices generated and saved as JSON
- [ ] Latency tracking: P50/P95/P99 per model
- [ ] Signer-independence test (accuracy on unseen signers)
- [ ] `--accuracy-threshold` flag fails CI if below target
- [ ] `/api/v1/eval/metrics` returns latest eval results

---

## F25 — Env-Based Configuration

**Milestone:** M6

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F25.1 | Developer | Switch between local and production via env vars only | Deployment requires no code changes |

### Acceptance Criteria

- [ ] `DATABASE_URL` controls database (SQLite ↔ Postgres)
- [ ] `ALLOWED_ORIGINS` controls CORS
- [ ] `FINGERSPELLING_MODEL_PATH` / `WORD_MODEL_PATH` control model locations
- [ ] Frontend `NEXT_PUBLIC_WS_URL` switches WebSocket target
- [ ] All secrets in `.env`, never committed

---

## F26 — Conversation Mode (Stretch A)

**Milestone:** Stretch A

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F26.1 | User | Sign continuously without manual "start/stop" triggers | Communication flows naturally like a conversation |

### Acceptance Criteria

- [x] Continuous recognition: automatically detects when a sign starts and ends
- [x] Uses motion detection on landmark velocity to segment signs
- [x] Seamlessly alternates between fingerspelling and word recognition
- [x] Growing transcript view (chat-style, newest at bottom)
- [x] Auto-punctuation based on pauses (> 2s = period, > 1s = space)

---

## F27 — Multi-Language Sign Support (Stretch B)

**Milestone:** Stretch B

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F27.1 | User | Switch between ASL, BSL, and ISL recognition | The app works for different sign language communities |

### Acceptance Criteria

- [x] Sign language selector in settings (ASL, BSL, ISL)
- [x] Separate trained models per sign language (ASL active, BSL/ISL stubs)
- [x] Fingerspelling alphabets differ per language (BSL is two-handed)
- [x] Model hot-swap on language change (no restart)
- [x] UI labels adapt (e.g., "BSL Alphabet" instead of "ASL Alphabet")

---

## F28 — Multi-Lingual TTS (Stretch C)

**Milestone:** Stretch C

### User Stories

| ID | As a... | I want to... | So that... |
|----|---------|-------------|-----------|
| F28.1 | User | Have recognised text spoken in Spanish, Hindi, French, or German | I can communicate with people who speak different languages |

### Acceptance Criteria

- [x] Language selector for TTS output (English, Spanish, Hindi, French, German)
- [x] Web Speech API voice selection filtered by language
- [x] Translation integration: recognised English text → translated → spoken in target language
- [x] Translation via MyMemory free API (no API key needed)
- [x] Language badge shown near speech controls indicating active TTS language

---

*End of features document. See [spec.md](spec.md) for technical architecture, [to-do.md](to-do.md) for implementation checklist.*
