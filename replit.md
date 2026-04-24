# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **Build**: esbuild (CJS bundle for API server)

## Project: VICESIX

A gamified GTA VI community platform. Main artifact: `artifacts/vicesix` — React + Vite + Wouter + Three.js/R3F.

### Routes (frontend)
- `/` → redirects authenticated users to `/dashboard`; unauthenticated to `/login`
- `/login`, `/signup` → auth pages (redirect to `/dashboard` if already logged in)
- `/dashboard` → main forum feed (auth required)
- `/thread/:id` → thread detail with comments (auth required)
- `/avatar` → 3D avatar customizer (auth required)

### Auth System
- Session-based auth using UUID tokens stored in `sessions` DB table
- HttpOnly cookie `vx_session`, 7-day expiry
- Routes: `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `PATCH /api/me/character`
- Password hashing: `bcryptjs` (NOT `bcrypt` — native module is externalized in esbuild)
- Auth middleware: `artifacts/api-server/src/middlewares/auth.ts`
- Frontend auth context: `artifacts/vicesix/src/contexts/auth-context.tsx`

### Forum System (Task #2)
- **Categories**: News, Leaks, Theories, Gameplay, GTA Online, Memes, Media
- **Sort modes**: Trending (hot formula), New, Top
- **Voting**: upvote (+1) / downvote (-1) on threads and comments; toggle-off by clicking again
- **XP events**: thread_created=50 XP, comment_created=20 XP (logged to DB; processing in Task #3)

### Forum API Routes
- `GET /api/threads?sort=hot|new|top&category=...&page=1` — feed with sort + filter
- `POST /api/threads` — create thread (auth)
- `GET /api/threads/:id` — thread detail with nested comments
- `POST /api/threads/:id/comments` — add comment (auth)
- `POST /api/threads/:id/vote` — vote on thread (auth)
- `POST /api/comments/:id/vote` — vote on comment (auth)

### DB Schema (Drizzle ORM, PostgreSQL)
- `users`: id (uuid PK), username (text unique), password_hash, gender, neon_color, xp, level, created_at
- `sessions`: id (text PK - UUID token), user_id (FK → users.id cascade), expires_at
- `threads`: id, author_id (FK→users), title, category, body, score, comment_count, created_at
- `comments`: id, thread_id (FK→threads), parent_id (self-ref FK for nesting), author_id (FK→users), body, score, created_at
- `votes`: composite PK (user_id, target_type, target_id), value (1 or -1)
- `xp_events`: id, user_id (FK→users), type, target_id, amount, created_at

### Dashboard Layout
- 3-column layout: 220px sidebar + flex-1 center + 290px right stats panel
- Sidebar: VICESIX logo, nav links, user XP/level info, sign out
- Center: sort toggle + category filter + create button + thread feed
- Right panel: character stats (codename, level, XP bar, stat bars, boosts)

### Frontend State Management
- React Query for all server state
- `staleTime: 0` on threads query → always fresh on mount
- Votes use optimistic updates + `setQueriesData` to sync cache across pages
- Auth state via `AuthProvider` context wrapping entire app

### Key Files
- `lib/db/src/schema/index.ts` — full DB schema
- `artifacts/api-server/src/routes/threads.ts` — forum API routes
- `artifacts/vicesix/src/pages/dashboard.tsx` — main feed page
- `artifacts/vicesix/src/pages/thread-detail.tsx` — thread detail + comments
- `artifacts/vicesix/src/components/layout/` — sidebar, stats panel, layout wrapper
- `artifacts/vicesix/src/components/forum/` — thread card, vote buttons, create modal
- `artifacts/vicesix/src/lib/api.ts` — all API client types + functions
- `artifacts/vicesix/src/lib/utils.ts` — utilities (timeAgo, truncate, categories)

## Key Commands

- `pnpm --filter db push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server build` — rebuild API server
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
