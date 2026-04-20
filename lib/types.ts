// --- Core enums / unions ---

export type UserRole =
  | "head_roaster"
  | "warehouse_manager"
  | "sales_person"
  | "taster"
  | "admin";

export type OrderStatus = "pending" | "in_production" | "ready" | "delivered";

export type StockMovementSource = "roast" | "manual" | "initial";

// --- Auth / Users ---

export interface Roastery {
  id: string;
  name: string;
  created_at: string;
}

export interface Profile {
  id: string; // matches auth.users.id
  roastery_id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  deactivated_at: string | null;
  created_at: string;
}

// --- Module 1: Roasting Copilot (FR-01 through FR-06) ---

export interface RoastRecord {
  id: string;
  roastery_id: string;
  roaster_id: string; // Profile.id
  lot_id: string; // InventoryLot.id
  date: string; // ISO date YYYY-MM-DD
  coffee_origin: string;
  processing_method: string;
  green_weight_kg: number;
  roaster_used: string;
  charge_temp_c: number;
  turning_point_min: number;
  first_crack_min: number;
  drop_time_min: number;
  drop_temp_c: number;
  final_bean_weight_kg: number;
  notes: string | null;
  flavor_notes: string | null;
  archived_at: string | null;
  created_at: string;
}

// Checkpoint datapoints for the chart (FR-04)
export interface CheckpointData {
  roast_record_id: string;
  charge_temp_c: number;
  turning_point_min: number;
  first_crack_min: number;
  drop_time_min: number;
  drop_temp_c: number;
}

// Normalized point for Recharts plotting
export interface ChartPoint {
  time_min: number;
  temp_c: number;
  label: string;
}

export interface RoastFilter {
  date_from?: string;
  date_to?: string;
  coffee_origin?: string;
  processing_method?: string;
  roaster_used?: string;
  page?: number;
  per_page?: number;
}

// --- Module 2: Inventory (FR-07 through FR-11) ---

export interface InventoryLot {
  id: string;
  roastery_id: string;
  origin: string;
  farm_producer: string | null;
  processing_method: string;
  purchase_date: string; // ISO date
  bag_count: number;
  weight_per_bag_kg: number;
  initial_total_weight_kg: number;
  current_weight_kg: number;
  low_stock_threshold_kg: number; // default 100
  archived_at: string | null;
  created_at: string;
}

export interface StockMovement {
  id: string;
  lot_id: string;
  roastery_id: string;
  delta_kg: number; // positive = addition, negative = deduction
  reason: string;
  source: StockMovementSource;
  roast_record_id: string | null; // set when source = 'roast'
  created_by: string; // Profile.id
  created_at: string;
}

// --- Module 3: Cupping / Tasting (FR-12 through FR-16) ---

export interface CuppingSession {
  id: string;
  roastery_id: string;
  roast_record_id: string;
  taster_id: string; // Profile.id
  session_date: string; // ISO date
  tasting_notes: string | null;
  archived_at: string | null;
  created_at: string;
}

// All 10 SCA attributes (FR-13)
export interface CuppingScores {
  id: string;
  session_id: string;
  fragrance_aroma: number; // 1–10
  flavor: number;
  aftertaste: number;
  acidity: number;
  body: number;
  balance: number;
  sweetness: number;
  clean_cup: number;
  uniformity: number;
  overall: number;
}

export interface CuppingFilter {
  date_from?: string;
  date_to?: string;
  coffee_origin?: string;
  page?: number;
  per_page?: number;
}

// --- Module 4: Order Management (FR-17 through FR-22) ---

export interface Order {
  id: string;
  roastery_id: string;
  customer_name: string;
  lot_id: string; // InventoryLot.id
  quantity_bags: number | null;
  quantity_kg: number | null;
  due_date: string; // ISO date
  current_status: OrderStatus;
  notes: string | null;
  created_by: string; // Profile.id
  archived_at: string | null;
  created_at: string;
}

export interface OrderStatusEvent {
  id: string;
  order_id: string;
  roastery_id: string;
  from_status: OrderStatus | null; // null on initial creation event
  to_status: OrderStatus;
  changed_by: string; // Profile.id
  changed_at: string;
}

export interface Notification {
  id: string;
  roastery_id: string;
  recipient_role: UserRole;
  message: string;
  order_id: string | null;
  read_at: string | null;
  created_at: string;
}

// --- API response wrappers ---

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

export interface ApiError {
  error: string;
}

// --- Type guards ---

const VALID_ROLES: readonly UserRole[] = [
  "head_roaster",
  "warehouse_manager",
  "sales_person",
  "taster",
  "admin",
];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (VALID_ROLES as readonly string[]).includes(value);
}
