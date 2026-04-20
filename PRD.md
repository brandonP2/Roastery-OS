# Product Requirements Document
## Coffee Roastery Management Platform — V1

**Version:** 1.0  
**Date:** 2026-04-19  
**Status:** Draft

---

## 1. Introduction / Overview

A small coffee roastery currently operates on paper logs and institutional memory. Roast profiles live in the head roaster's mind and cannot be recreated. Inventory is tracked on a physical sheet accessible only at the roastery. Orders and sales data exist in separate places with no unified view.

This web application replaces paper and memory with a single, role-aware digital system accessible from any computer. It gives every team member visibility into their domain, connects roast data to flavor outcomes, and ensures nothing is ever lost or unrecorded.

**Value proposition:**  
A roastery team logs a batch → the system records it, deducts inventory, links it to cupping scores, and notifies the sales team — all in one place.

**V1 scope:** Single roastery, desktop-first web application, manual data entry.  
**Future scope:** Multi-tenant SaaS, mobile support, real-time sensor integration.

---

## 2. Goals / Objectives

| # | Goal | Target | Timeframe |
|---|------|--------|-----------|
| G1 | Every roast batch is digitally recorded | 100% of batches logged (zero unrecorded) | From day 1 of launch |
| G2 | Inventory discrepancy eliminated | <2% variance between system and physical stock | Within 1 month of launch |
| G3 | Order fulfillment errors eliminated | Zero missed or incorrect orders | Within 1 month of launch |
| G4 | Full operational history available | All roasts, cupping sessions, and orders searchable | Ongoing |
| G5 | Any team member can recreate a past roast | Given a past roast ID, any roaster can replicate it | From day 1 of launch |

---

## 3. Target Audience / User Personas

### 3.1 Head Roaster
- **Context:** Works at the roastery, seated at a desktop next to or near the roasting machine.
- **Goal:** Log every batch with full detail, reference past roasts to replicate successful profiles.
- **Pain today:** All knowledge is in their head — if they leave, it's gone. No way to compare today's roast to last week's.
- **Needs:** Fast roast logging form, visual comparison of current vs. past checkpoint data, searchable roast history.

### 3.2 Warehouse Manager
- **Context:** Works in the storage/production area, desktop access.
- **Goal:** Know exactly how much green coffee is available at any moment without counting sacks.
- **Pain today:** Paper inventory sheet is only readable in person. Stock surprises happen.
- **Needs:** Real-time inventory dashboard, automatic deduction after each roast, manual adjustment capability, low-stock alerts.

### 3.3 Sales Person
- **Context:** May work remotely or in an office, desktop access.
- **Goal:** Log incoming orders and ensure the roasting team fulfills them on time.
- **Pain today:** Orders tracked in separate tools (notes, messages). No unified view. Roasters miss orders.
- **Needs:** Order entry form, order status board, automatic notification to roasting team when an order is created.

### 3.4 Taster (Cupping Specialist)
- **Context:** Works at the roastery during cupping sessions, desktop access.
- **Goal:** Score coffee batches and link flavor outcomes to roast profiles.
- **Pain today:** Notes on napkins and notebooks — no connection to the roast that produced the coffee.
- **Needs:** Simple scoring form (1–10 per attribute), ability to link a cupping session to a specific roast record.

### 3.5 Admin
- **Context:** Owner or operations manager.
- **Goal:** Full visibility and control over all data and users.
- **Needs:** Access to all four modules with read/write permissions, user management (invite, assign roles, deactivate).

---

## 4. Role Permissions Matrix

| Module | Head Roaster | Warehouse Manager | Sales Person | Taster | Admin |
|---|---|---|---|---|---|
| Roasting (Copilot) | Full | View | — | View | Full |
| Inventory | View | Full | View | — | Full |
| Cupping / Tasting | View | — | View | Full | Full |
| Orders | — | View | Full | — | Full |
| User Management | — | — | — | — | Full |

**Legend:** Full = create, edit, delete, view. View = read-only. — = no access.

---

## 5. User Stories / Use Cases

### Module 1 — Roasting Copilot

- **US-01:** As a Head Roaster, I want to log a new roast batch by filling in a form so that the data is permanently recorded and not lost when I finish my shift.
- **US-02:** As a Head Roaster, I want to view a checkpoint chart comparing my current roast to a past roast so that I can replicate a successful profile.
- **US-03:** As a Head Roaster, I want to search past roast records by date, coffee origin, or processing method so that I can find a specific batch quickly.
- **US-04:** As a Head Roaster, I want the system to automatically notify inventory when a batch is complete so that I don't have to update stock manually.
- **US-05:** As any team member with view access, I want to browse the roast history so that I understand what has been produced.

