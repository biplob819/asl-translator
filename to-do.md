# ASL Translator — Milestone To-Do

> **Live checklist** — Ticked immediately after each task is completed.
> Last updated: 2026-03-14

---

## Dependency Graph

```
M0 (Setup: Scaffold + DB + Settings) ✅
 └─► M1 (Webcam + MediaPipe Landmarks + Visualisation) 🔄 ◄── YOU ARE HERE
      └─► M2 (Fingerspelling Classifier + WebSocket + Letter Display)
           └─► M3 (Text Accumulation + Editing + TTS)
                └─► M4 (Word/Phrase Recognition with LSTM)
                     └─► M5 (UX Polish + Accessibility + Onboarding)
                          └─► M6 (Deployment + Performance + Evals)
                               └─► Stretch Goals
                                    ├─► A (Conversation Mode) [F26]
                                    ├─► B (Multi-Language Sign) [F27]
                                    └─► C (Multi-Lingual TTS) [F28]
```

**Rule:** Never start a milestone until ALL its dependencies are confirmed working via done-when criteria.

---

## M0 — Project Setup

**Status:** ✅ Complete
**Depends on:** Nothing
**Blocks:** M1
**Features:** F1 (Scaffold), F2 (DB + Settings)

- [x] Create monorepo root `asl-translator/`
- [x] Scaffold `/frontend` — Next.js 14+ + TypeScript (strict) + Tailwind CSS
- [x] Install frontend deps: `react-webcam`, `tailwind`, `@mediapipe/tasks-vision` (placeholder)
- [x] Configure `tsconfig.json` with `strict: true`
- [x] Scaffold `/backend` — FastAPI with Python virtual environment
- [x] Install backend deps: `fastapi`, `uvicorn`, `sqlalchemy[asyncio]`, `aiosqlite`, `pydantic`, `pydantic-settings`, `python-dotenv`, `scikit-learn`, `joblib`, `numpy`, `alembic`
- [x] Create `core/config.py` — Settings class with `DATABASE_URL`, model paths
- [x] Create `core/database.py` — async engine + session factory
- [x] Create `core/constants.py` — Mode, Status enums
- [x] Create SQLAlchemy ORM models in `models_db/tables.py`
- [x] Create Alembic config and run initial migration
- [x] Seed default settings
- [x] Create `services/settings_service.py` — CRUD
- [x] Create `api/v1/settings.py` — GET/PUT endpoints
- [x] Create `api/v1/health.py` — Health check
- [x] Create `.env.example`, `.gitignore`
- [x] Verify: frontend `:3000`, backend `:8000` health OK, tables + defaults
- [x] Write tests (health, tables, settings CRUD)
- [x] Commit: "M0: Project scaffold with DB, settings, health endpoint"

**Done when:** Next.js at :3000. Health OK at :8000. 2 tables via Alembic. Defaults seeded. Settings CRUD works.

**Evidence:** commit `832ec3f`, 9 tests passing, health endpoint returns OK.

---

## M1 — Webcam + MediaPipe Landmark Visualisation

**Status:** 🔄 In Progress (code done, needs verify + commit)
**Depends on:** M0
**Blocks:** M2
**Features:** F3 (Webcam), F4 (Landmarks), F5 (Normalisation)

- [x] Frontend: WebcamFeed component using `react-webcam` — `components/camera/WebcamFeed.tsx` exists
- [x] Frontend: Camera permission request + error on denial — `components/camera/CameraPermissionError.tsx` exists
- [x] Frontend: Import `@mediapipe/tasks-vision`, init HandLandmarker — in `useMediaPipe.ts`
- [x] Frontend: `useMediaPipe` hook — init, detect, extract — `hooks/useMediaPipe.ts` exists (130 lines)
- [x] Frontend: LandmarkOverlay — canvas with coloured dots + connections — `components/camera/LandmarkOverlay.tsx` exists
- [x] Frontend: "No hand detected" message — in `practice/page.tsx`
- [x] Frontend: Raw JSON display (toggleable) — in `practice/page.tsx`
- [x] Backend: `ml/normalisation.py` — normalise function — exists (47 lines)
- [x] Frontend: `lib/landmarks.ts` — matching normalisation — exists (106 lines)
- [x] Tests: normalisation unit tests (wrist origin, bounded) — `test_normalisation.py` 8 tests passing
- [x] Design system: Notion-style B&W theme (Inter + IBM Plex Mono, semantic CSS tokens) — in globals.css + spec.md §12
- [x] Verify: dots track hand at 20+ FPS — confirmed 2026-03-14
- [ ] Commit: "M1: Webcam + MediaPipe landmarks + normalisation + design system"

