import { Button, Select, Tabs } from '@/components/ui';
import type { TabItem } from '@/components/ui';
import type { People } from './status';
import type { PreviewFilter } from './helpers';
import styles from './board.module.css';

export interface BoardControlsProps {
  days: Array<TabItem>;
  dayKey: string;
  onDayChange: (dayKey: string) => void;
  people: People;
  highlight: string;
  onHighlightChange: (value: string) => void;
  isReview: boolean;
  filter: PreviewFilter;
  onFilterChange: (filter: PreviewFilter) => void;
  railLabel: string;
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
  days,
  dayKey,
  onDayChange,
  people,
  highlight,
  onHighlightChange,
  isReview,
  filter,
  onFilterChange,
  railLabel,
  railOpen,
  onToggleRail,
}: BoardControlsProps) {
  return (
    <div className={styles.controls}>
      <Tabs ariaLabel="Round days" value={dayKey} onChange={onDayChange} items={days} />
      <div className={styles.pickers}>
        {isReview ? (
          <label className={styles.picker}>
            Show
            <Select
              value={filter}
              onChange={(event) => {
                const chosen = FILTERS.find((item) => item.value === event.target.value);
                onFilterChange(chosen?.value ?? 'all');
              }}
            >
              {FILTERS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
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
        <Button className={styles.railToggle} aria-expanded={railOpen} onClick={onToggleRail}>
          {railLabel}
        </Button>
      </div>
    </div>
  );
}
