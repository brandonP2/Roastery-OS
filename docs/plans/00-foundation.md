# Plan: Foundation — Supabase Schema + Auth + Middleware
**Goal:** Stand up the database schema, RLS policies, auth flow, and Next.js middleware so every module can build on a solid, role-aware base.
**Date:** 2026-04-19
**Status:** IN PROGRESS

## External Dependencies
- Supabase — spike needed: YES (validate URL + keys before any integration)

## Why Foundation First
All four product modules (Roasting, Inventory, Cupping, Orders) share the same PostgreSQL schema and depend on:
1. `profiles` table (role resolution)
2. RLS policies (server-side RBAC)
3. Supabase client utilities (used in every API route)
4. Next.js middleware (route protection)

Nothing else can be built until this is in place.

---

## Task List

### Shared (do first)

- [ ] TASK-01: Define all TypeScript interfaces in `lib/types.ts`
  - Input: PRD role matrix, all FR fields from sections 6.1–6.5
  - Output: `lib/types.ts` with exported interfaces for `Profile`, `RoastRecord`, `CheckpointData`, `InventoryLot`, `StockMovement`, `CuppingSession`, `CuppingScores`, `Order`, `OrderStatusEvent`, `Notification`, `UserRole` union
  - Agent: shared

- [ ] TASK-02: Define Zod schemas in `lib/schemas.ts`
  - Input: `lib/types.ts` from TASK-01
  - Output: `lib/schemas.ts` with one Zod schema per API boundary (mirrors every interface that hits an API route)
  - Agent: shared
  - Depends on: TASK-01

### Backend