**Done when:** Coloured dots track hand 20+ FPS. "No hand detected" works. Normalisation tests pass.

---

## M2 — Static Fingerspelling Recognition (A–Z)

**Status:** ⏳ Blocked by M1
**Depends on:** M1
**Blocks:** M3
**Features:** F6 (Classifier), F7 (WebSocket), F8 (Letter Display), F9 (Confidence)

- [ ] Backend: `training/extract_landmarks.py` — offline landmark extraction
- [ ] Backend: `training/train_fingerspelling.py` — RF training pipeline
- [ ] Backend: Export model + label map
- [ ] Backend: `ml/classifier.py` — model load + inference interface
- [ ] Backend: Load model at startup (lifespan)
- [ ] Backend: `api/v1/ws_fingerspelling.py` — WebSocket `/ws/predict`
- [ ] Backend: Normalise + classify + return prediction
- [ ] Backend: Error handling (malformed input, wrong dims)
- [ ] Frontend: `useWebSocket` hook (connect, send, receive, reconnect)
- [ ] Frontend: Connect to `/ws/predict` on mode selection
- [ ] Frontend: Send normalised landmarks at 10 FPS
- [ ] Frontend: RecognisedText — large letter display
- [ ] Frontend: ConfidenceMeter — horizontal bar
- [ ] Frontend: Threshold gating (hide below-confidence predictions)
- [ ] Backend: `training/evaluate_model.py` + golden test data
- [ ] Verify: sign letters → correct letter within 200ms, ≥95% accuracy
- [ ] Tests: WF1–WF6, ML1–ML5, E1–E3
- [ ] Commit: "M2: Fingerspelling classifier + WebSocket + display"

**Done when:** Sign letters → correct letter on screen <200ms, 95%+ accuracy. Confidence meter shows. Errors handled gracefully.

---

## M3 — Text Accumulation, Editing, and TTS

**Status:** ⏳ Blocked by M2
**Depends on:** M2
**Blocks:** M4
**Features:** F10 (Hold-to-Confirm), F11 (Space/Delete), F12 (TTS), F13 (Settings)

- [ ] Frontend: `useTextBuffer` hook — accumulation + hold-to-confirm
- [ ] Frontend: ProgressRing — SVG circle filling
- [ ] Frontend: Commit letter after N consecutive same predictions
- [ ] Frontend: TextBuffer component — accumulated text + cursor
- [ ] Frontend: Space gesture (open palm) → insert space
- [ ] Frontend: Delete gesture → remove last character
- [ ] Frontend: "Clear All" button
- [ ] Frontend: `useSpeech` hook — Web Speech API
- [ ] Frontend: SpeakButton — reads buffer aloud
- [ ] Frontend: Auto-speak on word complete
- [ ] Frontend: VoiceSelector dropdown
- [ ] Frontend: `/settings` page — all sliders and toggles
- [ ] Frontend: Settings save to backend, persist
- [ ] Frontend: "Reset to Defaults"
- [ ] Backend: `services/history_service.py` + `api/v1/history.py`
- [ ] Verify: fingerspell "HELLO" → accumulates → TTS speaks
- [ ] Tests: settings, history, text buffer
- [ ] Commit: "M3: Text accumulation + TTS + settings page"

**Done when:** "HELLO" fingerspelled letter-by-letter with hold-to-confirm. Space/delete work. TTS speaks. Settings persist.

---

## M4 — Dynamic Word/Phrase Recognition (LSTM)

**Status:** ⏳ Blocked by M3
**Depends on:** M3
**Blocks:** M5
**Features:** F14 (Holistic), F15 (LSTM), F16 (Word UI)

- [ ] Frontend: Upgrade to Holistic landmarks (543 per frame)
- [ ] Frontend: Mode toggle (Fingerspelling / Word)
- [ ] Frontend: Word mode: collect 30 frames → send sequence
- [ ] Frontend: Recording indicator (pulsing dot)
- [ ] Backend: `training/train_word_lstm.py` — PopSign dataset, LSTM
- [ ] Backend: Signer-independent split, TFLite export, INT8 quantisation
- [ ] Backend: `api/v1/ws_word.py` — WebSocket `/ws/predict-word`
- [ ] Frontend: Word + confidence display, auto-speak
- [ ] Verify: "hello", "thank you", "please" recognised ≥80%
- [ ] Tests: WW1–WW3, LSTM eval
- [ ] Commit: "M4: Word recognition LSTM + mode toggle"

