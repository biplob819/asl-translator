# Production Refactor — Design Document

> Date: 2026-03-15
> Goal: Production-grade refactor for Director of Engineering + Product Head review
> Approach: Risk-Priority Phases (C) — highest-value fixes first, visible polish second

---

## Context

The ASL Translator is feature-complete (28/28 features, 10/10 milestones, 100 tests passing). This refactor hardens it for production review across five dimensions: Security, Reliability, Compliance, Scalability, and Performance — plus a UX/onboarding overhaul.

## Phases

### Phase 1: Backend Hardening (16 fixes)

**Security (5):**
- S1: Remove `allow_credentials=True` from CORS (stateless app)
- S2: Settings key allowlist via `Literal` type (prevent arbitrary key injection)
- S3: `max_length=5000` on `HistoryCreate.text` (prevent storage exhaustion)
- S4: NaN/Infinity rejection on all landmark validators
- S5: `asyncio.Lock` on language switch (prevent race condition)

**Reliability (6):**
- R1: Specific exception catching in all 3 WebSocket endpoints
- R2: DB connection pooling (`pool_size=20, max_overflow=10, pool_recycle=3600`)
- R3: DB connectivity check in health endpoint (`SELECT 1`)
- R4: `logger.exception()` for model load failures (full stack trace)
- R5: NaN/infinity guard in normalisation (`bbox_diag` check)
- R6: Server-side inference error logging before client response

**Performance (3):**
- P1: Last-prediction cache in WS endpoints (skip identical inputs)
- P2: Settings update debounce (500ms) on frontend
- P3: Memoize velocity/combine in useConversation

**Scalability (2):**
- SC1: History pagination with offset/limit params
- SC2: Alembic migration check on startup

### Phase 2: UX & Onboarding (14 fixes)

**Onboarding redesign (1):**
- 5-step progressive onboarding: Welcome → Position → Try Fingerspelling → Three Modes → Ready
- Auto-advance on camera grant and first letter detection

**Error messages & edge cases (8):**
- UX1: Web Speech API unavailability fallback banner
- UX2: "Speak in {language}" button text when non-English TTS
- UX3: "Processing..." state in RecordingIndicator
- UX4: ModeToggle arrow key cycling through all 3 modes with wrap
- UX5: Responsive text sizing for RecognisedText
- UX6: Smart auto-scroll in ConversationTranscript
- UX7: Toast-style "Phrase saved!" feedback
- UX8: Browser compatibility detection at load

**Accessibility (4):**
- A1: Descriptive ARIA label for Conversation mode
- A2: Hand placement guide opacity 15% → 25%
- A3: Delete confirmation timeout screen reader announcement
- A4: `prefers-reduced-motion` media query on animations

**Settings UX (2):**
- SET1: Loading skeleton on Settings page
- SET2: Lighting warning cooldown tooltip

### Phase 3: Documentation & Metrics (6 files)

- REFACTOR.md: Complete rewrite with live before/after metrics
- spec.md: Update onboarding section, security hardening notes
- to-do.md: Add refactor items with completion tracking
- lessons.md: New patterns from refactor
- metrics.md: Post-refactor numbers
- CLAUDE.md: New conventions

## Success Criteria

- 0 critical/high severity issues remaining
- All 19 UX issues resolved
- 5-step onboarding flow complete
- Before/after metrics documented in REFACTOR.md
- All existing 100 tests still passing
- No regressions in functionality

## Non-Goals

- No new features beyond fixing existing issues
- No framework/dependency upgrades
- No ML model retraining
- No deployment pipeline changes
