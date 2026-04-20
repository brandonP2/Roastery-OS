import { z } from "zod";

// --- Shared ---

export const userRoleSchema = z.enum([
  "head_roaster",
  "warehouse_manager",
  "sales_person",
  "taster",
  "admin",
]);

export const orderStatusSchema = z.enum([
  "pending",
  "in_production",
  "ready",
  "delivered",
]);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");

// --- Auth / User Management ---

export const inviteUserSchema = z.object({
  email: z.string().email().max(254),
  role: userRoleSchema,
});
export type InviteUserRequest = z.infer<typeof inviteUserSchema>;

export const deactivateUserSchema = z.object({
  user_id: z.string().uuid(),
});
export type DeactivateUserRequest = z.infer<typeof deactivateUserSchema>;

export const acceptInviteSchema = z.object({
  password: z.string().min(8).max(128),
});
export type AcceptInviteRequest = z.infer<typeof acceptInviteSchema>;

// --- Module 1: Roasting ---

export const submitRoastSchema = z.object({
  lot_id: z.string().uuid(),
  date: isoDate,
  coffee_origin: z.string().min(1).max(100),
  processing_method: z.string().min(1).max(100),
  green_weight_kg: z.number().positive().max(1000),
  roaster_used: z.string().min(1).max(100),
  charge_temp_c: z.number().min(0).max(500),
  turning_point_min: z.number().min(0).max(60),
  first_crack_min: z.number().min(0).max(60),
  drop_time_min: z.number().min(0).max(60),
  drop_temp_c: z.number().min(0).max(500),
  final_bean_weight_kg: z.number().positive().max(1000),
  notes: z.string().max(2000).optional(),
  flavor_notes: z.string().max(2000).optional(),
});
export type SubmitRoastRequest = z.infer<typeof submitRoastSchema>;

export const listRoastsSchema = z.object({
  date_from: isoDate.optional(),
  date_to: isoDate.optional(),
  coffee_origin: z.string().max(100).optional(),
  processing_method: z.string().max(100).optional(),
  roaster_used: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListRoastsQuery = z.infer<typeof listRoastsSchema>;

// --- Module 2: Inventory ---

export const addLotSchema = z.object({
  origin: z.string().min(1).max(100),
  farm_producer: z.string().max(100).optional(),
  processing_method: z.string().min(1).max(100),
  purchase_date: isoDate,
  bag_count: z.number().int().positive().max(10000),
  weight_per_bag_kg: z.number().positive().max(1000),
  low_stock_threshold_kg: z.number().positive().max(10000).default(100),
});
export type AddLotRequest = z.infer<typeof addLotSchema>;

export const adjustStockSchema = z.object({
  delta_kg: z.number().min(-10000).max(10000).refine((v) => v !== 0, {
    message: "Adjustment cannot be zero",
  }),
  reason: z.string().min(1).max(500),
});
export type AdjustStockRequest = z.infer<typeof adjustStockSchema>;

export const setThresholdSchema = z.object({
  low_stock_threshold_kg: z.number().positive().max(10000),
});
export type SetThresholdRequest = z.infer<typeof setThresholdSchema>;

// --- Module 3: Cupping ---

const scaScore = z.number().int().min(1).max(10);

export const createCuppingSessionSchema = z.object({
  roast_record_id: z.string().uuid(),
  session_date: isoDate,
  tasting_notes: z.string().max(2000).optional(),
  scores: z.object({
    fragrance_aroma: scaScore,
    flavor: scaScore,
    aftertaste: scaScore,
    acidity: scaScore,
    body: scaScore,
    balance: scaScore,
    sweetness: scaScore,
    clean_cup: scaScore,
    uniformity: scaScore,
    overall: scaScore,
  }),
});
export type CreateCuppingSessionRequest = z.infer<typeof createCuppingSessionSchema>;

export const listCuppingSessionsSchema = z.object({
  date_from: isoDate.optional(),
  date_to: isoDate.optional(),
  coffee_origin: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListCuppingSessionsQuery = z.infer<typeof listCuppingSessionsSchema>;

// --- Module 4: Orders ---

export const createOrderSchema = z.object({
  customer_name: z.string().min(1).max(200),
  lot_id: z.string().uuid(),
  quantity_bags: z.number().int().positive().max(100000).nullable().optional(),
  quantity_kg: z.number().positive().max(100000).nullable().optional(),
  due_date: isoDate,
  notes: z.string().max(2000).optional(),
}).refine(
  (data) => data.quantity_bags != null || data.quantity_kg != null,
  { message: "At least one of quantity_bags or quantity_kg is required" }
);
export type CreateOrderRequest = z.infer<typeof createOrderSchema>;

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});
export type UpdateOrderStatusRequest = z.infer<typeof updateOrderStatusSchema>;
