# Stage 1: Build static Expo Web SPA
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS web-builder

WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY app.json app.config.js tsconfig.json ./
COPY src/ ./src/
COPY shared/ ./shared/
COPY assets/ ./assets/
COPY public/ ./public/
RUN npx expo export --platform web --output-dir /build/dist

# Stage 2: Runtime API + Static Web SPA + Headless Chromium PDF
FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    API_HOST=0.0.0.0 \
    API_PORT=3001 \
    CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
    WEB_DIST_DIR=/app/web-dist \
    REPORT_EMBLEM_PATH=/app/assets/ubd-emblem.png \
    APK_DOWNLOAD_DIR=/var/lib/akademik/downloads

RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium \
      fonts-dejavu-core \
      fonts-liberation \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /var/lib/akademik/downloads \
    && chown node:node /var/lib/akademik/downloads

# Keep /app/server and /app/shared layout matching the local repo so relative
# imports (e.g. ../../shared/report-html.ts) and Compose exec commands work identically.
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server/src/ ./src/
COPY server/migrations/ ./migrations/
COPY server/deployment/ ./deployment/
COPY shared/ /app/shared/
COPY assets/images/ubd-emblem.png /app/assets/ubd-emblem.png
COPY --from=web-builder /build/dist /app/web-dist

USER node
EXPOSE 3001
CMD ["node", "src/start.ts"]
