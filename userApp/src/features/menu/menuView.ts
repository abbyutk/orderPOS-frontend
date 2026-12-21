import type { ChipOption } from '@/components/ui/CategoryChips';
import type { Menu } from '@/lib/api/outlet';
import type { Dish } from '@/types/api';

export const ALL_DISHES = 'all';

/** Only categories that have orderable dishes, in backend sort order. */
export function buildCategoryOptions(menu: Menu, dishes: Dish[]): ChipOption[] {
  const used = new Set(dishes.map((dish) => dish.category_id));
  const categories = [...menu.categories]
    .filter((category) => used.has(category.id))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return [{ id: ALL_DISHES, label: 'All dishes' }, ...categories.map((category) => ({ id: category.id, label: category.name }))];
}

export function orderableDishes(menu: Menu): Dish[] {
  return menu.dishes.filter((dish) => dish.is_available !== false);
}

export function filterByCategory(dishes: Dish[], categoryId: string): Dish[] {
  return categoryId === ALL_DISHES ? dishes : dishes.filter((dish) => dish.category_id === categoryId);
}

export function categoryNameLookup(menu: Menu): (categoryId: string) => string | undefined {
  const names = new Map(menu.categories.map((category) => [category.id, category.name]));
  return (categoryId) => names.get(categoryId);
}
