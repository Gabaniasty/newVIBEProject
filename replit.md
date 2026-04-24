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
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Project: VICESIX

A gamified GTA VI community platform. Main artifact: `artifacts/vicesix` — served at `/`, React + Vite + Wouter + Three.js/R3F (avatar customization with 3D GLB models).

### Auth System
- Session-based auth using UUID tokens stored in `sessions` DB table
- HttpOnly cookie `vx_session`, 7-day expiry
- Routes: `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `PATCH /api/me/character`
- Password hashing: `bcryptjs` (NOT `bcrypt` — native module is externalized in esbuild)
- Auth middleware: `artifacts/api-server/src/middlewares/auth.ts`
- Frontend auth context: `artifacts/vicesix/src/contexts/auth-context.tsx`
- Unauthenticated users are redirected to `/login`

### DB Schema (Drizzle ORM, PostgreSQL)
- `users`: id (uuid PK), username (text unique), password_hash, gender, neon_color, created_at
- `sessions`: id (text PK - UUID token), user_id (FK → users.id cascade), expires_at

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
