# Plan: Module 5 — User Management
**Goal:** Admin can invite team members by email with a role, and deactivate accounts to immediately revoke access.
**Date:** 2026-04-19
**Status:** WAITING — depends on 00-foundation gate check passing (invite + deactivate API routes already scaffolded there)

## PRD Coverage
FR-23 through FR-25 | US-21 through US-22

## Note
The API routes (`/api/auth/invite` and `/api/auth/deactivate`) and the Supabase `profiles` trigger are built in the foundation plan (TASK-10, TASK-11, TASK-06). This plan covers the Admin UI only.

## Task List

### Frontend

- [ ] TASK-U01: Build `app/components/admin/UserTable.tsx` — user list
  - Input: `Profile[]` (id, email, role, created_at, deactivated_at)
  - Output: Table with columns: Email, Role, Status (Active/Deactivated), Joined Date. Role badge. "Deactivate" button (disabled for already-deactivated users). Admin-only component.
  - Agent: frontend

- [ ] TASK-U02: Build `app/components/admin/InviteUserForm.tsx` — invite form
  - Input: Zod schema (email, role)
  - Output: Form with email input + role selector dropdown (all 5 roles). Submit: calls `POST /api/auth/invite`. Three UI states: idle, submitting, success (shows "Invite sent to [email]").
  - Agent: frontend

- [ ] TASK-U03: Build `app/components/admin/DeactivateConfirmModal.tsx` — confirmation dialog
  - Input: User email + id
  - Output: Modal with warning copy ("This will immediately revoke [email]'s access") and Confirm / Cancel buttons. On confirm: calls `POST /api/auth/deactivate`. On success: table row updates to Deactivated status.
  - Agent: frontend
  - Depends on: TASK-U01

- [ ] TASK-U04: Build `app/(dashboard)/admin/users/page.tsx` — User Management page
  - Input: `AppShell`; `UserTable`; `InviteUserForm`; `DeactivateConfirmModal`
  - Output: Admin-only page. Table of all users. "Invite New User" form above or in a side panel. Deactivate button on each row opens confirmation modal.
  - Agent: frontend
  - Depends on: TASK-U01, TASK-U02, TASK-U03

### Backend

- [ ] TASK-U05: Implement `GET /api/admin/users` route
  - Input: `lib/supabase/admin.ts` (service role needed to list all auth users)
  - Output: Returns `Profile[]` for all users in the roastery. Admin-only (returns 403 otherwise).
  - Agent: backend

### Integration

- [ ] TASK-U06: Wire user table to `GET /api/admin/users`
  - Output: Table shows real user list with correct roles and statuses.
  - Agent: shared
  - Depends on: TASK-U04, TASK-U05

- [ ] TASK-U07: Wire invite form to `POST /api/auth/invite` (foundation TASK-10)
  - Output: Invite sent. User receives Supabase magic link email. After clicking link and setting password, user appears in table with assigned role.
  - Agent: shared
  - Depends on: TASK-U04

- [ ] TASK-U08: Wire deactivate modal to `POST /api/auth/deactivate` (foundation TASK-11)
  - Output: Deactivated user immediately loses ability to log in. Table row shows "Deactivated" status. If deactivated user is currently logged in, their next request is rejected by middleware (Supabase bans the token).
  - Agent: shared
  - Depends on: TASK-U04