### Module 2 — Inventory

- **US-06:** As a Warehouse Manager, I want to see the current stock of each green coffee lot (origin, processing method, quantity in kg) so that I know what's available without going to the storage room.
- **US-07:** As a Warehouse Manager, I want inventory to automatically deduct the green coffee weight used after a roast is logged so that I don't have to update it manually.
- **US-08:** As a Warehouse Manager, I want to manually add new stock (incoming shipments) with lot details so that the system stays accurate.
- **US-09:** As a Warehouse Manager, I want to receive a low-stock alert when a lot drops below a configurable threshold so that I can reorder in time.
- **US-10:** As a Sales Person, I want to view current inventory so that I know what coffees are available to sell.

### Module 3 — Cupping / Tasting

- **US-11:** As a Taster, I want to create a cupping session linked to a specific roast record so that flavor scores are connected to the exact roast that produced them.
- **US-12:** As a Taster, I want to score coffee on individual attributes (e.g., acidity, sweetness, bitterness, body, overall) on a 1–10 scale so that scores are structured and comparable.
- **US-13:** As a Taster, I want to add free-text tasting notes to a session so that I can describe nuanced flavors beyond numbers.
- **US-14:** As a Head Roaster, I want to view cupping scores linked to my roasts so that I understand how my roasting decisions affect flavor.
- **US-15:** As a Sales Person, I want to view cupping scores so that I can describe the coffee accurately to customers.

### Module 4 — Order Management

- **US-16:** As a Sales Person, I want to log a new order (customer name, coffee, quantity, due date) so that it is visible to the whole team.
- **US-17:** As a Sales Person, I want the system to automatically notify the Head Roaster when a new order is created so that nothing is missed.
- **US-18:** As a Sales Person, I want to update an order's status (Pending → In Production → Ready → Delivered) so that I can track fulfillment progress.
- **US-19:** As a Warehouse Manager, I want to view pending orders so that I can plan stock needs in advance.
- **US-20:** As an Admin, I want to view all orders and their history so that I have a complete picture of sales activity.

### User Management

- **US-21:** As an Admin, I want to invite team members by email and assign them a role so that each person gets the right level of access.
- **US-22:** As an Admin, I want to deactivate a user account so that former employees lose access immediately.

---

## 6. Functional Requirements

### 6.1 Roasting Copilot

| ID | Requirement |
|----|-------------|
| FR-01 | The system shall provide a roast logging form with the following fields: Date, Coffee Origin, Processing Method, Green Coffee Weight (kg), Roaster Used, Charge Temperature (°C), Turning Point (min), First Crack (min), Drop Time / End Time (min), Drop Temperature (°C), Final Bean Weight (kg), Notes (free text), Flavor Notes (free text). |
| FR-02 | All fields except Notes and Flavor Notes shall be required to submit a roast record. |
| FR-03 | On submission, the system shall automatically trigger an inventory deduction of the logged Green Coffee Weight from the corresponding coffee lot. |
| FR-04 | The system shall display a checkpoint chart for each roast record, plotting: Charge Temp → Turning Point → First Crack → Drop Temp as connected data points over time (minutes). |
| FR-05 | When viewing a roast record, the user shall be able to select any past roast of the same coffee origin as a "ghost" overlay on the checkpoint chart. |
| FR-06 | The system shall provide a searchable, filterable list of all roast records (filter by: date range, coffee origin, processing method, roaster used). |

### 6.2 Inventory

| ID | Requirement |
|----|-------------|
| FR-07 | The system shall maintain a stock record per coffee lot, including: Origin, Farm/Producer, Processing Method, Purchase Date, Bag/Sack Count, Weight per Bag, Initial Total Weight, Current Total Weight. Weight shall be stored in kg but displayed in both kg and lb. |
| FR-08 | The system shall automatically deduct green coffee weight from the correct lot when a roast record is submitted. |
| FR-09 | The Warehouse Manager shall be able to manually add stock (new lot arrival) and manually adjust existing stock quantities with a reason note. |
| FR-10 | The system shall display a running stock history log per lot (all deductions and additions with timestamps and source). |
| FR-11 | The system shall display a visible low-stock alert when any lot's current weight falls below 100 kg. The Warehouse Manager shall be able to override this threshold per lot. |

### 6.3 Cupping / Tasting

