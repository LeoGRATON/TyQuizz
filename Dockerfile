FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Les clés VITE_* sont intégrées au JavaScript du navigateur au moment du build :
# dans Coolify, coche « Build Variable » pour ces quatre variables.
ARG VITE_FIREBASE_API_KEY
ARG VITE_FIREBASE_AUTH_DOMAIN
ARG VITE_FIREBASE_PROJECT_ID
ARG VITE_FIREBASE_APP_ID
RUN npm run build

ENV NODE_ENV=production \
    QUIZ_HISTORY_FILE=/data/quiz-draw-history.json
RUN mkdir -p /data

EXPOSE 4173
CMD ["node", "scripts/start.mjs"]
