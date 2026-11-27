# ASL Translator — Project Metrics (Live Dashboard)

> **Auto-updated after every push.** See CLAUDE.md: "Update metrics after every push."
>
> Last updated: **2026-03-15** (Production Refactor complete)

---

## Headlines

| Metric | Value |
|---|---|
| **Lines of Code** | ~10,100 (backend 1,510 + tests 1,463 + training 822 + evals 250 + frontend 4,460 + Docker/docs 300) |
| **Tests Collected** | 84 (83 backend + 1 skipped) |
| **Tests Passing** | 83 |
| **Tests Failing** | 0 |
| **Test Errors** | 0 |
| **Features Built** | 28 / 28 (F1–F28, all complete) |
| **Milestones Complete** | 7 / 7 + 3 stretch goals |
| **TypeScript Errors** | 0 |
| **Docker** | `docker compose up` runs full stack |
| **Security Issues** | 0 (5 resolved in production refactor) |
| **Reliability Issues** | 0 (6 resolved in production refactor) |
| **UX Issues** | 0 (9 resolved in production refactor) |
| **Accessibility** | WCAG AA (reduced motion, aria-live, sr-only) |
| **Onboarding Steps** | 5 (progressive, auto-advance on detection) |
| **Input Validation** | ~95% (Literal types, Field constraints, NaN checks) |

---

## ML Model Metrics

### Fingerspelling (Random Forest)

| Metric | Target | Actual |
|--------|--------|--------|
| Overall accuracy | ≥ 95% | 98.0% |
| Golden set accuracy | — | 99.6% |
| 5-fold CV | — | 98.01% ± 0.28% |
| Worst-class accuracy | ≥ 80% | 94.0% (M) |
| Inference P95 | < 10ms | ~25ms avg |
| Training time | — | ~30s |
| Model size | — | 3.0 MB |

### Word Recognition (BiLSTM + Attention)

| Metric | Target | Actual |
|--------|--------|--------|
| Top-1 accuracy | ≥ 80% | 83.8% |
| Top-5 accuracy | ≥ 95% | — |
| Worst-class accuracy | ≥ 60% | — |
| Inference P95 | < 50ms | 0.42ms mean |
| Signer-independent accuracy | Within 20% of dependent | N/A (no participant_id in dataset) |
| Training time | — | ~4 min |
| Model size (ONNX) | — | 114.8 KB |
| Parameters | — | 823K |

### Most-Confused Sign Pairs (Top 5)

| Pair | Confusion Rate |
|------|---------------|
| — | — |

---

## Lines of Code Breakdown

| Area | Lines |
|---|---|
| Backend (source) | ~1,510 |
| Backend (tests) | ~1,463 |
| Backend (training) | 822 |
| Backend (evals) | ~250 |
| Frontend (src) | ~4,460 |
| Docker + docs | ~300 |
| Docs & specs | ~3,000 |
| **Total** | ~10,100 |

---

## Test Suite

### Summary

| Category | Count |
|---|---|
| Unit Tests | 21 |
| Integration Tests | 17 |
| WebSocket Tests | 22 |
| Behavioural Tests (E2E) | 7 |
| Eval Tests (suite + API) | 10 |
| Language Tests | 10 |
| Translation Tests | 7 |
| Frontend Tests (Vitest) | 16 |
| Eval Skipped (no word golden) | 1 |
| **Total** | 100 |

---

## Failing Tests

*(None. 99 of the 100 tests listed above pass: 83 backend and 16 frontend. 1 eval test is skipped because the word golden set is not in the repo.)*

---

## Milestones

| Milestone | Status |
|---|---|
| M0 — Setup | **Complete** |
| M1 — Landmarks | **Complete** |
| M2 — Fingerspelling | **Complete** |
| M3 — Text + TTS | **Complete** |
| M4 — Word LSTM | **Complete** |
| M5 — UX Polish | **Complete** |
| M6 — Deploy + Evals | **Complete** |
| Stretch A — Conversation | **Complete** |
| Stretch B — Multi-Sign | **Complete** |
| Stretch C — Multi-TTS | **Complete** |

---

## Latency Budget (Actual)

| Stage | Budget | Actual |
|-------|--------|--------|
| MediaPipe extraction | ~30ms | — |
| WebSocket round-trip | ~50–100ms | — |
| Fingerspelling inference | <10ms | ~25ms avg |
| Word inference | <50ms | 0.42ms |
| E2E (fingerspelling) | <200ms | — |
| E2E (word) | <200ms | — |

---

## Eval System

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/eval/metrics` | Accuracy + worst class for all models |
| `GET /api/v1/eval/confusion-matrix/{model}` | NxN confusion matrix |
| `GET /api/v1/eval/latency` | P50/P95/P99 latency per model |
| CLI: `python -m evals.eval_suite` | Full eval with console output |
| CI: `pytest --accuracy-threshold 0.95` | Gate on accuracy |
