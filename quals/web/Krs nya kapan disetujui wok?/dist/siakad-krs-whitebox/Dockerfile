FROM node:22.14.0-alpine3.21 AS deps

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22.14.0-alpine3.21

RUN addgroup -S -g 10001 siakad \
    && adduser  -S -D -H -u 10001 -G siakad -s /sbin/nologin siakad

ENV NODE_ENV=production

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json server.js ./
COPY src ./src
COPY public ./public

RUN mkdir -p /app/data \
    && chown -R root:root /app \
    && chmod -R 0555 /app \
    && chown siakad:siakad /app/data \
    && chmod 0700 /app/data

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 0555 /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

USER 10001:10001

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
    CMD node -e "const port=process.env.PORT||3000; fetch('http://127.0.0.1:'+port+'/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

# Materialize the challenge flag before Node starts, without retaining it in
# the application process environment.
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["sh", "-c", "node src/seed.js && exec node server.js"]