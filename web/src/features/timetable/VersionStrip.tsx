import { timetableState } from '@/features/history/shared';
import type { TimetableSummary } from '@/lib/api/types';
import styles from './board.module.css';

export interface VersionStripProps {
  versions: ReadonlyArray<TimetableSummary>;
  shown: number;
  onShow: (number: number) => void;
}

/** Every timetable of this round, oldest first. Pressing one puts it on the board. */
export function VersionStrip({ versions, shown, onShow }: VersionStripProps) {
  return (
    <div className={styles.versions} role="group" aria-label="Timetables of this round">
      <span>Timetable</span>
      {versions
        .toSorted((a, b) => a.number - b.number)
        .map((item) => (
          <button
            key={item.number}
            type="button"
            aria-pressed={item.number === shown}
            onClick={() => onShow(item.number)}
          >
            {item.number}
            <span>{timetableState(item)}</span>
          </button>
        ))}
    </div>
  );
}
