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
- After schema changes: must run `pnpm --filter db push` then `cd lib/db && pnpm exec tsc -p tsconfig.json` to regenerate type declarations before API build

### Forum System (Task #2)
- **Categories**: News, Leaks, Theories, Gameplay, GTA Online, Memes, Media
- **Sort modes**: Trending (hot formula), New, Top
- **Voting**: upvote (+1) / downvote (-1) on threads and comments; toggle-off by clicking again

### Forum API Routes
- `GET /api/threads?sort=hot|new|top&category=...&page=1` — feed with sort + filter
- `POST /api/threads` — create thread (auth) → awards 20 XP via XP service
- `GET /api/threads/:id` — thread detail with nested comments
- `POST /api/threads/:id/comments` — add comment (auth) → awards 8 XP via XP service
- `POST /api/threads/:id/vote` — vote on thread (auth) → awards 5 XP to author on upvote
- `POST /api/comments/:id/vote` — vote on comment (auth) → awards 5 XP to author on upvote

### Progression System (Task #3)
- **XP service**: `artifacts/api-server/src/lib/xp.ts` — core logic for awarding XP, levels, ranks
- **XP amounts**: thread=20, comment=8, upvote_received=5, daily_login=15 (all subject to multipliers)
- **Gender perks**: male +5% XP from threads; female +5% XP from comments
- **Level formula**: `level = floor((1 + sqrt(1 + 8*xp/100)) / 2)` (level 1=0 XP, level 2=100, level 3=300, etc.)
- **Rank titles**: Street Rookie (1-5), Hustler (6-10), Wheelman (11-18), Shot Caller (19-28), Mastermind (29-40), Kingpin (41-55), Vice Legend (56+)
- **Daily streak**: tracked per user; increments daily on login/me; resets if >1 day gap; awards 15 XP on new day
- **Starter boost**: Night Owl (48h) granted to all new users on signup

### Boost System (Task #3)
- **5 boost types**: night_owl, rapid_poster, crowd_favorite, streak_multiplier, hype_mode
- **API**: `GET /api/me/boosts` — active boosts; `POST /api/me/boosts/activate { type }` — activate boost (409 if already active)
- Boosts stack additively on the base XP multiplier
- Streak Multiplier auto-granted (24h) when daily streak reaches 3+

### Stats Panel (right column, live)
- Polls `GET /api/me` every 30s
- Shows: RANK (rank title + level badge), XP bar (current/needed within level), STATS (reputation/influence/credibility), ACTIVITY (threads/comments/upvotes/streak)
- ACTIVE BOOSTS section with real countdown timers and "+ ACTIVATE" button
- Level-up neon flash animation on level increase

### DB Schema (Drizzle ORM, PostgreSQL)
- `users`: id (uuid PK), username, password_hash, gender, neon_color, xp, level, reputation, influence, credibility, thread_count, comment_count, upvotes_received, daily_streak, last_active_date, created_at
- `sessions`: id (text PK - UUID token), user_id (FK → users.id cascade), expires_at
- `threads`: id, author_id (FK→users), title, category, body, score, comment_count, created_at
- `comments`: id, thread_id (FK→threads), parent_id (self-ref FK for nesting), author_id (FK→users), body, score, created_at
- `votes`: composite PK (user_id, target_type, target_id), value (1 or -1)
- `xp_events`: id, user_id (FK→users), type, target_id, amount, created_at
- `boosts`: id, user_id (FK→users), type, multiplier, expires_at, created_at

### Dashboard Layout
- 3-column layout: 220px sidebar + flex-1 center + 290px right stats panel
- Sidebar: VICESIX logo, nav links, user rank title + level, XP bar, sign out
- Center: sort toggle + category filter + create button + thread feed
- Right panel: live rank/level/XP, stats, activity, active boosts with countdowns + activate panel

### Frontend State Management
- React Query for all server state
- `staleTime: 0` on threads query → always fresh on mount
- Votes use optimistic updates + `setQueriesData` to sync cache across pages
- Auth state via `AuthProvider` context wrapping entire app
- Sidebar and StatsPanel both share `["me"]` query key — 30s polling

### Key Files
- `lib/db/src/schema/index.ts` — full DB schema
- `artifacts/api-server/src/lib/xp.ts` — XP service, boost logic, rank titles, PUBLIC_USER_FIELDS
- `artifacts/api-server/src/routes/threads.ts` — forum API routes (uses XP service)
- `artifacts/api-server/src/routes/boosts.ts` — boost activation API
- `artifacts/api-server/src/routes/me.ts` — GET /me (streak check), PATCH /me/character
- `artifacts/api-server/src/routes/auth.ts` — login (streak), signup (starter boost)
- `artifacts/vicesix/src/pages/dashboard.tsx` — main feed page
- `artifacts/vicesix/src/pages/thread-detail.tsx` — thread detail + comments
- `artifacts/vicesix/src/pages/avatar.tsx` — avatar customizer with real progression data
- `artifacts/vicesix/src/components/layout/` — sidebar, stats panel, layout wrapper
- `artifacts/vicesix/src/components/forum/` — thread card, vote buttons, create modal
- `artifacts/vicesix/src/lib/api.ts` — all API client types + functions

## Key Commands

- `pnpm --filter db push` — push DB schema changes (dev only)
- `cd lib/db && pnpm exec tsc -p tsconfig.json` — rebuild db type declarations after schema changes
- `pnpm --filter @workspace/api-server build` — rebuild API server
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/api-server run typecheck` — typecheck API
- `pnpm --filter @workspace/vicesix run typecheck` — typecheck frontend

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
