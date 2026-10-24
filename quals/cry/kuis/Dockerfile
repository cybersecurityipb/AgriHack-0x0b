FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends socat \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -r -u 10001 -s /usr/sbin/nologin ctf

WORKDIR /app
COPY src/ /app/
RUN chmod 555 /app && chmod 444 /app/*.py

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

USER ctf
EXPOSE 5000

# Satu proses server.py per koneksi; stderr (traceback) ke docker logs, bukan ke peserta
CMD ["socat", "TCP-LISTEN:5000,reuseaddr,fork,max-children=100", "EXEC:python3 -u /app/server.py"]