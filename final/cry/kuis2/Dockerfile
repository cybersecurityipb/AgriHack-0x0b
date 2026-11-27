FROM python:3.12-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends socat \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -s /usr/sbin/nologin ctf

WORKDIR /app
COPY src/server.py /app/server.py
RUN chown -R root:root /app && chmod 755 /app && chmod 644 /app/server.py

USER ctf
EXPOSE 1337

CMD ["socat", "-t1", "TCP-LISTEN:1337,reuseaddr,fork", "EXEC:python3 -u /app/server.py"]
