import { api } from "@/lib/api/client";
import type { Category, Dish, Restaurant } from "@/lib/types";

export async function listRestaurants() {
  const { data } = await api.get<{ restaurantList: Restaurant[] }>("/restro/list");
  return data.restaurantList || [];
}

export async function listCategories(restaurantId: string) {
  const { data } = await api.get<{ categoryList: Category[] }>(
    "/restro/categories",
    { params: { restaurant_id: restaurantId } }
  );
  return data.categoryList || [];
}

export async function listDishes(restaurantId: string) {
  const { data } = await api.get<{ dishList: Dish[] }>("/restro/dishes", {
    params: { restaurant_id: restaurantId },
  });
  return data.dishList || [];
}
