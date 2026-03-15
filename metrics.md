# ASL Translator — Project Metrics (Live Dashboard)

> **Auto-updated after every push.** See CLAUDE.md: "Update metrics after every push."
>
> Last updated: **2026-03-15** (M5 in progress)

---

## Headlines

| Metric | Value |
|---|---|
| **Lines of Code** | ~4,679 (backend 798 + tests 694 + training 822 + frontend 2,365) |
| **Tests Collected** | 41 |
| **Tests Passing** | 41 |
| **Tests Failing** | 0 |
| **Test Errors** | 0 |
| **Features Built** | 21 / 28 (F1–F21) |
| **Milestones Complete** | 5 / 7 (M0–M4, M5 in progress) |
| **TypeScript Errors** | 0 |

---

## ML Model Metrics

### Fingerspelling (Random Forest)

| Metric | Target | Actual |
|--------|--------|--------|
| Overall accuracy | ≥ 95% | 98.0% |
| Golden set accuracy | — | 99.6% |
| 5-fold CV | — | 98.01% ± 0.28% |
| Worst-class accuracy | ≥ 80% | — |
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
| Backend (source) | 798 |
| Backend (tests) | 694 |
| Backend (training) | 822 |
| Frontend (src) | 2,365 |
| Docs & specs | ~2,500 |
| **Total** | ~7,179 |

---

## Test Suite

### Summary

| Category | Count |
|---|---|
| Unit Tests | 13 |
| Integration Tests | 10 |
| Behavioural Tests | 12 |
| E2E Tests | 0 |
| Eval Tests | 6 |
| **Total** | 41 |

---

## Failing Tests

*(None — all 41 passing)*

---

## Milestones

| Milestone | Status |
|---|---|
| M0 — Setup | **Complete** |
| M1 — Landmarks | **Complete** |
| M2 — Fingerspelling | **Complete** |
| M3 — Text + TTS | **Complete** |
| M4 — Word LSTM | **Complete** |
| M5 — UX Polish | **In Progress** |
| M6 — Deploy + Evals | Blocked by M5 |
| Stretch A — Conversation | Not Started |
| Stretch B — Multi-Sign | Not Started |
| Stretch C — Multi-TTS | Not Started |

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
