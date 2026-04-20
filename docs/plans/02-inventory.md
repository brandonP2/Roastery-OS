# Plan: Module 2 — Inventory
**Goal:** Warehouse Manager sees real-time lot stock, auto-deducted after each roast, with manual adjustments and low-stock alerts.
**Date:** 2026-04-19
**Status:** WAITING — depends on 00-foundation + 01-roasting (atomic RPC) gate check passing

## PRD Coverage
FR-07 through FR-11 | US-06 through US-10

## Note
The atomic inventory deduction (FR-08, NFR-03) is implemented in the Roasting plan (TASK-R02 — `submit_roast_and_deduct_inventory` RPC). This module adds manual stock management and the dashboard view on top of that.

## Task List

### Shared

- [ ] TASK-I01: Verify `InventoryLot` and `StockMovement` interfaces in `lib/types.ts` are complete
  - Output: Both interfaces include all FR-07 fields (origin, farm/producer, processing method, purchase date, bag count, weight per bag, initial weight, current weight in kg + computed lb). `StockMovement` includes: lot_id, delta_kg, reason, source (roast_id | manual), created_at.
  - Agent: shared

### Backend

- [ ] TASK-I02: Implement `lib/tools/inventory.ts`
  - Input: Supabase server client; `InventoryLot`, `StockMovement` types
  - Output: Exported functions: `listLots()`, `getLotById(id)`, `addLot(data)`, `adjustStock(lotId, deltaKg, reason)`, `getLotHistory(lotId)`, `setLowStockThreshold(lotId, thresholdKg)`
  - Agent: backend

- [ ] TASK-I03: Implement API routes for inventory module
  - Input: `lib/tools/inventory.ts`; Zod schemas
  - Output:
    - `GET /api/inventory/lots` — returns all lots with current weight (kg + lb computed)
    - `POST /api/inventory/lots` — Warehouse Manager only. Creates new lot (incoming shipment).
    - `GET /api/inventory/lots/[id]/history` — returns `StockMovement[]` for a lot (all additions + deductions with timestamps and source)
    - `POST /api/inventory/lots/[id]/adjust` — Warehouse Manager only. Manual adjustment with reason note. Inserts `StockMovement` record.
    - `PATCH /api/inventory/lots/[id]/threshold` — Warehouse Manager only. Sets low-stock threshold.
  - Agent: backend
  - Depends on: TASK-I02

### Frontend

- [ ] TASK-I04: Build `app/components/inventory/InventoryTable.tsx` — lots dashboard
  - Input: `InventoryLot[]`
  - Output: Table with columns: Origin, Farm, Processing Method, Current Stock (kg / lb), Bags Remaining, Low-Stock Alert badge (red if below threshold). Sortable columns. Low-stock lots highlighted.
  - Agent: frontend
  - Depends on: TASK-I01

- [ ] TASK-I05: Build `app/components/inventory/AddLotForm.tsx` — new lot arrival form
  - Input: `InventoryLot` Zod schema
  - Output: Form for all FR-07 fields. Required validation. Three UI states: idle, submitting, success.
  - Agent: frontend
  - Depends on: TASK-I01

- [ ] TASK-I06: Build `app/components/inventory/AdjustStockForm.tsx` — manual stock adjustment
  - Input: Lot ID; current weight
  - Output: Input for adjustment amount (positive = add, negative = remove) + required reason text field. Shows resulting new weight before confirming.
  - Agent: frontend

- [ ] TASK-I07: Build `app/components/inventory/StockHistoryLog.tsx` — movement history
  - Input: `StockMovement[]`
  - Output: Chronological list showing: timestamp, delta (+ or -), reason/source, resulting balance. Source links to roast record if source is a roast_id.
  - Agent: frontend
  - Depends on: TASK-I01

- [ ] TASK-I08: Build `app/(dashboard)/inventory/page.tsx` — module landing page
  - Input: `AppShell`; `InventoryTable`; "Add New Lot" button (Warehouse Manager only)
  - Output: Full inventory dashboard. Role check: Add Lot button only visible to Warehouse Manager + Admin.
  - Agent: frontend
  - Depends on: TASK-I04

- [ ] TASK-I09: Build `app/(dashboard)/inventory/[id]/page.tsx` — lot detail + history page
  - Input: `StockHistoryLog`; `AdjustStockForm`; `LowStockThreshold` setting input
  - Output: Lot detail (all FR-07 fields). Stock history log. Adjust Stock form (Warehouse Manager only). Threshold setting (Warehouse Manager only).
  - Agent: frontend
  - Depends on: TASK-I06, TASK-I07

### Integration

- [ ] TASK-I10: Wire inventory table to `GET /api/inventory/lots`
  - Output: Table shows real lots. Low-stock alert badge fires correctly when current weight < threshold.
  - Agent: shared
  - Depends on: TASK-I03, TASK-I08

- [ ] TASK-I11: Wire Add Lot form to `POST /api/inventory/lots`
  - Output: New lot appears in table after submission.
  - Agent: shared
  - Depends on: TASK-I03, TASK-I05

- [ ] TASK-I12: Wire lot detail page to history + adjust endpoints
  - Output: Stock history loads. Manual adjustment creates a `StockMovement` row visible in history immediately.
  - Agent: shared
  - Depends on: TASK-I03, TASK-I09

- [ ] TASK-I13: Verify atomic deduction — submit a roast and confirm inventory_lots.current_weight_kg decreases correctly
  - Output: Cross-module integration confirmed. Roast submit → inventory deducts → stock history log shows roast as source.
  - Agent: shared
  - Depends on: TASK-I10, Roasting TASK-R13
