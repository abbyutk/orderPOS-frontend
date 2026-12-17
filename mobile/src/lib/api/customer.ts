import { api } from "@/lib/api/client";

export type CustomerMenuDish = {
  id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id?: string;
  dietary_tags?: string[];
  is_available?: boolean;
};

export type CustomerMenuCategory = {
  id: string;
  name: string;
  sort_order?: number;
};

export type CustomerMenuPayload = {
  restaurant?: {
    id?: string;
    name?: string;
    city?: string;
    street_address_1?: string;
    phone?: string;
    landmark?: string;
    tax_rate_bps?: number;
  };
  table?: {
    id?: string;
    table_number?: string;
    qr_token?: string;
  };
  dishes?: CustomerMenuDish[];
  dishList?: CustomerMenuDish[];
  categories?: CustomerMenuCategory[];
  categoryList?: CustomerMenuCategory[];
  qr_token?: string;
};

export type CustomerSessionOrderItem = {
  dish_id?: string;
  name?: string;
  dish_name?: string;
  quantity?: number;
  qty?: number;
  price?: number;
};

export type CustomerSessionOrder = {
  id: string;
  status?: string;
  notes?: string;
  items?: CustomerSessionOrderItem[];
  subtotal?: number;
  total?: number;
  created_at?: string;
};

export type CustomerSessionPayload = {
  id?: string;
  session_id?: string;
  session?: { id?: string; status?: string; table_number?: string };
  status?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  table_id?: string;
  table_number?: string;
  orders?: CustomerSessionOrder[];
  orderList?: CustomerSessionOrder[];
  subtotal?: number;
  tax?: number;
  total?: number;
  created_at?: string;
};

function dishesFromMenu(menu: CustomerMenuPayload): CustomerMenuDish[] {
  return menu.dishes || menu.dishList || [];
}

function categoriesFromMenu(menu: CustomerMenuPayload): CustomerMenuCategory[] {
  return menu.categories || menu.categoryList || [];
}

function ordersFromSession(
  session: CustomerSessionPayload
): CustomerSessionOrder[] {
  return session.orders || session.orderList || [];
}

export function normalizeMenu(menu: CustomerMenuPayload) {
  return {
    ...menu,
    dishes: dishesFromMenu(menu),
    categories: categoriesFromMenu(menu),
    restaurantName: menu.restaurant?.name || "Restaurant",
    tableNumber: menu.table?.table_number || "—",
  };
}

export function normalizeSession(session: CustomerSessionPayload) {
  const id = session.id || session.session_id || session.session?.id || "";
  const orders = ordersFromSession(session);
  const subtotal =
    session.subtotal ??
    orders.reduce((sum, o) => {
      if (typeof o.subtotal === "number") return sum + o.subtotal;
      return (
        sum +
        (o.items || []).reduce(
          (s, i) => s + Number(i.price || 0) * Number(i.quantity ?? i.qty ?? 1),
          0
        )
      );
    }, 0);
  const tax = session.tax ?? 0;
  const total = session.total ?? subtotal + tax;
  return {
    ...session,
    id,
    status: session.status || session.session?.status || "open",
    tableNumber:
      session.table_number || session.session?.table_number || "—",
    restaurantName: session.restaurant_name || "",
    orders,
    subtotal,
    tax,
    total,
  };
}

export async function getMenu(qrToken: string) {
  const { data } = await api.get<CustomerMenuPayload>("/outlet/menu", {
    params: { qr_token: qrToken },
  });
  return normalizeMenu(data || {});
}

export async function startSession(qrToken: string) {
  const form = new FormData();
  form.append("qr_token", qrToken);
  const { data } = await api.post<CustomerSessionPayload>(
    "/outlet/session/start",
    form
  );
  return normalizeSession(data || {});
}

export async function addOrder(
  sessionId: string,
  items: { dish_id: string; quantity: number }[],
  notes?: string
) {
  const form = new FormData();
  form.append("session_id", sessionId);
  form.append("items", JSON.stringify(items));
  if (notes) form.append("notes", notes);
  const { data } = await api.post("/outlet/order/add", form);
  return data;
}

export async function getSession(sessionId: string) {
  const { data } = await api.get<CustomerSessionPayload>("/outlet/session", {
    params: { session_id: sessionId },
  });
  return normalizeSession(data || {});
}

export async function paySession(sessionId: string) {
  const form = new FormData();
  form.append("session_id", sessionId);
  const { data } = await api.post<CustomerSessionPayload>(
    "/outlet/session/pay",
    form
  );
  return normalizeSession(data || {});
}
