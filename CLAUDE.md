# CLAUDE.md — Agent Rules for ASL Translator

> These rules govern how Claude Code operates on this project.
> Violating these rules risks breaking downstream milestones.

---

## Project Context

Building a real-time ASL-to-text web app: browser-side MediaPipe landmarks, FastAPI WebSocket backend, dual classifiers (RF fingerspelling + LSTM word recognition), Web Speech API TTS. See [spec.md](spec.md) for architecture, [features.md](features.md) for F1-F28, [to-do.md](to-do.md) for checklist.

## Tech Stack

- **Frontend:** Next.js 14+ + TypeScript (strict) + Tailwind CSS
- **Backend:** FastAPI (Python 3.11+) + SQLAlchemy 2.0 (async)
- **Database:** SQLite (dev) → Postgres-ready (via DATABASE_URL)
- **Hand tracking:** MediaPipe `@mediapipe/tasks-vision` (browser WASM)
- **Fingerspelling:** scikit-learn Random Forest on 63-dim landmarks
- **Word recognition:** PyTorch LSTM → ONNX Runtime (INT8 quantised)
- **Speech:** Web Speech API (`window.speechSynthesis`)
- **Real-time:** WebSocket (landmarks + predictions)
- **Validation:** Pydantic v2
- **Migrations:** Alembic
- **Deploy:** Vercel (frontend) + Railway (backend, persistent)

---

## Workflow Orchestration

### 1. Plan Mode Default
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately — don't keep pushing
- Use plan mode for verification steps, not just building
- Write detailed specs upfront to reduce ambiguity

### 2. Subagent Strategy
- Use subagents liberally to keep main context window clean
- Offload research, exploration, and parallel analysis to subagents
- For complex problems, throw more compute at it via subagents
- One task per subagent for focused execution

### 3. Self-Improvement Loop
- After ANY correction from the user: update `lessons.md` with the pattern
- Write rules for yourself that prevent the same mistake again
- Ruthlessly iterate on lessons until mistake rate drops
- Review lessons at session start

### 4. Verification Before Done
- Never mark a task complete without proving it works
- Diff behaviour between main and your changes when relevant
- Ask yourself: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness

### 5. Demand Elegance (Balanced)
- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: implement the elegant solution
- Skip this for simple, obvious fixes — don't over-engineer
- Challenge your own work before presenting it

### 6. Autonomous Bug Fixing
- When given a bug report: just fix it. Don't ask for hand-holding
- Point at logs, errors, failing tests — then resolve them
- Zero context switching required from the user

---

## Task Management

1. **Plan First**: Write plan to `to-do.md` with checkable items
2. **Verify Plan**: Check in before starting implementation
3. **Track Progress**: Mark items complete as you go
4. **Explain Changes**: High-level summary at each step
5. **Document Results**: Add execution summary to `to-do.md`
6. **Capture Lessons**: Update `lessons.md` after corrections

---

## Core Principles

- **Simplicity First**: Simplest solution that works. Minimal code.
- **No Laziness**: Root causes only. No temporary fixes. Senior standards.
- **Minimal Impact**: Touch only what's necessary. Don't introduce bugs.

---

## SRCSP — Implementation Quality Checklist

### Scalability
- WebSocket handles concurrent users. Models loaded once at startup.
- Landmark send rate configurable (default 10 FPS).

### Reliability
- Wrap ML inference in try/except — bad landmarks must not crash server.
- WebSocket auto-reconnect with exponential backoff.
- Graceful "No hand detected" state. Model load failure → clear error + unhealthy health check.

### Compliance
- No video leaves browser — only landmarks (63–225 floats) sent to server.
- No user tracking, no analytics PII, no recording. WCAG AA accessibility.

### Security
- Validate all WebSocket messages via Pydantic. No user data in file paths.
- CORS restricted to frontend domain. Input: numeric arrays, correct dimensions only.

### Performance
- < 200ms end-to-end. MediaPipe in Web Worker (M6). RF <10ms, LSTM <50ms.
- 10 FPS send rate. Frame skipping when behind.

---

## Milestone Rules

### One milestone at a time
### Test before moving on (unit + integration + behavioural)
### Commit after each milestone (descriptive messages)
### Leave servers running for verification
### Update to-do.md live (tick as you go)
### Respect dependency graph (M0→M1→M2→M3→M4→M5→M6)

---

## Code Conventions

### Python
- All endpoints `async def`, all functions typed, all schemas Pydantic v2
- `snake_case` functions/variables, `PascalCase` classes
- Model loaded once at startup via lifespan
- Same normalisation in training AND inference
- Constants as StrEnum in `core/constants.py`
- Wrap inference in try/except

### TypeScript
- `strict: true`, no `any`, types in `types/api.ts`
- Hooks in `hooks/` with `use` prefix
- WebSocket URL from env var

### Database
- SQLAlchemy async, DATABASE_URL from env, portable types only, no PRAGMA, Alembic for changes

### ML
- Training in `backend/training/`, models in `backend/models/`
- Label maps in `backend/ml/label_maps/`
- Eval golden data in `backend/evals/golden/`

---

## Architecture Rules

- **Browser:** webcam + MediaPipe + landmark viz + TTS. **Server:** classification + settings + history + eval.
- **Never send video frames to server.** Only landmarks.
- `/ws/predict` for fingerspelling, `/ws/predict-word` for word mode.
- Both models loaded once at startup, shared across connections.

---

## Practices & Rules

> **Living section** — Add new rules here as patterns emerge.

- **Update metrics after every push**
- **Normalisation consistency:** Same function in training AND inference. Change one → change both. Test both.
- **Privacy first:** No video frames leave browser. Ever.
- **Specific exceptions only:** Never use bare `except Exception`. Catch `(json.JSONDecodeError, ValueError, KeyError, ValidationError)` etc. Always `logger.exception()` in except blocks.
- **Input validation with Literal types:** Settings keys, mode fields, and other enums must use `Literal[...]` — never bare `str`.
- **Conditional pool config:** SQLite doesn't support `pool_size` — wrap pool kwargs in `if "sqlite" not in DATABASE_URL`.
- **Async locks for shared state:** Any `app.state` mutation must be guarded by `asyncio.Lock`.
- **Debounce UI→API calls:** Settings, search, and other frequent user actions must be debounced (≥500ms).
- **Accessibility baseline:** `prefers-reduced-motion` CSS, `aria-live` on dynamic regions, `sr-only` for screen-reader-only content, guide opacity ≥25%.

---

## When in Doubt

1. Check spec.md → 2. Check to-do.md → 3. Check lessons.md → 4. Check permissions.md → 5. Simpler approach → 6. Ask user
