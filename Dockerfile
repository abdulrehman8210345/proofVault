# syntax=docker/dockerfile:1

FROM node:24-slim AS base
RUN npm install -g pnpm@12.23.0
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile

FROM base AS build
ARG APP_URL=http://localhost:3000
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ARG STORAGE_ENDPOINT=https://s3.example.com
ARG STORAGE_BUCKET=bucket
ARG NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_TELEMETRY_DISABLED=1 \
    APP_URL=$APP_URL \
    AUTH_URL=$APP_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN \
    STORAGE_ENDPOINT=$STORAGE_ENDPOINT \
    STORAGE_BUCKET=$STORAGE_BUCKET \
    STORAGE_REGION=build \
    STORAGE_ACCESS_KEY_ID=build \
    STORAGE_SECRET_ACCESS_KEY=build \
    DATABASE_URL=postgresql://build:build@localhost:5432/build \
    DIRECT_URL=postgresql://build:build@localhost:5432/build \
    AUTH_SECRET=build \
    AUTH_GOOGLE_ID=build \
    AUTH_GOOGLE_SECRET=build \
    EVIDENCE_SIGNING_SECRET=build-build-build-build-build-build-build \
    GOOGLE_API_KEY=build \
    GEMINI_CHAT_MODEL=build \
    GEMINI_FAST_MODEL=build \
    GEMINI_VISION_MODEL=build \
    GEMINI_EMBEDDING_MODEL=build \
    GROQ_MODEL=build \
    GROQ_VISION_MODEL=build \
    EMAIL_FROM=build@example.com
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:24-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
