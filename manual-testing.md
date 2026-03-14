# ASL Translator — Manual Testing Guide

> Step-by-step guide to test all user flows with a real webcam.

---

## Requirements

| Item | Detail |
|------|--------|
| **Webcam** | Built-in or USB webcam (720p+ recommended) |
| **Browser** | Chrome 90+ (recommended), Firefox 90+, Edge 90+ |
| **Lighting** | Well-lit room, face the light source (avoid backlight) |
| **Background** | Plain background preferred (improves MediaPipe accuracy) |
| **No API keys needed** | Everything runs locally — no external service accounts |

---

## Setup (Do This First)

1. Clone the repo and install dependencies:
   ```bash
   # Backend
   cd backend && python -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   alembic upgrade head

   # Frontend
   cd frontend && npm install
   ```

2. Start both servers:
   ```bash
   # Terminal 1 — Backend
   cd backend && uvicorn main:app --host 127.0.0.1 --port 8000

   # Terminal 2 — Frontend
   cd frontend && npm run dev
   ```

3. Open `http://localhost:3000` in Chrome

---

## Flow A: First-Time Experience (M0 + M1)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open the app | Welcome/onboarding overlay appears (M5) or landing page |
| 2 | Browser requests camera permission | Clear dialog explaining why |
| 3 | Grant camera | Live webcam feed appears |
| 4 | Hold hand in front of camera | 21 coloured dots appear tracking hand landmarks |
| 5 | Move hand around | Dots follow hand movements smoothly at 20+ FPS |
| 6 | Remove hand from frame | "No hand detected" message appears |
| 7 | Return hand | Dots reappear immediately |

**What to verify:** Landmark colours match spec (thumb=red, index=orange, middle=yellow, ring=green, pinky=blue). Connections drawn between adjacent landmarks.

---

## Flow B: Fingerspelling Practice (M2 + M3)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to `/practice` | Fingerspelling mode active |
| 2 | Sign ASL letter "A" (fist with thumb to side) | "A" appears as current prediction with confidence % |
| 3 | Hold "A" steadily for ~1.5 seconds | Progress ring fills → "A" committed to text buffer |
| 4 | Sign "S" → hold | "S" committed, buffer shows "AS" |
| 5 | Sign "L" → hold | Buffer shows "ASL" |
| 6 | Sign space gesture (open palm) → hold | Space inserted, buffer shows "ASL " |
| 7 | Click "Speak" button | Browser speaks "ASL" aloud |
| 8 | Sign delete gesture → hold | Last character removed |
| 9 | Click "Clear All" | Text buffer emptied |
| 10 | Click "Save Phrase" | Phrase saved to history |

**What to verify:** Hold-to-confirm prevents accidental letters. Progress ring resets if hand changes. Confidence meter shows green/amber/red correctly.

---

## Flow C: Word Recognition (M4)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Toggle to "Word" mode on `/practice` page | Word mode activated, PoseLandmarker initialises |
| 2 | Sign "hello" (wave) | Recording indicator (pulsing dot) appears during frame collection |
| 3 | Complete the sign | "hello" appears with confidence: "hello (87%)" |
| 4 | If auto-speak enabled | Browser speaks "hello" |
| 5 | Sign "thank you" | "thank you" predicted and displayed |
| 6 | Check transcript | Growing text: "hello thank you" |

**What to verify:** Recording indicator visible during 30-frame collection. Mode toggle switches WebSocket endpoints correctly.

---

## Flow D: Settings (M3)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to `/settings` | All settings displayed with current values |
| 2 | Lower confidence threshold to 0.7 | More predictions shown (including uncertain ones) |
| 3 | Increase hold frames to 25 | Letters take longer to commit |
| 4 | Change TTS voice | Speak uses new voice |
| 5 | Disable auto-speak | Words no longer auto-spoken |
| 6 | Disable landmark overlay | Dots disappear from video |
| 7 | Click "Reset to Defaults" | All settings return to defaults |
| 8 | Refresh page | Settings persist (loaded from server) |

---

## Flow E: History (M5)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Fingerspell a word and save it | Appears in `/history` |
| 2 | Navigate to `/history` | List of saved phrases with metadata |
| 3 | Click "Speak" on a phrase | Browser speaks that phrase |
| 4 | Click "Delete" on a phrase | Phrase removed after confirmation |
| 5 | Click "Clear All" | All history cleared |

---

## Flow F: Error States (M5)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Deny camera permission | Clear error message with instructions to re-enable |
| 2 | Stop backend server | "Connection lost — reconnecting..." indicator |
| 3 | Restart backend | Auto-reconnects, recognition resumes |
| 4 | Cover camera (dark) | "Low lighting detected" amber warning |
| 5 | Uncover camera | Warning disappears |

---

## Recommended Testing Order

```
1. Setup      → Start both servers
2. Camera     → Grant permission, verify landmark overlay (M1)
3. Fingerspell → Sign A-S-L, verify letters accumulate (M2 + M3)
4. TTS        → Speak the accumulated text (M3)
5. Settings   → Adjust threshold, hold frames, voice (M3)
6. Word Mode  → Sign "hello", "thank you" (M4)
7. History    → Save and manage phrases (M5)
8. Errors     → Test camera denial, disconnect, low light (M5)
9. Deployment → Verify on public URL (M6)
```

---

## ASL Letter Reference (for Testing)

| Letter | Hand Shape |
|--------|-----------|
| A | Fist with thumb to the side |
| B | Flat hand, fingers together, thumb across palm |
| C | Curved hand (like holding a ball) |
| D | Index up, other fingers touching thumb |
| E | Fingertips curled to touch palm |
| H | Index + middle extended sideways |
| L | L-shape: thumb + index extended |
| O | All fingers touching thumb (O shape) |
| Y | Thumb + pinky extended (hang loose) |
| Space | Open palm, fingers spread |

For the full ASL alphabet reference, search "ASL alphabet chart" online.

---

## Performance Checks

| Metric | Target | How to Check |
|--------|--------|-------------|
| Landmark FPS | 20+ | Check StatusBar component or browser dev tools |
| Fingerspelling latency | < 200ms | Time from sign to letter appearing |
| Word latency | < 200ms | Time from sign completion to word appearing |
| WebSocket reconnect | < 5s | Kill and restart backend, observe reconnection |
