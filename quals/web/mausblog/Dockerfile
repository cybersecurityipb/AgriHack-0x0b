FROM node:22-slim

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

ENV HOST=0.0.0.0 \
    PORT=3200
EXPOSE 3200

USER node
CMD ["node", "server.js"]