| ID | Requirement |
|----|-------------|
| FR-12 | The system shall allow the Taster to create a cupping session linked to an existing roast record. |
| FR-13 | Each cupping session shall include scores (1–10) for the following SCA attributes: Fragrance/Aroma, Flavor, Aftertaste, Acidity, Body, Balance, Sweetness, Clean Cup, Uniformity, Overall. |
| FR-14 | Each cupping session shall include a free-text tasting notes field. |
| FR-15 | Cupping sessions shall be viewable from within the linked roast record. |
| FR-16 | The system shall provide a list of all cupping sessions, filterable by date and coffee origin. |

### 6.4 Order Management

| ID | Requirement |
|----|-------------|
| FR-17 | The system shall allow the Sales Person to create an order with: Customer Name, Coffee (linked to inventory lot), Quantity (number of bags and/or weight in kg or lb), Due Date, Notes. |
| FR-18 | On order creation, the system shall send an in-app notification to all users with the Head Roaster role. |
| FR-19 | Orders shall have the following status workflow: Pending → In Production → Ready → Delivered. |
| FR-20 | The Sales Person shall be able to update the status of any order. |
| FR-21 | The system shall display an order board showing all active orders grouped by status. |
| FR-22 | The system shall maintain a complete order history including status change timestamps. |

### 6.5 User Management

| ID | Requirement |
|----|-------------|
| FR-23 | The Admin shall be able to invite users via email. Invited users receive a link to set their password. |
| FR-24 | The Admin shall be able to assign one role per user: Head Roaster, Warehouse Manager, Sales Person, Taster, or Admin. |
| FR-25 | The Admin shall be able to deactivate a user account, immediately revoking access. |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-01 | Platform | Web application. Desktop browsers only for V1 (Chrome, Firefox, Safari — latest 2 versions). |
| NFR-02 | Performance | All pages shall load in under 3 seconds on a standard broadband connection. |
| NFR-03 | Data integrity | All roast submissions shall be atomic — if the inventory deduction fails, the roast record shall not be saved (or vice versa). |
| NFR-04 | Security | All routes shall require authentication. Role-based access control enforced server-side — not just on the frontend. |
| NFR-05 | Security | User passwords shall be hashed. No plain-text credentials stored. |
| NFR-06 | Reliability | Data shall be persisted to a managed cloud database with daily backups. |
| NFR-07 | Usability | Forms shall validate input in real time and show clear error messages. No cryptic errors exposed to users. |
| NFR-08 | Scalability | V1 architecture shall be designed with multi-tenancy in mind (data isolation per roastery) even if only one roastery is active at launch. |
| NFR-09 | History | All records (roasts, inventory changes, orders, cupping sessions) shall be permanent and non-deletable by non-admin users. Admins may archive but not hard-delete. |

---

## 8. Design Considerations

- **Desktop-first layout.** No mobile optimization required for V1.
- **Dashboard on login.** Each role should land on a home dashboard showing the modules relevant to them.
- **Consistent data tables.** All list views (roasts, inventory lots, orders, cupping sessions) should follow the same table pattern: sortable columns, search bar, filters, pagination.
- **Checkpoint chart.** A simple line chart (e.g., using Chart.js or Recharts) plotting temperature/time checkpoints. Ghost curve displayed as a dashed line in a secondary color.
- **Order board.** A Kanban-style board with columns for each order status is preferred over a flat list.
- **Mockups:** Not yet available. To be produced in Phase 3.

---

## 9. Success Metrics

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Roast record coverage | 100% of batches logged | Zero sessions end without a submitted roast record |
| Inventory accuracy | <2% variance vs. physical count | Monthly physical audit vs. system stock |
| Order fulfillment errors | 0 missed or incorrect orders per month | Order status history log |
| Data history completeness | All records accessible and searchable | Spot audit: any past roast retrievable in <30 seconds |
| User adoption | All team roles actively using their module | All 5 role types log at least one action per week within 30 days of launch |

---

## 10. Open Questions / Future Considerations

### Open Questions
*All open questions resolved — none remaining.*

### Future Considerations (explicitly out of scope for V1)
- **FC-01:** Mobile-responsive design.
- **FC-02:** Real-time sensor / hardware integration for automatic temperature capture.
- **FC-03:** Multi-tenant SaaS architecture (multiple roastery accounts).
- **FC-04:** E-commerce platform integration (Shopify, WooCommerce) for automatic order import.
- **FC-05:** Exportable reports (PDF/CSV) for roast history, inventory, and sales.
- **FC-06:** Customer-facing portal or coffee traceability page.
- **FC-07:** Roast batch cost calculation (green coffee cost per kg → finished product cost).
- **FC-08:** Email notifications to Head Roaster when a new order is created.

---

*Document prepared through guided requirements elicitation session — 2026-04-19.*
