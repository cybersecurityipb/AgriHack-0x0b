FROM python:3.11-slim

WORKDIR /app

COPY src/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/app ./app
COPY src/assets/transkrip_gibranto_A.xlsx ./assets/transkrip_gibranto_A.xlsx

ENV DATA_DIR=/app/data \
    RUNTIME_DIR=/app/runtime \
    TRANSCRIPT_PATH=/app/assets/transkrip_gibranto_A.xlsx \
    COOKIE_SECURE=false

RUN useradd --create-home --uid 10001 portal \
    && mkdir -p /app/data /app/runtime \
    && chown -R portal:portal /app

USER portal
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]