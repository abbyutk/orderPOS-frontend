export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  status_code?: string;
};

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  street_address_1: string;
  street_address_2?: string;
  city: string;
  province: string;
  landmark?: string;
  country_code: string;
  currency: string;
  tax_rate_bps: number;
  is_published: boolean;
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
};

export type CartLine = {
  dishId: string;
  name: string;
  price: number;
  qty: number;
  image_url?: string;
};

export type SessionOrder = {
  id: string;
  createdAt: string;
  lines: CartLine[];
  subtotal: number;
};

export type GuestSession = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  tableId: string;
  tableNumber: string;
  status: "open" | "paid" | "closed";
  orders: SessionOrder[];
  createdAt: string;
};

export type QrPayload = {
  restaurant_id: string;
  table_id?: string;
  table_number?: string;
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
  items?: unknown[];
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
