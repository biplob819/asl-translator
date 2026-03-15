# Migrating Model Storage to S3 or Cloudflare R2

This guide walks through moving ML model files from baked-in Docker images to S3-compatible object storage.

---

## Why Migrate?

By default, models are baked into the Docker image via `COPY models/ models/`. Move to object storage when you need:

- **Independent model versioning** — update models without rebuilding the Docker image
- **CI/CD pipelines** — training pipeline uploads new model, backend downloads at startup
- **Smaller Docker images** — no binary blobs in the image layer

---

## Current Model Loading

Models are loaded once at startup via `backend/main.py` lifespan. Paths come from env vars in `backend/core/config.py`:

| Env Var | Default | File Size |
|---------|---------|-----------|
| `FINGERSPELLING_MODEL_PATH` | `models/fingerspelling_rf.joblib` | ~3 MB |
| `WORD_MODEL_PATH` | `models/word_lstm.onnx` | ~115 KB |
| (derived) | `models/word_norm_stats.npz` | ~2 KB |
| `FINGERSPELLING_LABEL_MAP_PATH` | `ml/label_maps/fingerspelling_label_map.json` | ~1 KB |
| `WORD_LABEL_MAP_PATH` | `ml/label_maps/word_label_map.json` | ~5 KB |

The classifiers (`ml/classifier.py`, `ml/word_classifier.py`) load from local file paths. The simplest migration keeps this interface and downloads files to local disk before the server starts.

---

## Recommended Approach: Download at Startup

Add a `download_models.py` script that pulls from S3/R2 to a local directory before `uvicorn` starts. No changes needed to the classifier code.

### Step 1: Install boto3

Add to `backend/requirements.txt`:

```
boto3>=1.35.0
```

### Step 2: Create the download script

Create `backend/scripts/download_models.py`:

```python
"""Download ML models from S3/R2 to local disk."""
import os
import boto3
from pathlib import Path

BUCKET = os.environ.get("MODEL_BUCKET", "")
ENDPOINT = os.environ.get("S3_ENDPOINT", "")  # Required for R2
MODELS_DIR = Path(os.environ.get("MODELS_DIR", "/app/models"))
LABEL_MAPS_DIR = Path(os.environ.get("LABEL_MAPS_DIR", "/app/ml/label_maps"))

FILES = [
    ("models/fingerspelling_rf.joblib", MODELS_DIR / "fingerspelling_rf.joblib"),
    ("models/word_lstm.onnx", MODELS_DIR / "word_lstm.onnx"),
    ("models/word_norm_stats.npz", MODELS_DIR / "word_norm_stats.npz"),
    ("label_maps/fingerspelling_label_map.json", LABEL_MAPS_DIR / "fingerspelling_label_map.json"),
    ("label_maps/word_label_map.json", LABEL_MAPS_DIR / "word_label_map.json"),
]


def download() -> None:
    if not BUCKET:
        print("MODEL_BUCKET not set — skipping download, using local files")
        return

    client_kwargs = {}
    if ENDPOINT:
        client_kwargs["endpoint_url"] = ENDPOINT

    s3 = boto3.client("s3", **client_kwargs)

    for s3_key, local_path in FILES:
        local_path.parent.mkdir(parents=True, exist_ok=True)
        if local_path.exists():
            print(f"  skip (exists): {local_path}")
            continue
        print(f"  downloading: s3://{BUCKET}/{s3_key} → {local_path}")
        s3.download_file(BUCKET, s3_key, str(local_path))

    print("Model download complete.")


if __name__ == "__main__":
    download()
```

### Step 3: Update the Dockerfile CMD

```dockerfile
# Replace the existing CMD with:
CMD ["sh", "-c", "python scripts/download_models.py && python -m alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port 8000"]
```

And remove the `COPY models/ models/` line (models now come from S3).

### Step 4: Add env vars

Add to your `.env` or Docker Compose environment:

```env
# S3 / R2 Model Storage
MODEL_BUCKET=asl-models
S3_ENDPOINT=                          # Leave empty for AWS S3
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_DEFAULT_REGION=us-east-1          # Ignored by R2
```

### Step 5: Upload models to your bucket

```bash
# AWS S3
aws s3 cp backend/models/fingerspelling_rf.joblib s3://asl-models/models/
aws s3 cp backend/models/word_lstm.onnx s3://asl-models/models/
aws s3 cp backend/models/word_norm_stats.npz s3://asl-models/models/
aws s3 cp backend/ml/label_maps/fingerspelling_label_map.json s3://asl-models/label_maps/
aws s3 cp backend/ml/label_maps/word_label_map.json s3://asl-models/label_maps/

# Cloudflare R2 (same commands, just set the endpoint)
aws s3 cp backend/models/fingerspelling_rf.joblib s3://asl-models/models/ \
  --endpoint-url https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

---

## Cloudflare R2 Specifics

R2 is S3-compatible. The only difference is setting the endpoint:

```env
S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

- **No egress fees** — R2's main advantage over S3
- **Create bucket** via Cloudflare dashboard → R2 → Create Bucket
- **Create API token** → R2 → Manage R2 API Tokens → Create API Token (Object Read & Write)
- Use the token's Access Key ID and Secret Access Key as `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`

---

## Alternative: Docker Volume Mount

If you don't want S3/R2 but still want models outside the image:

```yaml
# docker-compose.yml
services:
  backend:
    volumes:
      - ./backend/models:/app/models:ro
      - ./backend/ml/label_maps:/app/ml/label_maps:ro
```

This mounts host files directly — no download script needed, no S3 credentials. Good for local dev or CI where models are built as artifacts.

---

## Key Files

| File | Role |
|------|------|
| `backend/core/config.py` | Model path env vars |
| `backend/ml/classifier.py` | `FingerspellingClassifier.load()` — reads from local path |
| `backend/ml/word_classifier.py` | `WordClassifier.load()` — reads from local path |
| `backend/main.py` | Lifespan loads models at startup |
| `backend/Dockerfile` | `COPY models/` line to remove |
