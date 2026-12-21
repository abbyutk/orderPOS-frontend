import { useMemo, useState, type ReactNode } from 'react';
import { CategoryChips } from '@/components/ui/CategoryChips';
import { DishList } from '@/components/ui/DishList';
import type { Menu } from '@/lib/api/outlet';
import type { Dish } from '@/types/api';
import { ALL_DISHES, buildCategoryOptions, filterByCategory, orderableDishes } from './menuView';
import styles from './MenuSection.module.css';

interface MenuSectionProps {
  menu: Menu;
  renderDish: (dish: Dish) => ReactNode;
}

export function MenuSection({ menu, renderDish }: MenuSectionProps) {
  const dishes = useMemo(() => orderableDishes(menu), [menu]);
  const options = useMemo(() => buildCategoryOptions(menu, dishes), [menu, dishes]);
  const [selected, setSelected] = useState(ALL_DISHES);
  const visible = useMemo(() => filterByCategory(dishes, selected), [dishes, selected]);

  return (
    <>
      <CategoryChips options={options} selectedId={selected} onSelect={setSelected} />
      {visible.length > 0 ? (
        <DishList label="Dishes" items={visible} getKey={(dish) => dish.id} renderItem={renderDish} />
      ) : (
        <p className={styles.empty}>No dishes available right now.</p>
      )}
    </>
  );
}
