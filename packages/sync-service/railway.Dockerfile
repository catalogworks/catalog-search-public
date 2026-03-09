FROM oven/bun:latest

WORKDIR /app


COPY package.json .
COPY bun.lock ./packages/sync-service/
COPY bun.lock ./

COPY packages/sync-service/package.json ./packages/sync-service/
COPY packages/search-utils/package.json ./packages/search-utils/
COPY packages/dashboard/package.json ./packages/dashboard/



# Install prod dependencies
RUN bun install --frozen-lockfile

# Copy source
COPY packages/sync-service/src ./packages/sync-service/src
COPY packages/sync-service/tsconfig.json ./packages/sync-service/

# Set workdir to sync-service
WORKDIR /app/packages/sync-service

ENV NODE_ENV production
ENV PORT 80

CMD ["bun", "src/index.ts"]

EXPOSE 80