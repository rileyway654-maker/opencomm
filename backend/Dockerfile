FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN npm install
COPY backend backend
RUN npm run db:generate -w backend && npm run build -w backend

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY backend/package.json backend/package.json
RUN npm install --omit=dev -w backend
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/backend/prisma backend/prisma
CMD ["sh", "-c", "npm run db:generate -w backend && npx prisma db push --schema backend/prisma/schema.prisma && npm run start -w backend"]
