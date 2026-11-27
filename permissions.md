# ASL Translator — Permissions & Security Reference

> All browser permissions, data handling policies, and security boundaries documented here.
> Consult before implementing any feature that touches user data, browser APIs, or external services.

---

## 1. Browser Permissions Required

### Camera (Required)

| Aspect | Detail |
|--------|--------|
| API | `navigator.mediaDevices.getUserMedia({ video: true })` |
| When requested | On first page load or when navigating to `/practice` |
| Why needed | MediaPipe processes webcam frames to extract hand landmarks |
| User explanation | "Camera access is required for sign language recognition. Your video never leaves your device — only hand coordinates are sent to the server." |
| If denied | Show clear error: "Camera access is required. Click the camera icon in your browser's address bar to enable it." Disable recognition features. Settings and history still work. |
| Persistence | Browser remembers permission per origin. User can revoke in browser settings. |
| Revocation handling | Detect `MediaStreamTrack.onended` event → show "Camera disconnected" message |

### Audio Output (Implicit)

| Aspect | Detail |
|--------|--------|
| API | `window.speechSynthesis` (Web Speech API) |
| When used | When user clicks "Speak" or auto-speak triggers |
| Permission needed | None — TTS doesn't require permission |
| Notes | Some browsers require user gesture before first TTS call. Handle by requiring button click for first speak. |

### No Other Permissions Required

The app does NOT request or use:
- ❌ Microphone
- ❌ Location
- ❌ Notifications
- ❌ Clipboard (except explicit "Copy" button)
- ❌ Storage (beyond standard cookies/localStorage)
- ❌ Screen sharing
- ❌ Bluetooth / USB
- ❌ Payment APIs

---

## 2. Data Flow Security

### What Stays in the Browser (NEVER leaves)

| Data | Reason |
|------|--------|
| **Raw webcam video frames** | MediaPipe processes them locally via WASM. No frame, image, or pixel data is ever transmitted. |
| **User's face/appearance** | The camera sees the user but the app only extracts geometric coordinates. |
| **MediaPipe model weights** | Downloaded once from CDN, cached in browser. |
| **localStorage data** | First-visit flag, UI state. |

### What Is Sent to the Server

| Data | Format | Size | Frequency | Why |
|------|--------|------|-----------|-----|
| Hand landmarks | JSON array of 63 floats | ~1–2KB | 10 FPS | Classification requires server-side model |
| Holistic landmarks (M4) | JSON: 30 frames × 225 floats | ~27KB | Per sequence | Word recognition requires temporal sequences |
| Settings changes | JSON key-value | <1KB | On save | Persist preferences across sessions |
| Saved phrases | JSON text + metadata | <1KB | On save | Recognition history persistence |

### What Is NEVER Sent to the Server

- ❌ Video frames / images / pixels
- ❌ User's name, email, or identity
- ❌ Browser fingerprinting data
- ❌ IP-based geolocation
- ❌ Usage analytics / tracking
- ❌ Any personally identifiable information

### What the Server Stores

| Data | Storage | Retention | Encryption |
|------|---------|-----------|------------|
| Settings (preferences) | SQLite `settings` table | Until user changes them | Plain text (no sensitive data) |
| Recognition history | SQLite `recognition_history` table | Until user deletes | Plain text (just recognised signs) |

**No API keys are used or stored.** Unlike the Prototype Testing Tool, this app requires zero external API keys. All ML runs locally on the server.

---

## 3. Privacy Model

### Privacy-by-Design Principles

1. **Minimal data collection** — Only landmark coordinates, never video
2. **Local-first processing** — MediaPipe runs in-browser; only classification goes to server
3. **No user accounts** — No authentication, no identity data collected
4. **No tracking** — No analytics, no cookies beyond functionality, no third-party scripts
5. **User-controlled history** — User explicitly saves phrases; can delete anytime
6. **No external ML services**: no cloud ML APIs; recognition runs on owned infrastructure. One exception: when the speech language is not English, the recognised text (never video or landmarks) is sent to the free MyMemory translation API (api.mymemory.translated.net).

### GDPR / Privacy Compliance Notes

