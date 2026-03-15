FROM python:3.11-slim

WORKDIR /app

# Install runtime deps only (no torch — saves ~2GB)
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

# Copy ML models (baked into image by default)
COPY models/ models/

# Create data directory for SQLite persistence
RUN mkdir -p /data

EXPOSE 8000

# Run migrations then start server
CMD ["sh", "-c", "python -m alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port 8000"]
