# Docker + Migration Guides Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Dockerize the full app so anyone can `docker compose up` locally, and provide migration guides for Postgres and S3/R2.

**Architecture:** Two-service Docker Compose (backend Python 3.11-slim, frontend Node 22-alpine). SQLite by default with named volume. Models baked into backend image. Split requirements into runtime vs training. Migration guides as standalone docs.

**Tech Stack:** Docker, Docker Compose, Python 3.11, Node 22, SQLite (default), asyncpg (Postgres guide)

---

## Task 1: Split requirements.txt into runtime vs training

**Files:**
- Modify: `backend/requirements.txt`
- Create: `backend/requirements-train.txt`

**Why:** `torch` is ~2GB. Inference only needs `onnxruntime`, `scikit-learn`, `joblib`. The Docker image should only install runtime deps.

**Step 1: Create `backend/requirements-train.txt`**

Move training-only deps to a separate file:

```txt
# Training dependencies (not needed for inference/production)
-r requirements.txt
torch>=2.10.0
onnx>=1.20.0
onnxscript>=0.6.0
```

**Step 2: Trim `backend/requirements.txt` to runtime-only**

```txt
fastapi>=0.115.0
uvicorn[standard]>=0.32.0
sqlalchemy[asyncio]>=2.0.0
aiosqlite>=0.20.0
pydantic>=2.0.0
pydantic-settings>=2.0.0
python-dotenv>=1.0.0
alembic>=1.14.0
scikit-learn>=1.5.0
joblib>=1.4.0
numpy>=1.26.0
onnxruntime>=1.24.0
httpx>=0.27.0
pytest>=8.0.0
pytest-asyncio>=0.24.0
```

**Step 3: Verify existing tests still pass**

Run: `cd backend && python -m pytest tests/ -v`
Expected: 41/41 passing (no imports of torch/onnx/onnxscript at runtime)

**Step 4: Commit**

```bash
git add backend/requirements.txt backend/requirements-train.txt
git commit -m "chore: split requirements into runtime + training"
```

---

## Task 2: Fix .env.example (stale model path)

**Files:**
- Modify: `.env.example`

**Step 1: Update `.env.example`**

```env
# ── Backend ──────────────────────────────────────
DATABASE_URL=sqlite+aiosqlite:///./asl.db
ALLOWED_ORIGINS=http://localhost:3000
APP_VERSION=1.0.0

# Model paths (absolute or relative to backend/)
FINGERSPELLING_MODEL_PATH=models/fingerspelling_rf.joblib
WORD_MODEL_PATH=models/word_lstm.onnx
FINGERSPELLING_LABEL_MAP_PATH=ml/label_maps/fingerspelling_label_map.json
WORD_LABEL_MAP_PATH=ml/label_maps/word_label_map.json

# ── Frontend ─────────────────────────────────────
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

Key fix: `word_lstm.tflite` → `word_lstm.onnx`

**Step 2: Commit**

```bash
git add .env.example
git commit -m "fix: correct stale model path in .env.example (tflite → onnx)"
```

---

## Task 3: Create backend Dockerfile

**Files:**
- Create: `backend/Dockerfile`

**Step 1: Write `backend/Dockerfile`**

```dockerfile
FROM python:3.11-slim AS base

WORKDIR /app

# Install runtime deps only (no torch)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY core/ core/
COPY api/ api/
COPY ml/ ml/
COPY models_db/ models_db/
COPY services/ services/
COPY alembic/ alembic/
COPY alembic.ini .
COPY main.py .

# Copy ML models + label maps (baked into image)
COPY models/ models/

# Create data directory for SQLite
RUN mkdir -p /data

EXPOSE 8000

# Run Alembic migrations then start uvicorn
CMD ["sh", "-c", "python -m alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port 8000"]
```

**Step 2: Build and verify**

Run: `cd backend && docker build -t asl-backend .`
Expected: Builds successfully, image ~500MB (not 2.5GB+)

**Step 3: Commit**

```bash
git add backend/Dockerfile
git commit -m "feat: add backend Dockerfile (runtime-only, models baked in)"
```

---

## Task 4: Create frontend Dockerfile

**Files:**
- Create: `frontend/Dockerfile`

**Step 1: Write `frontend/Dockerfile`**

Multi-stage build for smaller image:

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env vars (overridable via docker-compose)
ARG NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
ARG NEXT_PUBLIC_WS_URL=ws://localhost:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL

RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy built output
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 3000
CMD ["node", "server.js"]
```

**Step 2: Update `frontend/next.config.ts` for standalone output**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
};

