FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    API_HOST=0.0.0.0 \
    API_PORT=3001

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src/ ./src/
COPY migrations/ ./migrations/
COPY deployment/ ./deployment/

USER node
EXPOSE 3001
CMD ["node", "src/start.ts"]
