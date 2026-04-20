# Plan: Module 1 — Roasting Copilot
**Goal:** Head Roaster can log a roast batch, view a checkpoint chart with ghost curve overlay, and search roast history.
**Date:** 2026-04-19
**Status:** WAITING — depends on 00-foundation gate check passing

## PRD Coverage
FR-01, FR-02, FR-03, FR-04, FR-05, FR-06 | US-01 through US-05

## External Dependencies
- Supabase — already validated in foundation plan
- Recharts — npm install only, no spike needed

## Task List

### Shared

- [ ] TASK-R01: Extend `lib/types.ts` with roasting-specific types (if not already complete from foundation)
  - Output: `RoastRecord`, `CheckpointData`, `RoastFilter` interfaces verified complete
  - Agent: shared

### Backend

- [ ] TASK-R02: Create roast Supabase RPC `submit_roast_and_deduct_inventory`
  - Input: Foundation schema (TASK-04 from foundation plan)
  - Output: `supabase/migrations/0004_roast_rpc.sql` — PostgreSQL function that atomically inserts into `roast_records` + deducts from `inventory_lots.current_weight_kg`. Rolls back both if either fails (NFR-03).
  - Agent: backend

- [ ] TASK-R03: Implement `lib/tools/roasting.ts`
  - Input: Supabase server client; `RoastRecord` type
  - Output: Exported functions: `submitRoast(data)` (calls RPC), `getRoastById(id)`, `listRoasts(filters)`, `getRoastsForGhostOverlay(origin)`
  - Agent: backend

- [ ] TASK-R04: Implement API routes for roasting module
  - Input: `lib/tools/roasting.ts`; Zod schemas from foundation
  - Output:
    - `POST /api/roasting/submit` — validates, calls `submitRoast()`, returns created record
    - `GET /api/roasting/list` — accepts query params (date range, origin, method, roaster), returns paginated list
    - `GET /api/roasting/[id]` — returns single roast record with checkpoint data
    - `GET /api/roasting/ghost-options?origin=X` — returns list of past roasts of same origin for ghost overlay selector
  - Agent: backend
  - Depends on: TASK-R03

### Frontend

- [ ] TASK-R05: Install Recharts — `npm install recharts`
  - Output: Package in `package.json`, import confirmed working
  - Agent: shared

- [ ] TASK-R06: Build `app/components/roasting/RoastForm.tsx` — batch log form
  - Input: `RoastRecord` type; Zod schema for client-side validation
  - Output: Form with all FR-01 fields. Required field validation (FR-02). Submit button disabled while loading. Inline error messages per field. Three states: idle, submitting, success (shows confirmation with roast ID).
  - Agent: frontend
  - Depends on: TASK-R01

- [ ] TASK-R07: Build `app/components/roasting/CheckpointChart.tsx` — line chart component
  - Input: `CheckpointData[]`; optional ghost `CheckpointData[]`
  - Output: Recharts `LineChart` plotting Charge Temp → Turning Point → First Crack → Drop Temp over time (minutes). Ghost curve: dashed line, secondary color. Responsive container. Works with no ghost data (ghost prop optional).
  - Agent: frontend
  - Depends on: TASK-R05

- [ ] TASK-R08: Build `app/components/roasting/GhostSelector.tsx` — ghost curve overlay picker
  - Input: List of past roasts (same origin) from `/api/roasting/ghost-options`
  - Output: Dropdown listing past roasts by date + ID. On select: fetches that roast's checkpoint data and passes it to `CheckpointChart` as ghost prop.
  - Agent: frontend
  - Depends on: TASK-R07

- [ ] TASK-R09: Build `app/components/roasting/RoastHistoryTable.tsx` — searchable history list
  - Input: Paginated `RoastRecord[]`
  - Output: Table with columns: Date, Origin, Method, Roaster, Green Weight, Drop Temp, Drop Time. Sort by date (desc default). Filter bar: date range, origin, processing method, roaster. Pagination. Row click → opens roast detail.
  - Agent: frontend
  - Depends on: TASK-R01

- [ ] TASK-R10: Build `app/(dashboard)/roasting/page.tsx` — module landing page
  - Input: `AppShell` (foundation); `RoastHistoryTable`; link to new roast form
  - Output: Page showing roast history table with search/filter. "Log New Roast" button → `/roasting/new`.
  - Agent: frontend
  - Depends on: TASK-R09

- [ ] TASK-R11: Build `app/(dashboard)/roasting/new/page.tsx` — new roast page
  - Input: `RoastForm` from TASK-R06
  - Output: Full-page roast form. On submit success: redirects to the new roast's detail page.
  - Agent: frontend
  - Depends on: TASK-R06

- [ ] TASK-R12: Build `app/(dashboard)/roasting/[id]/page.tsx` — roast detail page
  - Input: `CheckpointChart`, `GhostSelector`; cupping sessions linked to this roast (list, wired in Module 3)
  - Output: Shows all roast fields. Checkpoint chart. Ghost selector below chart. Linked cupping sessions (placeholder list until Module 3 is wired).
  - Agent: frontend
  - Depends on: TASK-R07, TASK-R08

### Integration

- [ ] TASK-R13: Wire `RoastForm` submit to `POST /api/roasting/submit`
  - Input: Working form (TASK-R06) + working API (TASK-R04)
  - Output: Submit creates real record in Supabase. Inventory deduction confirmed (check inventory_lots table). Redirects to detail page. Error path: if RPC fails, form shows friendly error.
  - Agent: shared
  - Depends on: TASK-R04, TASK-R11

- [ ] TASK-R14: Wire history table to `GET /api/roasting/list`
  - Output: Table loads real records. Filters + pagination work.
  - Agent: shared
  - Depends on: TASK-R04, TASK-R10

- [ ] TASK-R15: Wire detail page to `GET /api/roasting/[id]` + ghost overlay to `GET /api/roasting/ghost-options`
  - Output: Detail page shows real checkpoint chart. Ghost selector loads real past roasts of same origin. Selecting ghost: chart overlays correctly.
  - Agent: shared
  - Depends on: TASK-R04, TASK-R12

---

## Dependency Map

```
Foundation gate ✅
  └─ TASK-R01 (types) → TASK-R02 (RPC) → TASK-R03 (tools) → TASK-R04 (routes)
  └─ TASK-R05 (Recharts) → TASK-R07 (chart) → TASK-R08 (ghost selector)
  └─ TASK-R06 (form) → TASK-R11 (new page) → TASK-R13 (wire submit)
  └─ TASK-R09 (table) → TASK-R10 (landing page) → TASK-R14 (wire list)
  └─ TASK-R07 + TASK-R08 → TASK-R12 (detail page) → TASK-R15 (wire detail)
```
