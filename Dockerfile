# ── Base image ────────────────────────────────────────────────────────────
FROM python:3.12-alpine

# ── Working directory ──────────────────────────────────────────────────────
WORKDIR /app

# ── Install OS-level deps needed by some Python packages ──────────────────
# (pg8000 is pure Python so no libpq needed; keep image minimal)
RUN apk add --no-cache gcc musl-dev libffi-dev

# ── Python dependencies ────────────────────────────────────────────────────
COPY requirements.txt .
RUN pip install --no-cache-dir --trusted-host pypi.python.org -r requirements.txt

# ── Copy application code ──────────────────────────────────────────────────
COPY app.py .

# ── Runtime configuration ──────────────────────────────────────────────────
ENV PORT=8080

# Use gunicorn in production (2 workers, 4 threads each)
# Switch to "python app.py" only for local debugging
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "2", "--threads", "4", "--timeout", "120", "app:app"]
