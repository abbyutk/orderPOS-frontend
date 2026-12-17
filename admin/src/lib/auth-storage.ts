const TOKEN_KEY = "ifp_admin_token";
const RESTAURANT_KEY = "ifp_admin_restaurant_id";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getActiveRestaurantId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(RESTAURANT_KEY);
}

export function setActiveRestaurantId(id: string) {
  localStorage.setItem(RESTAURANT_KEY, id);
}

export function clearActiveRestaurantId() {
  localStorage.removeItem(RESTAURANT_KEY);
}
