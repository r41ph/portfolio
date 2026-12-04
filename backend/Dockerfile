# API image. Build from the repo root: docker build -f backend/Dockerfile .
# Runtime env (set in Dokploy): MONGODB_URI, JWT_KEY, optional UNSPLASH_ACCESS_KEY.

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
# --ignore-scripts: skips husky and mongodb-memory-server's binary download.
RUN npm ci --workspace backend --ignore-scripts
COPY backend backend
RUN npm run build --workspace backend

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci --workspace backend --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /app/backend/dist backend/dist
WORKDIR /app/backend
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