- No personal data collected → minimal GDPR exposure
- Landmark coordinates are **not** biometric data (they're geometric, not uniquely identifying)
- Settings are preferences, not personal data
- Recognition history is user-initiated save, user can delete
- No cross-device tracking

---

## 4. Network Security

### WebSocket Security

| Concern | Mitigation |
|---------|------------|
| Data in transit | Use WSS (WebSocket Secure) in production — encrypted via TLS |
| Message validation | All WebSocket messages validated via Pydantic schemas server-side |
| Malformed input | Returns error message, keeps connection alive — no crash |
| Dimensionality attacks | Reject arrays that aren't exactly 63 (fingerspelling) or 30×225 (word mode) |
| Rate limiting | Server processes at rate received; client caps at 10 FPS |
| Connection flooding | FastAPI handles via async — no thread exhaustion |
| Origin check | CORS configured; reject connections from unknown origins in production |

### REST API Security

| Concern | Mitigation |
|---------|------------|
| CORS | `ALLOWED_ORIGINS` env var; restrictive in production |
| Input validation | Pydantic v2 schemas on all endpoints |
| SQL injection | SQLAlchemy ORM — no raw SQL |
| Path traversal | No user input in file paths |
| Rate limiting | Not needed for MVP (single-user); add in production scale |

### Deployment Security

| Concern | Mitigation |
|---------|------------|
| HTTPS | Vercel (auto-HTTPS) + Railway (auto-HTTPS) |
| Secrets | `.env` file, never committed. Railway env vars for production. |
| Docker | No root user in container. Minimal base image. |
| Dependencies | Pin versions in requirements.txt. Regular `pip audit`. |

---

## 5. Content Security

### Model Integrity

| Concern | Mitigation |
|---------|------------|
| Model tampering | Models baked into Docker image at build time; not downloaded at runtime |
| Label map integrity | Label maps generated alongside model; version-controlled together |
| Model versioning | Model files tracked by commit hash in metrics.md |

### MediaPipe Model Source

| Concern | Mitigation |
|---------|------------|
| CDN trust | MediaPipe models loaded from `cdn.jsdelivr.net/npm/@mediapipe/` (Google-maintained, widely used) |
| Integrity | Models cached in browser after first load; IndexedDB caching in M6 |
| Fallback | If CDN unavailable, show "Unable to load hand tracking model" error |

---

## 6. Accessibility Permissions

### Screen Reader Support

| Concern | Implementation |
|---------|---------------|
| Recognised signs | ARIA live region announces new predictions |
| Mode changes | ARIA announcement on mode toggle |
| Error states | ARIA alert role for camera denial, connection loss |
| Navigation | All interactive elements have ARIA labels |

### Keyboard Navigation

| Action | Key |
|--------|-----|
| Navigate between controls | Tab / Shift+Tab |
| Activate buttons | Enter / Space |
| Mode toggle | Arrow keys when focused |
| Dismiss overlays | Escape |
| Speak text buffer | Ctrl+Enter (shortcut) |
| Clear text buffer | Ctrl+Backspace (shortcut) |

---

## 7. Permissions Checklist for New Features

Before implementing any feature that touches user data or browser APIs, verify:

- [ ] **Camera:** Does this feature need webcam access? (Only camera/ and recognition/ components should)
- [ ] **Network:** Does this feature send data to the server? (Only landmarks, settings, history)
- [ ] **Storage:** Does this feature store data? (Only in SQLite via API, or localStorage for UI state)
- [ ] **Privacy:** Could this feature leak user identity? (Must not — no PII ever)
- [ ] **Accessibility:** Is this feature keyboard-navigable and screen-reader friendly?
- [ ] **Error handling:** What happens if the permission/resource is unavailable?

---

## 8. Third-Party Dependencies

### Frontend

| Dependency | Purpose | Data Exposure | Trust Level |
|-----------|---------|---------------|-------------|
| `react-webcam` | Camera capture | Accesses camera; video stays in-browser | High (widely used, open source) |
| `@mediapipe/tasks-vision` | Hand landmark detection | Processes video in-browser; no external calls | High (Google-maintained) |
| Next.js | Framework | No data exposure | High (Vercel-maintained) |
| Tailwind CSS | Styling | No data exposure | High |

### Backend

| Dependency | Purpose | Data Exposure | Trust Level |
|-----------|---------|---------------|-------------|
| FastAPI | Web framework | Handles API requests | High |
| scikit-learn | RF classifier | Processes landmarks server-side | High |
| PyTorch + ONNX Runtime | LSTM classifier | Processes landmarks server-side | High (Meta/Microsoft-maintained) |
| SQLAlchemy | Database ORM | Manages settings + history | High |
| MyMemory API (`POST /api/v1/translate`) | Text translation for non-English speech | Sends recognised text to api.mymemory.translated.net; never video or landmarks | Medium (free public service) |

**Only translation makes an external network call.** With the speech language set to English, the app is fully self-contained once deployed.

---

*End of permissions document. Consult before implementing features that touch user data, browser APIs, or external services.*
