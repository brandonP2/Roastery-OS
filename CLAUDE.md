# Project: Coffee Roastery Management Platform

A roastery team can digitize every batch, inventory movement, cupping session, and order — so no knowledge is ever lost and every role has real-time visibility.

## Quick Commands
- `npm run dev` — start dev server
- `npx tsc --noEmit` — type check
- `npx tsx scripts/spike-supabase.ts` — validate Supabase connection + RLS
- `npx tsx scripts/spike-[service].ts` — test a specific integration

## Tech Stack
| Layer | Tech | Notes |
|-------|------|-------|
| Framework | Next.js App Router | SSR + API routes |
| Language | TypeScript strict | Zod at all boundaries |
| Styling | Tailwind CSS v4 | Desktop-first |
| Database + Auth | Supabase | RLS for server-side RBAC, invite-by-email |
| Validation | Zod | Every API route input |
| Charts | Recharts | Checkpoint overlay chart |
| Kanban | @dnd-kit | Order status board |
| Deployment | Vercel + Supabase | Canonical stack |

## Core Architecture
User authenticates via Supabase Auth → role resolved from `profiles` table → Next.js middleware enforces route access → API routes validate with Zod → Supabase RLS enforces data access server-side → modules (Roasting, Inventory, Cupping, Orders) share a single PostgreSQL schema with foreign key relationships.

## Modules
1. **Roasting Copilot** — batch log form, checkpoint line chart, ghost curve overlay, searchable history
2. **Inventory** — stock per lot, auto-deduction on roast submit (atomic transaction), manual adjustments, low-stock alerts
3. **Cupping / Tasting** — SCA scoring form linked to roast records, tasting notes
4. **Order Management** — Kanban board (Pending → In Production → Ready → Delivered), in-app notifications to Head Roaster
5. **User Management** — Admin invites by email, assigns role, can deactivate

## Roles
| Role | Access |
|------|--------|
| Head Roaster | Full: Roasting. View: Inventory, Cupping |
| Warehouse Manager | Full: Inventory. View: Roasting, Orders |
| Sales Person | Full: Orders. View: Inventory, Cupping |
| Taster | Full: Cupping. View: Roasting |
| Admin | Full: all modules + User Management |

## Key Patterns
- **Auth:** Supabase Auth with invite-by-email. Role stored in `profiles.role` column.
- **RBAC:** Enforced in two places — Next.js middleware (route-level) AND Supabase RLS (data-level). Never trust frontend-only checks.
- **Atomic transactions:** Roast submit + inventory deduction in a single Supabase RPC (PostgreSQL function). If one fails, both roll back (NFR-03).
- **Validation:** Zod at every API route. Never use raw `req.body`.
- **State:** Local `useState` only. No Zustand unless cross-module shared state becomes necessary.
- **Errors:** User-facing messages never expose stack traces or Supabase internals.
- **Notifications:** In-app only for V1 (Supabase real-time). Email notifications are FC-08 (out of scope).

## Multi-Tenancy Design Note
V1 serves one roastery. Schema includes a `roastery_id` foreign key on all core tables from day one. RLS policies filter by `roastery_id`. This makes the SaaS upgrade to multi-tenant a configuration change, not a schema migration.

## Phase Status
- **Phase 0 — Kickoff:** ✅ Complete (2026-04-19).
- **Phase 1 — Planning:** ✅ Complete. Plans at `docs/plans/00-foundation.md` through `05-user-management.md`.
- **Phase 2–4 — Build:** ✅ All 5 modules built (2026-04-19). TypeScript: 0 errors.
  - Foundation, Roasting, Inventory, Cupping, Orders, User Management — all wired.
- **Phase 5 — Integration:** ⏭️ Pending manual end-to-end test in browser.
- **Phase 6 — QA:** 🟡 Code review complete. 1 CRITICAL fixed, 6 WARNINGS open (see below).

## Open QA Warnings (non-blocking polish)
| # | File | Issue |
|---|------|-------|
| WARN-01 | `lib/tools/orders.ts` | Add comment explaining role-broadcast notifications design |
| WARN-02 | `app/components/cupping/CuppingSessionList.tsx` | Shows truncated `taster_id` UUID — list endpoint should join `profiles(full_name)` |
| WARN-03 | `app/components/AppNotificationBell.tsx` | Fetch failure is silent — add error indicator |
| WARN-04 | `app/components/admin/InviteUserForm.tsx` | `as UserRole` cast — replace with `isUserRole()` guard |
| WARN-05 | `app/components/orders/KanbanBoard.tsx` | DnD fallback casts `over.id as OrderStatus` — validate before optimistic update |
| WARN-06 | `middleware.ts` | API routes don't check `deactivated_at` directly (Supabase ban mitigates) |

## Next Steps
1. **Apply migration `0005_order_trigger.sql`** in Supabase SQL Editor (notify_head_roasters trigger). Previous migrations 0001–0003 already applied.
2. **Manual browser test** via `npm run dev`: login → invite a test user → create a lot → log a roast (verify inventory deducts) → cupping session → order (verify Head Roaster bell fires via realtime) → drag Kanban.
3. Address QA warnings (optional polish) — WARN-02 and WARN-04 are the highest signal.
4. When ready to ship: run `/land-and-deploy`.

## Off-Limits (V1)
- No mobile optimization
- No real-time sensor / hardware integration
- No multi-roastery switching in the UI (data isolation only)
- No email notifications (in-app only)
- No exportable PDF/CSV reports
- No Firebase, no NextAuth — Supabase Auth only
- No NoSQL — PostgreSQL only
- No hard-deletes by non-admin users (archive pattern only)
