/**
 * Response shapes of the POS backend, captured from live responses.
 * Fields marked optional are either absent on some endpoints or not yet
 * provided by the backend (see the backend contract checklist in README).
 */

export interface ApiEnvelope<T> {
  data: T | null;
  success: boolean;
  message: string;
  status_code: string;
}

export interface ValidationErrorData {
  errorList?: string[];
}

export interface Outlet {
  id: string;
  name: string;
  slug?: string;
  phone?: string;
  phone_country_code?: string;
  street_address_1?: string;
  street_address_2?: string;
  city?: string;
  zip_code?: string;
  province?: string;
  landmark?: string;
  country_code?: string;
  currency?: string;
  /** Sales tax in basis points, e.g. 825 = 8.25%. */
  tax_rate_bps?: number;
  is_published?: boolean;
  /** Not yet provided by the backend. */
  cuisine?: string;
  /** Not yet provided by the backend. */
  description?: string;
  /** Not yet provided by the backend. */
  distance_km?: number;
}

export interface OutletListData {
  outletList: Outlet[] | null;
}

export interface OutletDetailsData {
  outletDetails: Outlet;
}

export interface Category {
  id: string;
  name: string;
  sort_order?: number;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description?: string;
  /** Major currency units, e.g. 16.5 */
  price: number;
  image_url?: string;
  dietary_tags?: string[] | null;
  is_available: boolean;
}

export interface TableInfo {
  id: string;
  table_number: string;
}

export interface MenuData {
  dishList: Dish[] | null;
  /** Not yet provided by the backend. */
  categoryList?: Category[] | null;
  /** Not yet provided by the backend. */
  table?: TableInfo | null;
  /** Not yet provided by the backend. */
  restaurant_id?: string;
}

export type SessionStatus = 'open' | 'closed';
export type PaymentStatus = 'unpaid' | 'paid';
export type SessionClosedReason = 'payment' | 'admin';

export interface Session {
  id: string;
  restaurant_id: string;
  table_id: string;
  status: SessionStatus;
  payment_status: PaymentStatus;
  closed_reason?: SessionClosedReason | string;
  closed_by?: string;
  opened_at: string;
  closed_at?: string;
  created_at: string;
  updated_at: string;
  /** Not yet provided by the backend. */
  table_number?: string;
}

export const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'served', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  id: string;
  order_id: string;
  dish_id: string;
  dish_name_snapshot: string;
  unit_price_cents: number;
  quantity: number;
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_id: string;
  ticket_number: number;
  status: OrderStatus;
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[] | null;
}

export interface SessionStartData {
  session: Session;
}

export interface SessionDetailData {
  session: Session;
  orderList: Order[] | null;
}

export interface OrderAddData {
  order: Order;
}

export interface SessionPayData {
  session: Session;
}

export interface CustomerOtpData {
  /** Only returned by non-production backends. */
  otp?: string;
  status_code: string;
}

export interface CustomerVerifyData {
  name: string;
  token: string;
}

export interface OrderLineInput {
  dish_id: string;
  quantity: number;
}
