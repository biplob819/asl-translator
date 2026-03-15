# Migrating from SQLite to PostgreSQL

This guide walks through switching the ASL Translator backend from SQLite (default) to PostgreSQL.

---

## Why Migrate?

SQLite is great for development and single-user use. Move to PostgreSQL when you need:

- **Concurrent writes** — multiple users saving history/settings simultaneously
- **Production backups** — `pg_dump`, point-in-time recovery, replication
- **Cloud hosting** — Railway, Render, Supabase, Neon all offer managed Postgres

---

## Prerequisites

- Docker (if using the compose setup) **or** a PostgreSQL 15+ instance
- ~5 minutes

---

## Step 1: Add the async Postgres driver

Add `asyncpg` to `backend/requirements.txt`:

```
asyncpg>=0.30.0
```

Then reinstall:

```bash
cd backend
pip install asyncpg
```

> **Note:** `aiosqlite` can stay in requirements — it won't be loaded if the DATABASE_URL points to Postgres.

---

## Step 2: Change DATABASE_URL

In your `.env` (or Docker Compose environment), change:

```env
# Before (SQLite)
DATABASE_URL=sqlite+aiosqlite:///./asl.db

# After (PostgreSQL)
DATABASE_URL=postgresql+asyncpg://asl:changeme@localhost:5432/asl
```

The format is: `postgresql+asyncpg://<user>:<password>@<host>:<port>/<database>`

---

## Step 3: Add PostgreSQL to Docker Compose (optional)

If using Docker, add a `postgres` service to `docker-compose.yml`:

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
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U asl"]
      interval: 5s
      timeout: 3s
      retries: 5

  backend:
    # ... existing config ...
    environment:
      - DATABASE_URL=postgresql+asyncpg://asl:changeme@postgres:5432/asl
      - ALLOWED_ORIGINS=http://localhost:3000
      - APP_VERSION=1.0.0
    depends_on:
      postgres:
        condition: service_healthy
    # Remove the db-data volume (no longer needed for SQLite)

volumes:
  pg-data:
  # Remove db-data if no longer using SQLite
```

---

## Step 4: Run Alembic migrations

Alembic reads `DATABASE_URL` from `core/config.py` (which reads from env), so migrations work automatically:

```bash
cd backend
python -m alembic upgrade head
```

Or if using Docker, the backend container runs this automatically on startup (`CMD` in Dockerfile).

---

## Step 5: Verify

```bash
# Health check
curl http://localhost:8000/api/v1/health
# Expected: {"status":"ok","models_loaded":true,...}

# Test settings (should return 9 seeded defaults)
curl http://localhost:8000/api/v1/settings
```

---

## Migrating Existing Data (Optional)

If you have existing data in SQLite that you want to preserve:

```bash
# 1. Export from SQLite
sqlite3 backend/asl.db .dump > backup.sql

# 2. The dump is SQLite-flavoured SQL. For small datasets (settings + history),
#    it's easiest to just let the app re-seed defaults and re-create history.

# 3. For larger datasets, use pgloader:
pgloader backend/asl.db postgresql://asl:changeme@localhost:5432/asl
```

---

## Reverting

To switch back to SQLite, just change `DATABASE_URL` back:

```env
DATABASE_URL=sqlite+aiosqlite:///./asl.db
```

No code changes needed. The ORM models use portable types (`Text`, `REAL`, `Integer`) that work on both databases.

---

## Key Files

| File | Role |
|------|------|
| `backend/core/config.py` | Reads `DATABASE_URL` from env |
| `backend/core/database.py` | Creates SQLAlchemy async engine from URL |
| `backend/alembic/env.py` | Runs migrations using same URL |
| `backend/models_db/tables.py` | ORM models (portable types) |
