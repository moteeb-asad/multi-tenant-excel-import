# Builds and runs the Next.js app. Used by `docker compose up --build`.
FROM node:24-slim

WORKDIR /app

# Install first so this layer is reused until the dependencies change.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start", "--", "-H", "0.0.0.0", "-p", "3000"]