**Done when:** Common signs recognised 80%+. Mode toggle works. Recording indicator shows.

---

## M5 — UX Polish, Accessibility, and Robustness

**Status:** ⏳ Blocked by M4
**Depends on:** M4
**Blocks:** M6
**Features:** F17 (Hand Guide), F18 (Lighting), F19 (Onboarding), F20 (History), F21 (Accessibility)

- [ ] Frontend: HandPlacementGuide — silhouette overlay
- [ ] Frontend: LightingWarning — amber banner
- [ ] Frontend: WelcomeOverlay + TutorialSteps (3-step)
- [ ] Frontend: `/history` page — list, speak, delete
- [ ] Frontend: Keyboard navigation + ARIA labels
- [ ] Frontend: Error states (camera, WS, model, hand)
- [ ] Frontend: StatusBar (FPS, connection, model)
- [ ] Frontend: Safari testing
- [ ] Verify: full onboarding, keyboard nav, error states
- [ ] Tests: onboarding, error states, history E2E
- [ ] Commit: "M5: UX polish + accessibility + onboarding"

**Done when:** Onboarding works. Hand guide shows. Lighting warns. History saves. Full keyboard nav. Errors actionable.

---

## M6 — Deployment and Performance

**Status:** ⏳ Blocked by M5
**Depends on:** M5
**Blocks:** Stretch Goals
**Features:** F22 (Deploy), F23 (Performance), F24 (Evals), F25 (Config)

- [ ] Backend: Dockerfile with models baked in
- [ ] Frontend: Deploy to Vercel
- [ ] Backend: Deploy to Railway (persistent)
- [ ] CORS + WebSocket URL configuration
- [ ] Frontend: MediaPipe in Web Worker
- [ ] Frontend: IndexedDB model caching
- [ ] Frontend: Frame skipping under load
- [ ] Backend: Eval suite (accuracy, confusion, latency, signer independence)
- [ ] Backend: Eval API endpoints
- [ ] Backend: `--accuracy-threshold` CI flag
- [ ] Verify: end-to-end on public URL
- [ ] Tests: eval suite, health checks
- [ ] Commit: "M6: Deployment + performance + evals"

**Done when:** Public URL works E2E. Eval suite passes. MediaPipe in Worker. Latency within budget.

---

## Stretch Goals

### Stretch A — Conversation Mode (F26)
- [ ] Continuous recognition, motion segmentation, auto-punctuation, transcript view
### Stretch B — Multi-Language Sign (F27)
- [ ] BSL/ISL models, language selector, model hot-swap
### Stretch C — Multi-Lingual TTS (F28)
- [ ] Spanish/Hindi/French/German TTS, translation, language labels

---

## Progress Summary

| Milestone | Status | Features | Tasks | Done |
|-----------|--------|----------|-------|------|
| M0 — Setup | ✅ Complete | F1, F2 | 19 | 19 |
| M1 — Landmarks | 🔄 In Progress | F3, F4, F5 | 13 | 11 |
| M2 — Fingerspelling | ⏳ Blocked | F6–F9 | 18 | 0 |
| M3 — Text + TTS | ⏳ Blocked | F10–F13 | 18 | 0 |
| M4 — Word LSTM | ⏳ Blocked | F14–F16 | 11 | 0 |
| M5 — UX Polish | ⏳ Blocked | F17–F21 | 11 | 0 |
| M6 — Deploy + Evals | ⏳ Blocked | F22–F25 | 13 | 0 |
| Stretch A | ⏳ | F26 | 1 | 0 |
| Stretch B | ⏳ | F27 | 1 | 0 |
| Stretch C | ⏳ | F28 | 1 | 0 |
| **Total** | | **28 features** | **106** | **30** |

---

## Metrics

| Metric | Value |
|--------|-------|
| Features built | 5 / 28 (F1–F5) |
| Milestones complete | 1 / 7 (M0) |
| Backend tests | 17 / 17 passing |
| TypeScript errors | 0 |
| Frontend build | Clean |
| Last commit | `0c23091` — M0 |
