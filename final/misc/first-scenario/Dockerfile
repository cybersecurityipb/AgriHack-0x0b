FROM python:3.11-slim

RUN apt-get update && apt-get install -y socat \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY Private/chall.py .
COPY Private/puzzles.txt .

RUN useradd -m player
USER player

EXPOSE 5000

CMD ["socat", "TCP-LISTEN:5000,reuseaddr,fork", "EXEC:python3 -u chall.py"]
