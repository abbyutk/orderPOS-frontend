import { cx } from '@/lib/cx';
import styles from './CategoryChips.module.css';

export interface ChipOption {
  id: string;
  label: string;
}

interface CategoryChipsProps {
  options: ChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
}

export function CategoryChips({ options, selectedId, onSelect, label = 'Menu categories' }: CategoryChipsProps) {
  return (
    <div className={styles.row} role="tablist" aria-label={label}>
      {options.map((option) => {
        const selected = option.id === selectedId;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cx(styles.chip, selected && styles.selected)}
            onClick={() => onSelect(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
