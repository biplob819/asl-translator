# ASL Translator — Project Metrics (Live Dashboard)

> **Auto-updated after every push.** See CLAUDE.md: "Update metrics after every push."
>
> Last updated: **2026-03-14** (M0 complete)

---

## Headlines

| Metric | Value |
|---|---|
| **Lines of Code** | ~624 (backend 327 + tests 165 + frontend 132) |
| **Tests Collected** | 9 |
| **Tests Passing** | 9 |
| **Tests Failing** | 0 |
| **Test Errors** | 0 |
| **Features Built** | 2 / 28 (F1, F2) |
| **Milestones Complete** | 1 / 7 |
| **TypeScript Errors** | 0 |

---

## ML Model Metrics

### Fingerspelling (Random Forest)

| Metric | Target | Actual |
|--------|--------|--------|
| Overall accuracy | ≥ 95% | — |
| Worst-class accuracy | ≥ 80% | — |
| Inference P95 | < 10ms | — |
| Signer-independent accuracy | Within 15% of dependent | — |
| Training time | — | — |
| Model size | — | — |

### Word Recognition (LSTM)

| Metric | Target | Actual |
|--------|--------|--------|
| Top-1 accuracy | ≥ 80% | — |
| Top-5 accuracy | ≥ 95% | — |
| Worst-class accuracy | ≥ 60% | — |
| Inference P95 | < 50ms | — |
| Signer-independent accuracy | Within 20% of dependent | — |
| Training time | — | — |
| Model size (TFLite INT8) | — | — |

### Most-Confused Sign Pairs (Top 5)

| Pair | Confusion Rate |
|------|---------------|
| — | — |

---

## Lines of Code Breakdown

| Area | Lines |
|---|---|
| Backend (source) | 327 |
| Backend (tests) | 165 |
| Backend (training) | 0 |
| Frontend (src) | 132 |
| Docs & specs | 2362 |
| **Total** | ~2986 |

---

## Test Suite

### Summary

| Category | Count |
|---|---|
| Unit Tests | 5 |
| Integration Tests | 4 |
| Behavioural Tests | 0 |
| E2E Tests | 0 |
| Eval Tests | 0 |
| **Total** | 9 |

---

## Failing Tests

*(None — all 9 passing)*

---

## Milestones

| Milestone | Status |
|---|---|
| M0 — Setup | **Complete** |
| M1 — Landmarks | Not Started |
| M2 — Fingerspelling | Not Started |
| M3 — Text + TTS | Not Started |
| M4 — Word LSTM | Not Started |
| M5 — UX Polish | Not Started |
| M6 — Deploy + Evals | Not Started |
| Stretch A — Conversation | Not Started |
| Stretch B — Multi-Sign | Not Started |
| Stretch C — Multi-TTS | Not Started |

---

## Latency Budget (Actual)

| Stage | Budget | Actual |
|-------|--------|--------|
| MediaPipe extraction | ~30ms | — |
| WebSocket round-trip | ~50–100ms | — |
| Fingerspelling inference | <10ms | — |
| Word inference | <50ms | — |
| E2E (fingerspelling) | <200ms | — |
| E2E (word) | <200ms | — |
