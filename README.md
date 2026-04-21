# Open Comm Platform

A free, open-source, self-hostable Discord-style communication platform scaffold with customization built into the core product model.

This repo is organized for phased delivery:

1. Auth, basic chat, servers, categories, and channels
2. DMs, roles, permissions, local uploads
3. Theme engine and layout manager
4. Voice channels with self-hostable SFU/TURN
5. Moderation, audit logs, and plugin hooks
6. Deployment, Android path, PWA polish

## Stack Recommendation

- Frontend: React, TypeScript, Vite, CSS custom properties, Socket.IO client
- Backend: Node.js, TypeScript, Express, Socket.IO, Prisma
- Database: PostgreSQL
- Realtime: Socket.IO rooms per channel/conversation, durable events persisted to PostgreSQL
- Uploads: local filesystem first, pluggable storage interface later
- Voice: LiveKit OSS or Mediasoup SFU plus coturn for TURN, with WebRTC signaling mediated by the backend
- Self-hosting: Docker Compose for app, Postgres, uploads volume, optional coturn/voice service
- Future mobile: shared API contracts and PWA first, then Capacitor Android wrapper

## Quick Start

```powershell
npm install
Copy-Item backend\.env.example backend\.env
npm run db:generate
npm run dev
```

For Postgres:

```powershell
docker compose up postgres
npm run db:migrate
```

Accounts, usernames, spaces, and persisted chat require PostgreSQL. If auth says it cannot reach `localhost:5432`, start Docker Desktop or point `DATABASE_URL` at a hosted Postgres instance, then run `npm run db:migrate`.

For development only, the backend now falls back to an in-memory store when Postgres is unavailable. That lets accounts, usernames, spaces, and messages work immediately while you are setting up a real database. The fallback resets when the backend restarts.

Frontend: `http://localhost:5180`

Backend: `http://localhost:5000`

## Hosting

The backend is ready for Render-style hosting through `render.yaml` with a managed Postgres database. It also has `backend/Dockerfile` for container hosts. Required production env vars:

- `DATABASE_URL`
- `JWT_SECRET`
- `CLIENT_ORIGIN`
- `OPENAI_API_KEY` or `TOGETHER_API_KEY`

### Build a Docker image

You can build a Docker image locally (or let CI build and publish it). The Docker build context should be the repository root so the `backend/Dockerfile` can access `backend` and `frontend` paths.

Local build and push example (Docker Hub):

```powershell
cd "c:\Users\riley\Documents\New project\chat-platform"
docker build -f backend/Dockerfile -t <your-username>/opencomm-backend:latest .
docker login
docker push <your-username>/opencomm-backend:latest
```

GitHub Actions: a workflow has been added at `.github/workflows/docker-publish.yml` that builds and pushes the image to GHCR (`ghcr.io/<owner>/opencomm-backend:latest`) on pushes to `main`. To also push to Docker Hub, add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` to the repository Secrets.

Using the image on Render (Existing Image):

- In Render create a new Web Service and choose the **Existing Image** tab.
- Set `Image URL` to the pushed image (example: `ghcr.io/<owner>/opencomm-backend:latest` or `<your-username>/opencomm-backend:latest`).
- If the image is on a private registry, add a Registry credential in Render and select it for the service.

After deploying, set the required environment variables in Render: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, and the model keys (`OPENAI_API_KEY` or `TOGETHER_API_KEY`).

Render Blueprint path:

1. Push this repo to GitHub.
2. In Render, create a Blueprint from `render.yaml`.
3. Set `JWT_SECRET`, `CLIENT_ORIGIN`, and one model key.
4. Let Render provision `opencomm-postgres`.
5. After first deploy, run `npm run db:migrate -w backend` from a Render shell or migration job.

## Current Functional Slices

- Accounts: create account, login, logout, update username.
- Friends: search by username/email, send request, accept request, remove friend.
- Direct messages: open a DM by username, list conversations, send DM messages.
- Channels: create spaces, list channels, send channel messages.
- Voice: usable frontend lobby state with join/leave, mute, and deafen controls; SFU integration remains phase 4.
- Themes: AI-generated themes, saved theme list, apply saved theme, account-scoped app state restore.

## AI Design Director

The frontend can call `POST /api/customization/ai-design` with a design brief. The backend keeps model keys server-side and returns a validated design document that can change colors, fonts, spacing, density, borders, shadows, background treatment, icon style, motion, rail positions, visible modules, message style, composer style, and surface copy.

Set `OPENAI_API_KEY` and `OPENAI_MODEL` in `backend/.env` to use OpenAI directly. If no OpenAI key is present, the scaffold can use the existing OpenAI-compatible Together config.

## Project Shape

```text
backend/
  prisma/schema.prisma
  src/
    config/
    db/
    modules/
      auth/
      chat/
      spaces/
      customization/
      uploads/
      voice/
      moderation/
    realtime/
frontend/
  src/
    customization/
    layout/
    realtime/
    shell/
    styles/
docs/
  architecture.md
```

See [docs/architecture.md](docs/architecture.md) for the architecture plan, DB model, customization design, and implementation roadmap.