export default nextConfig;
```

**Step 3: Build and verify**

Run: `cd frontend && docker build -t asl-frontend .`
Expected: Builds successfully, image ~200MB

**Step 4: Commit**

```bash
git add frontend/Dockerfile frontend/next.config.ts
git commit -m "feat: add frontend Dockerfile (multi-stage, standalone output)"
```

---

## Task 5: Create docker-compose.yml

**Files:**
- Create: `docker-compose.yml` (project root)

**Step 1: Write `docker-compose.yml`**

```yaml
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=sqlite+aiosqlite:////data/asl.db
      - ALLOWED_ORIGINS=http://localhost:3000
      - APP_VERSION=1.0.0
    volumes:
      - db-data:/data
      # Uncomment to mount models from host (power users):
      # - ./backend/models:/app/models:ro
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/v1/health')"]
      interval: 10s
      timeout: 5s
      retries: 3

  frontend:
    build:
      context: ./frontend
      args:
        NEXT_PUBLIC_API_URL: http://localhost:8000/api/v1
        NEXT_PUBLIC_WS_URL: ws://localhost:8000
    ports:
      - "3000:3000"
    depends_on:
      backend:
        condition: service_healthy

volumes:
  db-data:
```

**Step 2: Add `.dockerignore` files**

Create `backend/.dockerignore`:
```
__pycache__/
*.pyc
.venv/
venv/
training/
tests/
evals/
asl.db
.env
.pytest_cache/
```

Create `frontend/.dockerignore`:
```
node_modules/
.next/
.env.local
.env
```

**Step 3: Test full stack**

Run: `docker compose up --build`
Expected: Both services start, backend health OK at :8000/api/v1/health, frontend loads at :3000

**Step 4: Commit**

```bash
git add docker-compose.yml backend/.dockerignore frontend/.dockerignore
git commit -m "feat: add docker-compose for local one-command startup"
```

---

## Task 6: Write Postgres migration guide

**Files:**
- Create: `docs/migrate-to-postgres.md`

**Step 1: Write the guide**

Cover:
1. Why migrate (concurrent writes, production scale, backups)
2. Add `asyncpg` to `backend/requirements.txt`
3. Change `DATABASE_URL` env var to `postgresql+asyncpg://user:pass@host:5432/asl`
4. Add Postgres service to `docker-compose.yml` (provide the exact YAML block)
5. Run `alembic upgrade head` against Postgres
6. Data migration from SQLite (optional — `sqlite3` dump + `psql` import)
7. Verify with health check

Include the exact docker-compose override snippet:
```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: asl
      POSTGRES_USER: asl
      POSTGRES_PASSWORD: changeme
    volumes:
      - pg-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    environment:
      - DATABASE_URL=postgresql+asyncpg://asl:changeme@postgres:5432/asl
    depends_on:
      - postgres

volumes:
  pg-data:
```

**Step 2: Commit**

```bash
git add docs/migrate-to-postgres.md
git commit -m "docs: add Postgres migration guide"
```

---

## Task 7: Write S3/R2 migration guide

**Files:**
- Create: `docs/migrate-to-s3-r2.md`

**Step 1: Write the guide**

Cover:
1. Why move models to object storage (CI/CD, no bake-in, version models independently)
2. Current model loading: `core/config.py` paths → `ml/classifier.py` + `ml/word_classifier.py`
3. Option A: Pre-download at startup (add a `download_models.py` script that pulls from S3/R2 to local `/models` dir before server starts — simplest, no code changes to classifiers)
4. Option B: Docker volume mount from CI artifact
5. Env vars to add: `MODEL_STORAGE=local|s3`, `S3_BUCKET`, `S3_ENDPOINT` (for R2 compatibility), `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
6. R2-specific: Cloudflare R2 is S3-compatible, just set `S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com`
7. Dockerfile change: remove `COPY models/` line, add download step to CMD
8. Model files to manage: `fingerspelling_rf.joblib` (~3MB), `word_lstm.onnx` (~115KB), `word_norm_stats.npz`, `word_label_map.json`, `fingerspelling_label_map.json`

**Step 2: Commit**

```bash
git add docs/migrate-to-s3-r2.md
git commit -m "docs: add S3/R2 model storage migration guide"
```

---

## Task 8: Update to-do.md and verify

**Files:**
- Modify: `to-do.md`

**Step 1: Tick completed M6 items in to-do.md**

Tick: Dockerfile, CORS + WebSocket URL configuration. Leave deployment items (Vercel, Railway, public URL) unticked — those are cloud-specific.

**Step 2: Run full test suite one final time**

Run: `cd backend && python -m pytest tests/ -v`
Expected: 41/41 passing

**Step 3: Final commit**

```bash
git add to-do.md
git commit -m "M6 partial: Docker + migration guides complete"
```
