export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  status_code?: string;
};

export type Restaurant = {
  id: string;
  created_by: string;
  name: string;
  slug: string;
  phone: string;
  phone_country_code: string;
  street_address_1: string;
  street_address_2?: string;
  city: string;
  zip_code: string;
  province: string;
  landmark?: string;
  country_code: string;
  currency: string;
  tax_rate_bps: number;
  onboarding_step: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order: number;
};

export type Dish = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  dietary_tags: string[];
  is_available: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Table = {
  id: string;
  restaurant_id: string;
  table_number: string;
  qr_token: string;
  is_active: boolean;
  created_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
};

export type OrderStatus = "pending" | "new" | "preparing" | "ready" | "served" | "cancelled";

export type AdminOrderItem = {
  dish_id?: string;
  name?: string;
  dish_name?: string;
  quantity?: number;
  qty?: number;
  price?: number;
};

export type AdminOrder = {
  id: string;
  session_id?: string;
  restaurant_id?: string;
  table_number?: string;
  table_id?: string;
  status: string;
  items?: AdminOrderItem[];
  notes?: string;
  total?: number;
  subtotal?: number;
  created_at?: string;
};

export type AdminSession = {
  id: string;
  restaurant_id?: string;
  table_id?: string;
  table_number?: string;
  status: string;
  created_at?: string;
  orders?: AdminOrder[];
  total?: number;
};

export type EventType =
  | "session.started"
  | "order.received"
  | "order.updated"
  | "subscribe"
  | "ping"
  | "pong";

export type EventModel<T = unknown> = {
  event_type: EventType;
  message: string;
  payload: T;
  timeStamp: string;
};

export type SessionStartedPayload = {
  session_id: string;
  restaurant_id: string;
  table_id?: string;
  table_number?: string;
  status?: string;
};

export type OrderReceivedPayload = {
  order_id: string;
  session_id: string;
  restaurant_id: string;
  table_number?: string;
  status?: string;
  items?: AdminOrderItem[];
};

export type OrderUpdatedPayload = {
  order_id: string;
  session_id: string;
  status: string;
};

export type SocketType = "restaurant" | "session";

export type SubscribePayload = {
  type: SocketType;
  role: "admin" | "guest";
  restaurant_id?: string;
  session_id?: string;
};
