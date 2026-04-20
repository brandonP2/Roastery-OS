# Plan: Module 3 — Cupping / Tasting
**Goal:** Taster creates SCA-scored cupping sessions linked to roast records; all roles with access can view scores tied to specific batches.
**Date:** 2026-04-19
**Status:** WAITING — depends on 00-foundation + 01-roasting gate check passing

## PRD Coverage
FR-12 through FR-16 | US-11 through US-15

## Task List

### Shared

- [ ] TASK-C01: Verify `CuppingSession` and `CuppingScores` interfaces in `lib/types.ts`
  - Output: `CuppingSession` includes: id, roast_record_id (FK), roastery_id, taster_id, session_date, tasting_notes, created_at. `CuppingScores` includes all 10 SCA attributes (fragrance_aroma, flavor, aftertaste, acidity, body, balance, sweetness, clean_cup, uniformity, overall) as `number` (1–10).
  - Agent: shared

### Backend

- [ ] TASK-C02: Implement `lib/tools/cupping.ts`
  - Input: Supabase server client; `CuppingSession`, `CuppingScores` types
  - Output: Exported functions: `createSession(data)`, `getSessionById(id)`, `listSessions(filters)`, `getSessionsByRoastId(roastId)`
  - Agent: backend

- [ ] TASK-C03: Implement API routes for cupping module
  - Input: `lib/tools/cupping.ts`; Zod schemas
  - Output:
    - `POST /api/cupping/sessions` — Taster + Admin only. Creates session + scores in one transaction.
    - `GET /api/cupping/sessions` — returns all sessions, filterable by date range and origin (joined from roast_records). Paginated.
    - `GET /api/cupping/sessions/[id]` — single session with scores + linked roast summary
    - `GET /api/cupping/by-roast/[roastId]` — all cupping sessions for a specific roast (used by Roasting detail page)
  - Agent: backend
  - Depends on: TASK-C02

### Frontend

- [ ] TASK-C04: Build `app/components/cupping/CuppingForm.tsx` — session creation form
  - Input: `CuppingSession` + `CuppingScores` Zod schema; list of roast records (for linked roast selector)
  - Output: Form with: roast record selector (searchable dropdown of past roasts), session date, 10 SCA attribute sliders/inputs (1–10), free-text tasting notes. Submit: Taster + Admin only. Three UI states: idle, submitting, success.
  - Agent: frontend
  - Depends on: TASK-C01

- [ ] TASK-C05: Build `app/components/cupping/CuppingScoreCard.tsx` — score display component
  - Input: `CuppingScores`
  - Output: Grid showing all 10 SCA attributes with their scores and computed total. Clean, readable layout (not a chart — plain score display for V1).
  - Agent: frontend
  - Depends on: TASK-C01

- [ ] TASK-C06: Build `app/components/cupping/CuppingSessionList.tsx` — sessions list
  - Input: Paginated `CuppingSession[]` with joined origin from roast_records
  - Output: Table with columns: Date, Linked Roast (origin + date), Taster, Overall Score. Filterable by date and coffee origin. Row click → session detail.
  - Agent: frontend
  - Depends on: TASK-C01

- [ ] TASK-C07: Build `app/(dashboard)/cupping/page.tsx` — module landing
  - Input: `AppShell`; `CuppingSessionList`; "New Session" button (Taster + Admin only)
  - Output: Full cupping history list.
  - Agent: frontend
  - Depends on: TASK-C06

- [ ] TASK-C08: Build `app/(dashboard)/cupping/new/page.tsx`
  - Input: `CuppingForm`
  - Output: Full-page form. On success: redirects to session detail.
  - Agent: frontend
  - Depends on: TASK-C04

- [ ] TASK-C09: Build `app/(dashboard)/cupping/[id]/page.tsx` — session detail
  - Input: `CuppingScoreCard`; linked roast summary (origin, date, drop temp)
  - Output: Full session detail with scores + tasting notes + link back to the roast record.
  - Agent: frontend
  - Depends on: TASK-C05

- [ ] TASK-C10: Wire cupping sessions into Roasting detail page `app/(dashboard)/roasting/[id]/page.tsx`
  - Input: `GET /api/cupping/by-roast/[roastId]`; `CuppingScoreCard`
  - Output: Roast detail page shows a list of linked cupping sessions (date, overall score, link to full session). Replaces the placeholder from Roasting TASK-R12.
  - Agent: frontend
  - Depends on: TASK-C03, TASK-C05

### Integration

- [ ] TASK-C11: Wire cupping form to `POST /api/cupping/sessions`
  - Output: Session created in Supabase. Redirect to detail page. Score visible in CuppingScoreCard.
  - Agent: shared
  - Depends on: TASK-C03, TASK-C08

- [ ] TASK-C12: Wire cupping list to `GET /api/cupping/sessions` + detail to `GET /api/cupping/sessions/[id]`
  - Output: List loads real sessions. Filters work. Detail page shows correct scores.
  - Agent: shared
  - Depends on: TASK-C03, TASK-C07, TASK-C09

- [ ] TASK-C13: Verify roast detail page shows linked cupping sessions (cross-module)
  - Output: Navigate to any roast that has cupping sessions → sessions appear. Navigate to a roast with no sessions → empty state shown cleanly.
  - Agent: shared
  - Depends on: TASK-C10, TASK-C11
