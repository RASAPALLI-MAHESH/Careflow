FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend ./frontend
COPY src/astryx-themes.js ./src/astryx-themes.js
COPY vite.config.mjs ./
RUN npm run build

FROM node:22-alpine
ARG APP_VERSION=1.0.0
ENV APP_VERSION=$APP_VERSION
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN mkdir -p /app/data && chown node:node /app/data
COPY --chown=node:node server.js ./
COPY --chown=node:node src ./src
COPY --from=frontend-build --chown=node:node /app/dist ./dist
COPY --chown=node:node scripts ./scripts
ENV REQUEST_LOGGING=true
ENV PORT=3000
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node","server.js"]
