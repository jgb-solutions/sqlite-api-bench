# Build from the stacks/ folder: it reuses bun-tanstack-orpc's contract, router and database code.
FROM oven/bun:1.4.5-slim
WORKDIR /app/bun-tanstack-orpc
COPY bun-tanstack-orpc/package.json bun-tanstack-orpc/bun.lock ./
RUN bun install --frozen-lockfile --production
COPY bun-tanstack-orpc/src ./src
COPY bun-orpc/server.ts /app/bun-orpc/server.ts
WORKDIR /app/bun-orpc
CMD ["bun", "server.ts"]