- [ ] TASK-03: [GATE] Spike Supabase — validate connection, auth, and RLS
  - Input: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` from `.env.local`
  - Output: `scripts/spike-supabase.ts` prints: connection OK, auth OK, service role OK, RLS enabled
  - Agent: backend
  - **Gate:** TASK-04 through TASK-09 cannot start until this passes

- [ ] TASK-04: Write full PostgreSQL migration in `supabase/migrations/0001_init.sql`
  - Input: PRD sections 6.1–6.5 + multi-tenancy note (roastery_id FK on all core tables)
  - Output: SQL file creating tables: `roasteries`, `profiles`, `roast_records`, `checkpoint_data`, `inventory_lots`, `stock_movements`, `cupping_sessions`, `cupping_scores`, `orders`, `order_status_events`, `notifications`
  - Rules: all tables include `roastery_id UUID REFERENCES roasteries(id)`, `created_at TIMESTAMPTZ DEFAULT now()`, soft-delete via `archived_at` (no hard deletes for non-admins per NFR-09)
  - Agent: backend
  - Depends on: TASK-01

- [ ] TASK-05: Write RLS policies for all tables in `supabase/migrations/0002_rls.sql`
  - Input: PRD role matrix (section 4), TASK-04 schema
  - Output: SQL file with `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` + `CREATE POLICY` for each table/role combination. All policies filter by `roastery_id = auth.jwt()->>'roastery_id'`
  - Agent: backend
  - Depends on: TASK-04

- [ ] TASK-06: Write `profiles` auto-create trigger in `supabase/migrations/0003_triggers.sql`
  - Input: TASK-04 schema
  - Output: PostgreSQL trigger on `auth.users` INSERT → inserts row into `profiles` with `role = 'pending'` and `roastery_id` from invite metadata
  - Agent: backend
  - Depends on: TASK-04

- [ ] TASK-07: Apply migrations to Supabase project (via Supabase CLI or dashboard SQL editor)
  - Input: TASK-04, TASK-05, TASK-06 SQL files
  - Output: All tables + RLS + triggers live in Supabase project; confirm via Supabase dashboard
  - Agent: backend
  - Depends on: TASK-03, TASK-04, TASK-05, TASK-06

- [ ] TASK-08: Create Supabase client utilities
  - Input: Passing spike from TASK-03; install `@supabase/supabase-js` + `@supabase/ssr`
  - Output: Three files:
    - `lib/supabase/client.ts` — browser client (for client components)
    - `lib/supabase/server.ts` — server client with cookie handling (for API routes + server components)
    - `lib/supabase/admin.ts` — service-role client (for invite API only)
  - Agent: backend
  - Depends on: TASK-03

- [ ] TASK-09: Implement Next.js middleware in `middleware.ts`
  - Input: `lib/supabase/server.ts` from TASK-08; PRD role matrix
  - Output: `middleware.ts` that: (1) redirects unauthenticated users to `/login`, (2) resolves role from `profiles`, (3) redirects users to role-appropriate dashboard, (4) blocks access to unauthorized routes (e.g., `/admin` requires Admin role)
  - Agent: backend
  - Depends on: TASK-07, TASK-08

- [ ] TASK-10: Implement invite API route `app/api/auth/invite/route.ts`
  - Input: `lib/supabase/admin.ts` from TASK-08; Zod schema from TASK-02
  - Output: `POST /api/auth/invite` — Admin-only. Calls `supabase.auth.admin.inviteUserByEmail()` with role + roastery_id in metadata. Returns 403 if caller is not Admin.
  - Agent: backend
  - Depends on: TASK-08, TASK-09

- [ ] TASK-11: Implement deactivate user API route `app/api/auth/deactivate/route.ts`
  - Input: `lib/supabase/admin.ts`; Zod schema
  - Output: `POST /api/auth/deactivate` — Admin-only. Calls `supabase.auth.admin.updateUserById()` to ban user. Updates `profiles.deactivated_at`.
  - Agent: backend
  - Depends on: TASK-08, TASK-09

### Frontend

- [ ] TASK-12: Build `app/(auth)/login/page.tsx` — login page
  - Input: Types from TASK-01; Supabase client from TASK-08
  - Output: Email + password form. On submit: calls `supabase.auth.signInWithPassword()`. On success: redirects to `/dashboard`. Shows inline validation errors. Three UI states: idle, loading, error.
  - Agent: frontend
  - Depends on: TASK-08

- [ ] TASK-13: Build `app/(auth)/accept-invite/page.tsx` — password-set page for invited users
  - Input: Supabase client from TASK-08
  - Output: New-password form. Called after user clicks invite email link (Supabase sends the link automatically). On submit: calls `supabase.auth.updateUser({ password })`. Redirects to `/dashboard`.
  - Agent: frontend
  - Depends on: TASK-08

- [ ] TASK-14: Build `app/components/AppShell.tsx` — role-aware layout with sidebar navigation
  - Input: Types from TASK-01 (`UserRole`); active route
  - Output: Sidebar with navigation links filtered by role (Head Roaster sees Roasting + Cupping; Sales sees Orders; etc.). Active link highlighted. Logout button calls `supabase.auth.signOut()`.
  - Agent: frontend
  - Depends on: TASK-01, TASK-08

- [ ] TASK-15: Build role-specific dashboard landing pages (static, data wired in module plans)
  - Input: `AppShell` from TASK-14; role from session
  - Output: One `page.tsx` per role dashboard at `/dashboard` — shows placeholder cards for each module the role can access. Real data wired in per-module plans.
  - Agent: frontend
  - Depends on: TASK-14

### Integration

- [ ] TASK-16: End-to-end auth flow test
  - Input: All tasks above complete
  - Output: Manual walkthrough confirms: login works, middleware redirects correctly, invite email arrives, invite link sets password, deactivated user loses access, RLS blocks cross-roastery data (verify in Supabase logs)
  - Agent: shared
  - Depends on: TASK-09 through TASK-15

---

## Dependency Map

```
TASK-01 (types)
  └─ TASK-02 (schemas)
  └─ TASK-04 (SQL schema)
        └─ TASK-05 (RLS)
        └─ TASK-06 (trigger)
              └─ TASK-07 (apply migrations) ← also needs TASK-03 [GATE]
                    └─ TASK-09 (middleware)
                          └─ TASK-10 (invite API)
                          └─ TASK-11 (deactivate API)

TASK-03 [GATE]
  └─ TASK-08 (Supabase client utils)
        └─ TASK-12 (login page)
        └─ TASK-13 (invite acceptance page)
        └─ TASK-14 (AppShell)

TASK-14 └─ TASK-15 (dashboards)

All → TASK-16 (e2e test)
```

## Gate Check Before Module Plans
- [ ] TASK-03 spike passes (Supabase keys confirmed working)
- [ ] TASK-07 migrations applied (tables visible in Supabase dashboard)
- [ ] TASK-09 middleware in place (unauthenticated request → redirected to /login)
- [ ] TASK-16 e2e walkthrough passes
