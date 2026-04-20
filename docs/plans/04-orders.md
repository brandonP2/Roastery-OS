# Plan: Module 4 — Order Management
**Goal:** Sales Person logs orders linked to inventory lots; status flows Pending → Delivered on a Kanban board; Head Roaster notified in-app on new orders.
**Date:** 2026-04-19
**Status:** WAITING — depends on 00-foundation + 02-inventory gate check passing

## PRD Coverage
FR-17 through FR-22 | US-16 through US-20

## External Dependencies
- @dnd-kit — npm install only, no spike needed (Kanban drag-and-drop)
- Supabase Realtime — already validated in foundation. Used for in-app notifications (FR-18).

## Task List

### Shared

- [ ] TASK-O01: Verify `Order`, `OrderStatusEvent`, `Notification` interfaces in `lib/types.ts`
  - Output:
    - `Order`: id, roastery_id, customer_name, lot_id (FK inventory_lots), quantity_bags, quantity_kg, due_date, current_status, notes, created_by, created_at
    - `OrderStatusEvent`: id, order_id, from_status, to_status, changed_by, changed_at
    - `Notification`: id, roastery_id, recipient_role, message, order_id (nullable), read_at, created_at
    - `OrderStatus` union: `'pending' | 'in_production' | 'ready' | 'delivered'`
  - Agent: shared

### Backend

- [ ] TASK-O02: Write `notify_head_roasters` PostgreSQL trigger in `supabase/migrations/0005_order_trigger.sql`
  - Input: Foundation schema
  - Output: Trigger fires on `orders` INSERT → inserts a `notifications` row for every `profiles` row with `role = 'head_roaster'` in the same roastery.
  - Agent: backend

- [ ] TASK-O03: Apply TASK-O02 migration to Supabase project
  - Agent: backend
  - Depends on: TASK-O02

- [ ] TASK-O04: Implement `lib/tools/orders.ts`
  - Input: Supabase server client; `Order`, `OrderStatusEvent`, `Notification` types
  - Output: Exported functions: `createOrder(data)`, `listOrders(filters)`, `getOrderById(id)`, `updateOrderStatus(orderId, newStatus)`, `getOrderHistory(orderId)`, `getUnreadNotifications(userId)`, `markNotificationRead(notificationId)`
  - Agent: backend

- [ ] TASK-O05: Implement API routes for orders module
  - Input: `lib/tools/orders.ts`; Zod schemas
  - Output:
    - `POST /api/orders` — Sales Person + Admin only. Creates order. Trigger fires notification automatically.
    - `GET /api/orders` — returns all active orders grouped by status (for Kanban). Filterable.
    - `GET /api/orders/[id]` — single order with full status history
    - `PATCH /api/orders/[id]/status` — Sales Person + Admin only. Updates status. Inserts `OrderStatusEvent`.
    - `GET /api/notifications` — returns unread notifications for the calling user
    - `PATCH /api/notifications/[id]/read` — marks a notification read
  - Agent: backend
  - Depends on: TASK-O04

- [ ] TASK-O06: Set up Supabase Realtime subscription for notifications
  - Input: `lib/supabase/client.ts`; `notifications` table
  - Output: `lib/hooks/useNotifications.ts` — React hook that subscribes to `notifications` table INSERT events filtered by `recipient_role` and current user's role. Exposes `unreadCount` and `notifications[]`. Realtime updates without page refresh.
  - Agent: backend
  - Depends on: TASK-O03

### Frontend

- [ ] TASK-O07: Install @dnd-kit — `npm install @dnd-kit/core @dnd-kit/sortable`
  - Output: Package in `package.json`, import confirmed working
  - Agent: shared

- [ ] TASK-O08: Build `app/components/orders/OrderForm.tsx` — new order form
  - Input: `Order` Zod schema; inventory lots list (for coffee selector dropdown)
  - Output: Form fields: Customer Name, Coffee (dropdown from inventory lots), Quantity Bags, Quantity kg, Due Date, Notes. Zod client-side validation. Three UI states: idle, submitting, success.
  - Agent: frontend
  - Depends on: TASK-O01

- [ ] TASK-O09: Build `app/components/orders/OrderCard.tsx` — single order card for Kanban
  - Input: `Order`
  - Output: Card showing: Customer, Coffee, Quantity, Due Date, status badge. Drag handle. Click → order detail modal or page.
  - Agent: frontend
  - Depends on: TASK-O01

- [ ] TASK-O10: Build `app/components/orders/KanbanBoard.tsx` — order status board
  - Input: `Order[]` (grouped by status); @dnd-kit
  - Output: Four columns: Pending, In Production, Ready, Delivered. Orders rendered as `OrderCard` components. Drag-and-drop between columns calls `PATCH /api/orders/[id]/status`. Optimistic UI update on drag.
  - Agent: frontend
  - Depends on: TASK-O07, TASK-O09

- [ ] TASK-O11: Build `app/components/orders/OrderHistory.tsx` — status change timeline
  - Input: `OrderStatusEvent[]`
  - Output: Chronological list of status transitions with timestamp and who made the change.
  - Agent: frontend
  - Depends on: TASK-O01

- [ ] TASK-O12: Build `app/components/AppNotificationBell.tsx` — in-app notification indicator
  - Input: `useNotifications` hook from TASK-O06
  - Output: Bell icon in AppShell header. Badge showing unread count. Clicking opens dropdown listing recent unread notifications (message + timestamp). Clicking a notification marks it read and navigates to the order.
  - Agent: frontend
  - Depends on: TASK-O06

- [ ] TASK-O13: Build `app/(dashboard)/orders/page.tsx` — module landing (Kanban board)
  - Input: `AppShell`; `KanbanBoard`; "New Order" button (Sales Person + Admin only)
  - Output: Full Kanban board. Role check enforced in UI.
  - Agent: frontend
  - Depends on: TASK-O10

- [ ] TASK-O14: Build `app/(dashboard)/orders/new/page.tsx`
  - Input: `OrderForm`
  - Output: Full-page form. On success: redirects to Kanban board.
  - Agent: frontend
  - Depends on: TASK-O08

- [ ] TASK-O15: Build `app/(dashboard)/orders/[id]/page.tsx` — order detail
  - Input: `OrderCard` (full view); `OrderHistory`
  - Output: Full order detail with all fields + complete status history timeline.
  - Agent: frontend
  - Depends on: TASK-O09, TASK-O11

- [ ] TASK-O16: Wire `AppNotificationBell` into `AppShell`
  - Input: `AppNotificationBell` from TASK-O12
  - Output: Bell visible in header for all roles. Head Roaster sees real-time notification count update when a new order is created (no page refresh needed).
  - Agent: frontend
  - Depends on: TASK-O12

### Integration

- [ ] TASK-O17: Wire order form to `POST /api/orders`
  - Output: Order created. Notification row inserted for Head Roaster roles. Bell updates in real time.
  - Agent: shared
  - Depends on: TASK-O05, TASK-O14, TASK-O16

- [ ] TASK-O18: Wire Kanban board to `GET /api/orders` + drag-and-drop to `PATCH /api/orders/[id]/status`
  - Output: Board loads real orders. Dragging a card updates status in Supabase. `OrderStatusEvent` recorded. Optimistic update reverts on API error.
  - Agent: shared
  - Depends on: TASK-O05, TASK-O13

- [ ] TASK-O19: Wire order detail to `GET /api/orders/[id]` + history to `OrderStatusEvent[]`
  - Output: Detail page shows full order + complete status history.
  - Agent: shared
  - Depends on: TASK-O05, TASK-O15
