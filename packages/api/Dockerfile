FROM node:20-alpine AS base
WORKDIR /app

RUN apk add --no-cache openssl

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

# Copy workspace config
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/api/package.json ./packages/api/
COPY tsconfig.base.json ./

# Install dependencies
RUN pnpm install --frozen-lockfile --filter @contentforge/api

# Copy source
COPY packages/api ./packages/api

# Generate Prisma client then compile TypeScript
RUN pnpm --filter @contentforge/api exec prisma generate
RUN pnpm --filter @contentforge/api run build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app

RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/api/package.json ./packages/api/
COPY --from=base /app/packages/api/prisma ./packages/api/prisma

RUN pnpm install --frozen-lockfile --filter @contentforge/api
RUN pnpm --filter @contentforge/api exec prisma generate

COPY --from=base /app/packages/api/dist ./packages/api/dist

WORKDIR /app/packages/api
EXPOSE 3001
CMD ["node", "dist/index.js"]
