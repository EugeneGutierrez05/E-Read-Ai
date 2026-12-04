FROM node:22-slim
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
# Supabase credentials and JWT_SECRET must be provided at runtime.
CMD ["node", "src/server.js"]
