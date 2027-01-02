FROM node:26-alpine AS base
# Node 25+ no longer bundles corepack, so pnpm is installed from npm.
RUN npm install -g pnpm@9.15.4

FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/landing/package.json ./apps/landing/
COPY packages/mascots/package.json ./packages/mascots/
COPY packages/translations/package.json ./packages/translations/
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/frontend/design-system/web/package.json ./packages/frontend/design-system/web/
RUN pnpm install --frozen-lockfile --filter @dopaminita/landing...

FROM base AS builder
WORKDIR /app
COPY --from=deps /app ./
COPY . .
# They go in the pages: a build without the first two would link to localhost.
ARG VITE_LANDING_URL
ARG FRONTEND_URL
ARG VITE_IPHONE_APP_URL
ARG VITE_CHROME_EXTENSION_URL
ENV VITE_LANDING_URL=$VITE_LANDING_URL \
    FRONTEND_URL=$FRONTEND_URL \
    VITE_IPHONE_APP_URL=$VITE_IPHONE_APP_URL \
    VITE_CHROME_EXTENSION_URL=$VITE_CHROME_EXTENSION_URL
RUN test -n "$VITE_LANDING_URL" && test -n "$FRONTEND_URL"
RUN pnpm --filter @dopaminita/landing... build

FROM nginx:alpine AS runner
COPY apps/landing/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/landing/dist /usr/share/nginx/html
EXPOSE 3004
CMD ["nginx", "-g", "daemon off;"]
