# Architecture Plan

## Product Shape

Open Comm Platform is a self-hostable communication system modeled around accounts, relationships, direct conversations, spaces, channels, roles, permissions, chat events, voice rooms, local media, notifications, and moderation. The core differentiator is that UI customization is not a skin on top of the app. Theme tokens, layout modules, density, panel placement, visible surfaces, animation intensity, and icon packs are stored as first-class user and space preferences.

## Recommended Stack

- React + TypeScript + Vite for the frontend
- Node.js + TypeScript + Express for HTTP APIs
- Socket.IO for WebSocket-compatible realtime rooms
- PostgreSQL with Prisma for relational data and migrations
- Local filesystem uploads by default, with a storage provider interface for S3-compatible services later
- LiveKit OSS as the preferred voice path for phase 4, with coturn for NAT traversal
- Docker Compose for local and self-host installs

## Backend Modules

- `auth`: accounts, password auth, sessions, future OIDC
- `profiles`: public profile, presence, status, friend graph
- `spaces`: servers/spaces, categories, channels, members, invites
- `permissions`: roles, overwrites, permission resolver
- `chat`: messages, replies, reactions, pins, mentions, search
- `uploads`: local files, metadata, virus-scan hook later
- `customization`: themes, layouts, presets, import/export
- `voice`: voice room metadata, WebRTC/SFU integration
- `moderation`: audit logs, message deletion, bans, timeouts
- `plugins`: event bus, extension manifests, sandboxed hooks later

## Database Schema

The initial Prisma schema in `backend/prisma/schema.prisma` defines:

- users, profiles, sessions, friendships
- spaces, memberships, categories, channels
- roles, member roles, channel permission overwrites
- conversations and conversation participants for DMs/group chats
- messages, attachments, reactions, pins, mentions
- invites, unread states, notification preferences, audit logs
- themes and layouts with JSON token/module payloads

Indexes are shaped around common reads: channel history, unread state, membership lookups, active invites, and full-text search hooks for message search in a later migration.

## Theme And Layout System

Customization is split into two persisted documents.

`ThemeDocument`:

- color tokens: background, surfaces, text, accent, destructive, presence states
- typography: UI font, display font, monospace font, size scale
- spacing: base unit, compactness, message gap, panel padding
- shape: radius scale, border width, focus ring style
- effects: shadow depth, blur amount, animation intensity
- icons: icon pack key and per-action overrides

`LayoutDocument`:

- preset key: classic, compact, focus, vertical, floating
- rail positions: servers left/right/top, channels left/right, members left/right/hidden
- panel order and sizing
- visible modules: friends, discovery, voice, member list, activity, inspector
- message density and composer placement
- mobile collapse strategy

The frontend applies theme tokens as CSS custom properties on the app root. Layout settings are normalized into `data-*` attributes and CSS grid templates, so plugin modules can participate without hardcoding a single Discord-like layout.

## AI Design Director

The AI Design Director is a backend-mediated art direction service. The frontend sends a brief to `/api/customization/ai-design`; the backend uses a server-side model key and asks for a strict JSON design document. The response is validated and normalized before it reaches the browser, then applied to the same theme and layout primitives users can export.

The AI can control:

- colors, contrast, saturation, background treatment
- fonts, font scale, spacing, density
- borders, radius, shadow style, blur
- motion level and icon attitude
- server/channel/customizer rail positions
- visible modules
- message presentation and composer behavior
- workspace/channel copy

The core product structure remains stable: spaces, channels, chat, members, composer, and customization surfaces remain recognizable modules, while their design expression is fully replaceable.

## Realtime Model

Socket rooms:

- `channel:{channelId}` for text channels
- `conversation:{conversationId}` for DMs/group chats
- `space:{spaceId}` for member, role, invite, and audit events
- `user:{userId}` for notifications, unread updates, and friend events
- `voice:{channelId}` for phase 4 voice signaling

Initial events:

- `channel:join`
- `message:create`
- `message:new`
- `reaction:add`
- `typing:start`
- `typing:stop`
- `presence:update`

## Storage And Rate Limits

Storage is local-first. The backend writes uploads into `UPLOAD_DIR`, returns a portable attachment record, and routes all file handling through a `StorageProvider` interface. That keeps the default self-host path free while leaving a clean future swap for S3-compatible storage, quotas, content scanning, thumbnail workers, and per-space retention policies.

Rate limiting is part of the API scaffold:

- global API limit for ordinary HTTP traffic
- stricter auth limit for login/register attempts
- upload-specific limit for large local disk writes
- websocket message throttling should be added beside permission checks before public federation or invite links are exposed

Recommended next storage work:

- per-user and per-space upload quotas
- MIME sniffing rather than trusting client-provided content type
- max attachment size per space plan/config
- scheduled orphan cleanup
- optional ClamAV scan hook for public instances

## Voice Architecture

Phase 4 should avoid peer-to-peer mesh for anything beyond very small calls. The free-friendly path is:

- LiveKit OSS server as the default SFU
- coturn in Docker Compose for TURN
- backend issues short-lived voice tokens after permission checks
- frontend joins LiveKit room using WebRTC
- audit/permission/mute state remains in PostgreSQL

This keeps self-hosting practical while supporting future screen share, stage channels, and mobile clients.

## Implementation Roadmap

### Phase 1

- TypeScript monorepo scaffold
- Prisma schema and migrations
- account registration/login
- starter space, categories, channels
- channel history and realtime message create
- frontend app shell with theme/layout core

### Phase 2

- DMs and group chats
- role hierarchy and permission resolver
- local uploads and attachment rendering
- mentions, pins, reactions
- unread counters and mute settings

### Phase 3

- theme editor
- layout editor
- preset gallery
- import/export JSON
- per-user and per-space customization inheritance

### Phase 4

- LiveKit/coturn Docker services
- voice token endpoint
- voice channel lobby
- server mute/deafen and participant states

### Phase 5

- moderation dashboard
- audit log views
- message deletion and timeouts
- plugin manifest, event hooks, module registration

### Phase 6

- production Docker profile
- PWA manifest, offline shell, push notification path
- Capacitor Android wrapper
- accessibility and performance pass
