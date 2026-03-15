# ASL Translator — Lessons Learned

> **Live document** — Updated after every correction, bug, or pattern discovery.
> Claude must update this file whenever a mistake is caught or a better pattern is found.
> Review at the start of every session.

---

## How This Works

When something goes wrong or a better approach is discovered:
1. **Add the lesson** below in the correct category
2. **Include the pattern** (what went wrong or what to do instead)
3. **Include the rule** (a concrete, actionable instruction to prevent recurrence)
4. **Date it** so we can track when lessons were learned

This is NOT a changelog. This is a **pattern library of mistakes to avoid and practices to follow**.

---

## Category: ML Pipeline

### Normalisation Mismatch (Pre-emptive)
**Pattern:** Training pipeline normalises landmarks differently than live inference.
**What happens:** Model accuracy drops dramatically in production despite good training metrics.
**Rule:** The EXACT same normalisation function must be used in `backend/training/extract_landmarks.py` AND `backend/ml/normalisation.py`. If you change one, grep for all usages and update every instance. Write a test that feeds the same raw landmarks through both paths and asserts identical output.
**Date:** 2026-03-11 (from research — documented pre-emptively)

### Signer-Dependent Overfitting (Pre-emptive)
**Pattern:** Testing on signers seen during training gives inflated accuracy (99.8%) that drops 15–25 points on new signers.
**What happens:** Model seems perfect in eval, fails on real users.
**Rule:** ALWAYS use signer-independent splits. Never test on signers seen during training. If a dataset doesn't label signers, note this as a limitation. Track signer-dependent vs signer-independent accuracy separately.
**Date:** 2026-03-11 (from research)

### Label Map Drift (Pre-emptive)
**Pattern:** Model is retrained but label map isn't regenerated, causing index-to-sign mapping to break.
**What happens:** Model predicts index 5 which used to be "F" but is now "E" — silent wrong answers.
**Rule:** Label map MUST be regenerated every time the model is retrained. The training script must write the label map as its final step. Never manually edit label maps.
**Date:** 2026-03-11 (from common ML pitfalls)

---

## Category: MediaPipe / Browser

### (No lessons yet — will populate during M1)

---

## Category: WebSocket

### (No lessons yet — will populate during M2)

---

## Category: Frontend / TypeScript

### (No lessons yet — will populate during M0)

---

## Category: Backend / FastAPI

### (No lessons yet — will populate during M0)

---

## Category: Testing

### (No lessons yet — will populate during M0)

---

## Category: Deployment

### (No lessons yet — will populate during M6)

---

## Category: Process / Workflow

### Tick To-Do Immediately After Each Task
**Pattern:** To-do checkboxes were left unticked until end of milestone, making the live tracker stale.
**What happens:** `to-do.md` becomes unreliable as a progress indicator. User has to ask "what's actually done?"
**Rule:** After completing ANY task, immediately tick its checkbox in `to-do.md`. Update the Progress Summary table counts. Never batch checkbox updates.
**Date:** 2026-03-14

### Design System Lives in spec.md, Not a Separate File
**Pattern:** Design system was created as a standalone `design-system.md` file.
**What happens:** Fragmented documentation — developers check spec.md but miss design decisions in a separate file.
**Rule:** Keep the design system as Section 12 within `spec.md`. No separate design-system.md file.
**Date:** 2026-03-14

### No Separate Plan/Design Files — Merge Into Existing MDs
**Pattern:** Implementation plans and design docs created as new files in `docs/plans/`.
**What happens:** File proliferation. Design decisions split across spec.md, separate design doc, and implementation plan. Developer has to check 3+ places.
**Rule:** Merge all design decisions into `spec.md` (add a subsection). Put task-level execution steps into `to-do.md`. Never create standalone plan/design files. The implementation plan lives in the conversation context, not in a file.
**Date:** 2026-03-15

---

## Lesson Template

Copy this when adding a new lesson:

```
### [Short Title]
**Pattern:** [What happened or what you observed]
**What happens:** [The consequence if this isn't addressed]
**Rule:** [Concrete, actionable instruction to prevent recurrence]
**Date:** [YYYY-MM-DD]
```

---

## Review Checklist (Start of Each Session)

Before starting work, scan these sections:
- [ ] ML Pipeline — any normalisation or training lessons?
- [ ] MediaPipe / Browser — any browser-specific gotchas?
- [ ] WebSocket — any connection or protocol lessons?
- [ ] Frontend — any TypeScript or component lessons?
- [ ] Backend — any FastAPI or SQLAlchemy lessons?
- [ ] Testing — any test structure or mock lessons?
- [ ] Process — any workflow or planning lessons?
