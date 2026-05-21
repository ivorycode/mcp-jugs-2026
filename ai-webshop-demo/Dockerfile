# syntax=docker/dockerfile:1.7

FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY webshop-with-ai/package.json webshop-with-ai/
COPY webshop-mcp-app/package.json webshop-mcp-app/
COPY webshop-mcp-text/package.json webshop-mcp-text/
RUN npm ci

FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/webshop-with-ai/node_modules ./webshop-with-ai/node_modules
COPY --from=deps /app/webshop-mcp-app/node_modules ./webshop-mcp-app/node_modules
COPY . .
RUN npm run build -w webshop-with-ai && npm run build -w webshop-mcp-app

FROM node:24-bookworm-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY webshop-with-ai/package.json webshop-with-ai/
COPY webshop-mcp-app/package.json webshop-mcp-app/
COPY webshop-mcp-text/package.json webshop-mcp-text/
RUN npm ci --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/app.ts ./app.ts
COPY --from=builder /app/webshop-with-ai/package.json ./webshop-with-ai/package.json
COPY --from=builder /app/webshop-with-ai/dist ./webshop-with-ai/dist
COPY --from=builder /app/webshop-mcp-app/package.json ./webshop-mcp-app/package.json
COPY --from=builder /app/webshop-mcp-app/server.ts ./webshop-mcp-app/server.ts
COPY --from=builder /app/webshop-mcp-app/src ./webshop-mcp-app/src
COPY --from=builder /app/webshop-mcp-app/dist ./webshop-mcp-app/dist
COPY --from=builder /app/webshop-mcp-text/package.json ./webshop-mcp-text/package.json
COPY --from=builder /app/webshop-mcp-text/server.ts ./webshop-mcp-text/server.ts
COPY --from=builder /app/webshop-mcp-text/src ./webshop-mcp-text/src
USER node
EXPOSE 8080
CMD ["node", "server.ts"]
