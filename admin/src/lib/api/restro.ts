import { api } from "@/lib/api/client";
import type {
  AdminOrder,
  AdminSession,
  Category,
  Dish,
  Restaurant,
  Table,
} from "@/lib/types";

export async function listRestaurants() {
  const { data } = await api.get<{ restaurantList: Restaurant[] }>("/restro/list");
  return data.restaurantList || [];
}

export async function addRestaurant(payload: {
  name: string;
  city: string;
  street_address_1: string;
  street_address_2?: string;
  landmark?: string;
  province: string;
  zip_code: string;
  country_code: string;
  phone_country_code: string;
  phone: string;
  sales_tax_percentage: string;
}) {
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== "") form.append(key, value);
  });
  const { data } = await api.post("/restro/add", form);
  return data;
}

export async function listCategories(restaurantId: string) {
  const { data } = await api.get<{ categoryList: Category[] }>(
    "/restro/categories",
    { params: { restaurant_id: restaurantId } }
  );
  return data.categoryList || [];
}

export async function addCategory(payload: {
  restaurant_id: string;
  name: string;
  sort_order: string;
}) {
  const form = new FormData();
  form.append("restaurant_id", payload.restaurant_id);
  form.append("name", payload.name);
  form.append("sort_order", payload.sort_order);
  const { data } = await api.post("/restro/category/add", form);
  return data;
}

export async function listDishes(restaurantId: string, categoryId?: string) {
  const { data } = await api.get<{ dishList: Dish[] }>("/restro/dishes", {
    params: {
      restaurant_id: restaurantId,
      ...(categoryId ? { category_id: categoryId } : {}),
    },
  });
  return data.dishList || [];
}

type DishWritePayload = {
  restaurant_id: string;
  category_id?: string;
  name: string;
  description: string;
  price: string;
  dietary_tags?: string;
  is_available?: string;
  dish_image?: File | null;
};

function appendDishForm(
  form: FormData,
  payload: DishWritePayload & { id?: string }
) {
  if (payload.id) form.append("id", payload.id);
  form.append("restaurant_id", payload.restaurant_id);
  if (payload.category_id) form.append("category_id", payload.category_id);
  form.append("name", payload.name);
  form.append("description", payload.description);
  form.append("price", payload.price);
  if (payload.dietary_tags !== undefined) {
    form.append("dietary_tags", payload.dietary_tags);
  }
  if (payload.is_available !== undefined) {
    form.append("is_available", payload.is_available);
  }
  if (payload.dish_image) {
    form.append("dish_image", payload.dish_image);
  }
}

export async function addDish(payload: DishWritePayload) {
  const form = new FormData();
  appendDishForm(form, payload);
  const { data } = await api.post("/restro/dish/add", form);
  return data;
}

export async function updateDish(
  payload: DishWritePayload & { id: string }
) {
  const form = new FormData();
  appendDishForm(form, payload);
  const { data } = await api.post("/restro/dish/update", form);
  return data;
}

export async function addTable(payload: {
  restaurant_id: string;
  table_number: string;
  is_active?: string;
}) {
  const form = new FormData();
  form.append("restaurant_id", payload.restaurant_id);
  form.append("table_number", payload.table_number);
  form.append("is_active", payload.is_active ?? "true");
  const { data } = await api.post<{ table: Table } | Table>("/restro/table/add", form);
  if (data && typeof data === "object" && "table" in data && data.table) {
    return data.table;
  }
  return data as Table;
}

function asList<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

export async function listSessions(restaurantId: string, status = "open") {
  const { data } = await api.get("/restro/sessions", {
    params: { restaurant_id: restaurantId, status },
  });
  return asList<AdminSession>(data, [
    "sessionList",
    "sessions",
    "items",
    "list",
  ]);
}

export async function getSessionDetail(sessionId: string) {
  const { data } = await api.get<AdminSession | { session: AdminSession }>(
    "/restro/session/detail",
    { params: { session_id: sessionId } }
  );
  if (data && typeof data === "object" && "session" in data && data.session) {
    return data.session;
  }
  return data as AdminSession;
}

export async function closeSession(sessionId: string) {
  const form = new FormData();
  form.append("session_id", sessionId);
  const { data } = await api.post("/restro/session/close", form);
  return data;
}

export async function listActiveOrders(restaurantId: string) {
  const { data } = await api.get("/restro/orders/active", {
    params: { restaurant_id: restaurantId },
  });
  return asList<AdminOrder>(data, [
    "orderList",
    "orders",
    "activeOrders",
    "items",
    "list",
  ]);
}

export async function updateOrderStatus(orderId: string, status: string) {
  const form = new FormData();
  form.append("order_id", orderId);
  form.append("status", status);
  const { data } = await api.post("/restro/order/status", form);
  return data;
}
