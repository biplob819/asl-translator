# ASL Translator — Index

> Central navigation hub. All project files and references.

---

## Core Documents

| File | Purpose | Status |
|------|---------|--------|
| [spec.md](spec.md) | Full specification: architecture, APIs, ML pipeline, design system | Active |
| [features.md](features.md) | 28 features (F1-F28) with user stories, acceptance criteria | Active |
| [to-do.md](to-do.md) | Live milestone checklist (117 tasks) with dependency graph | Active |
| [CLAUDE.md](CLAUDE.md) | Rules and conventions for Claude Code agent | Active |
| [lessons.md](lessons.md) | Live learning document — patterns, anti-patterns, corrections | Active |
| [permissions.md](permissions.md) | Browser permissions, security, privacy reference | Active |
| [manual-testing.md](manual-testing.md) | Step-by-step real-device testing guide | Active |
| [metrics.md](metrics.md) | Live project metrics dashboard | Active |

---

## Quick Links by Topic

### Architecture
- [System Architecture](spec.md#4-system-architecture) — Three-tier diagram
- [Latency Budget](spec.md#43-latency-budget) — End-to-end timing breakdown
- [Directory Structure](spec.md#13-directory-structure) — Full file tree

### ML Pipeline
- [Model Inventory](spec.md#81-model-inventory) — RF + LSTM specs
- [Fingerspelling Pipeline](spec.md#82-fingerspelling-pipeline) — Dataset → training → export
- [Word Recognition Pipeline](spec.md#83-word-recognition-pipeline) — PopSign → LSTM → ONNX
- [Landmark Normalisation](spec.md#84-landmark-normalisation) — The most impactful preprocessing step
- [Mode Switching](spec.md#85-mode-switching) — Why two models, not one

### MediaPipe
- [Browser Setup](spec.md#9-mediapipe-integration) — HandLandmarker init
- [Extraction Loop](spec.md#92-landmark-extraction-loop) — FPS, send logic
- [Visualisation](spec.md#93-landmark-visualisation) — Colour scheme, connections

### Data & API
- [Data Models](spec.md#5-data-models) — settings + recognition_history tables
- [WebSocket Protocol](spec.md#6-api-specification) — Fingerspelling + word endpoints
- [Settings API](spec.md#62-settings) — GET/PUT preferences
- [History API](spec.md#63-recognition-history) — CRUD for saved phrases
- [Eval API](spec.md#64-eval) — Metrics, confusion matrix, latency

### Evals
- [Eval Methods](spec.md#15-eval-specification) — Accuracy, confusion, latency
- [Targets](spec.md#152-targets) — Per-model accuracy and latency goals

### Design
- [Design System](spec.md#12-design-system) — Notion-style B&W, colours, typography
- [User Personas](spec.md#2-user-personas) — Leo, Casey, Dana
- [UX Polish & Accessibility](spec.md#115-ux-polish-accessibility--onboarding-m5) — Hand guide, lighting, onboarding, history, ARIA

### Deployment
- [Deployment Architecture](spec.md#16-deployment--infrastructure) — Vercel + Railway
- [Environment Variables](spec.md#163-environment-variables) — .env.example

### Security & Permissions
- [Permissions Reference](permissions.md) — Camera, audio, browser APIs
- [Privacy Model](permissions.md#3-privacy-model) — What data goes where

---

## Milestone Navigation

| Milestone | To-Do | Features | Spec Sections |
|-----------|-------|----------|---------------|
| M0 — Setup | [to-do](to-do.md#m0--project-setup) | F1, F2 | Tech Stack, Directory |
| M1 — Landmarks | [to-do](to-do.md#m1--webcam--mediapipe-landmark-visualisation) | F3, F4, F5 | MediaPipe, Normalisation |
| M2 — Fingerspelling | [to-do](to-do.md#m2--static-fingerspelling-recognition-az) | F6–F9 | ML Pipeline, WebSocket |
| M3 — Text + TTS | [to-do](to-do.md#m3--text-accumulation-editing-and-tts) | F10–F13 | Speech Output, Settings |
| M4 — Word LSTM | [to-do](to-do.md#m4--dynamic-wordphrase-recognition-lstm) | F14–F16 | LSTM Pipeline, Mode Switching |
| M5 — UX Polish | [to-do](to-do.md#m5--ux-polish-accessibility-and-robustness) | F17–F21 | §11.5 UX Polish, Design System |
| M6 — Deploy | [to-do](to-do.md#m6--deployment-and-performance) | F22–F25 | Deployment, Evals |
| Stretch A | [to-do](to-do.md#stretch-goal-a--conversation-mode) | F26 | — |
| Stretch B | [to-do](to-do.md#stretch-goal-b--multi-language-sign-support) | F27 | — |
| Stretch C | [to-do](to-do.md#stretch-goal-c--multi-lingual-tts) | F28 | — |

---

## File Legend

```
spec.md               — Source of truth. Architecture, APIs, ML, evals, deployment.
features.md            — REFERENCE for user stories + acceptance criteria (F1-F28).
to-do.md               — LIVE CHECKLIST. 106 tasks across 7 milestones + 3 stretch.
index.md               — NAVIGATE with this. Find anything fast.
CLAUDE.md              — RULES for the AI agent. Don't violate.
lessons.md             — LIVE LEARNING. Patterns, corrections, anti-patterns.
permissions.md         — SECURITY. Browser permissions, privacy, data handling.
manual-testing.md      — TESTING. Step-by-step real-device guide.
metrics.md             — DASHBOARD. Tests, lines, accuracy — updated every push.
```
