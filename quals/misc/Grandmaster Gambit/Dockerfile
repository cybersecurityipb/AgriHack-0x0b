FROM python:3.12-slim

RUN useradd --create-home --uid 10001 chessvault
WORKDIR /app

COPY src/backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY src/backend /app/backend
COPY src/frontend /app/frontend

ENV PORT=5000
ENV PYTHONUNBUFFERED=1

USER chessvault
EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD python -c "import urllib.request,os; urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT','5000') + '/healthz', timeout=2)" || exit 1

WORKDIR /app/backend
CMD ["sh", "-c", "gunicorn -w 2 -b 0.0.0.0:${PORT:-5000} app:app"]
