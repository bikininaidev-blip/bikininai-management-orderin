# =============================
# Stage 1: Build (Vite + Backend deps)
# =============================
FROM node:22 AS builder
WORKDIR /app

# ---- Build-time env for Vite (frontend) ----
# These MUST be available when `npm run build` runs.
ARG VITE_MAPTILER_KEY
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_API_MODE
ARG VITE_GEMINI_TEXT_MODEL
ARG VITE_GEMINI_IMAGE_MODEL

ENV VITE_MAPTILER_KEY=$VITE_MAPTILER_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_API_MODE=$VITE_API_MODE
ENV VITE_GEMINI_TEXT_MODEL=$VITE_GEMINI_TEXT_MODEL
ENV VITE_GEMINI_IMAGE_MODEL=$VITE_GEMINI_IMAGE_MODEL

# Copy repo
COPY . ./

# Install backend dependencies
WORKDIR /app/backend
RUN npm install

# Install frontend deps and build frontend
WORKDIR /app
RUN npm install
RUN npm run build


# ============================
# Stage 2: Runtime (Backend + dist)
# ============================
FROM node:22
WORKDIR /app

# Production runtime env (optional; you can keep using Cloud Run --set-env-vars)
ENV NODE_ENV=production

# Copy backend and built frontend
COPY --from=builder /app/backend ./
COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "server.js"]
