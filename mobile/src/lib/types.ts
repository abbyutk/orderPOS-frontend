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
