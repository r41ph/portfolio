# Web image: the SPA at / and Storybook at /storybook/, served by nginx.
# Build from the repo root: docker build -f frontend/Dockerfile .

FROM node:24-bookworm-slim AS build
ENV STORYBOOK_DISABLE_TELEMETRY=1
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
# Root devDependencies (eslint plugins) are needed: vite build runs eslint.
RUN npm ci --ignore-scripts
COPY .eslintrc.cjs tsconfig.json ./
COPY frontend frontend
RUN npm run build --workspace frontend

FROM nginx:1.29-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
