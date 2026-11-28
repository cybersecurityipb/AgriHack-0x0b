FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public
ENV NODE_ENV=production PORT=32619
EXPOSE 32619
USER node
CMD ["node", "src/server.js"]
