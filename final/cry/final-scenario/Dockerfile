FROM python:3.11-slim

RUN apt-get update && apt-get install -y socat \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir pycryptodome

WORKDIR /app

COPY Private/chall.py .

RUN useradd -m player
USER player

EXPOSE 5000

CMD ["socat", "TCP-LISTEN:5000,reuseaddr,fork", "EXEC:python3 -u chall.py"]
