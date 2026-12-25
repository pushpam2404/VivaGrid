import type { ReactNode } from 'react';
import { Button, Select } from '@/components/ui';
import type { People } from './status';
import type { PreviewFilter } from './helpers';
import styles from './board.module.css';

export interface BoardControlsProps {
  /** What stands at the start of the row. */
  children: ReactNode;
  people: People;
  highlight: string;
  onHighlightChange: (value: string) => void;
  /** Left out while the panel beside the board is in use. */
  railLabel: string | null;
  railOpen: boolean;
  onToggleRail: () => void;
}

const FILTERS: ReadonlyArray<{ value: PreviewFilter; label: string }> = [
  { value: 'all', label: 'Every booking' },
  { value: 'moved', label: 'Only what changes' },
  { value: 'untouched', label: 'Only what stays' },
];

function active<T extends { active: boolean }>(items: ReadonlyMap<number, T>): Array<T> {
  return [...items.values()].filter((item) => item.active);
}

export function BoardControls({
  children,
  people,
  highlight,
  onHighlightChange,
  railLabel,
  railOpen,
  onToggleRail,
}: BoardControlsProps) {
  return (
    <div className={styles.controls}>
      {children}
      <div className={styles.pickers}>
        <label className={styles.picker}>
          Find
          <Select value={highlight} onChange={(event) => onHighlightChange(event.target.value)}>
            <option value="everyone">Everyone</option>
            <optgroup label="Examiners">
              {active(people.examiners).map((examiner) => (
                <option key={examiner.id} value={`examiner:${examiner.id}`}>
                  {examiner.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Rooms">
              {active(people.rooms).map((room) => (
                <option key={room.id} value={`room:${room.id}`}>
                  {room.code} {room.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Students">
              {active(people.students).map((student) => (
                <option key={student.id} value={`student:${student.id}`}>
                  {student.name}, {student.code}
                </option>
              ))}
            </optgroup>
          </Select>
        </label>
        {railLabel ? (
          <Button className={styles.railToggle} aria-expanded={railOpen} onClick={onToggleRail}>
            {railLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export interface ReviewFilterProps {
  filter: PreviewFilter;
  onChange: (filter: PreviewFilter) => void;
}

export function ReviewFilter({ filter, onChange }: ReviewFilterProps) {
  return (
    <label className={`${styles.picker} ${styles.reviewFilter}`}>
      Show
      <Select
        value={filter}
        onChange={(event) => {
          const chosen = FILTERS.find((item) => item.value === event.target.value);
          onChange(chosen?.value ?? 'all');
        }}
      >
        {FILTERS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </Select>
    </label>
  );
}
