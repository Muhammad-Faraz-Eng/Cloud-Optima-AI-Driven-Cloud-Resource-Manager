FROM python:3.12-slim

WORKDIR /app

# Only install minimal runtime dependencies if needed.
# Add CA certificates to avoid SSL issues and libpq runtime for psycopg2-binary.
RUN apt-get update && apt-get install -y \
    ca-certificates \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
# Upgrade pip for more robust networking and retry behavior
RUN python -m pip install --upgrade pip
# Install Python dependencies with extended timeout and pinned index
RUN pip install --no-cache-dir --default-timeout=1000 --retries 5 \
    -i https://pypi.org/simple \
    --trusted-host pypi.org \
    --trusted-host files.pythonhosted.org \
    -r requirements.txt

COPY . .

ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1

CMD ["python", "web_app.py"]
