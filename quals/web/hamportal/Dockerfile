FROM node:22-slim

# Chromium for the admin bot (puppeteer-core drives it via CHROME_PATH).
# Sandbox stays enabled (no --no-sandbox in bot.js); run this container with
# --cap-add=SYS_ADMIN so Chromium's own sandbox can set up user namespaces.
RUN apt-get update && apt-get install -y --no-install-recommends chromium \
  && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

ENV HOST=0.0.0.0 \
    PORT=3000
EXPOSE 3000

USER node
CMD ["node", "server.js"]
