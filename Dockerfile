# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ .
RUN npm run build

# Stage 2: Production backend
FROM node:20-alpine AS production
RUN apk add --no-cache dumb-init
ENV NODE_ENV=production
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm install --only=production
COPY backend/ ./backend/
 COPY config/ ./config/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist
RUN mkdir -p uploads/customers uploads/kyc uploads/branding logs backups \
    && chown -R node:node /app
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:5000/health || exit 1
ENTRYPOINT ["dumb-init","--"]
CMD ["node","backend/src/server.js"]
