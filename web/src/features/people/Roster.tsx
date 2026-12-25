import type { ReactNode } from 'react';
import { Button } from '@/components/ui';
import { PointAt } from '@/features/timetable/PointAt';
import { formatIstDay } from '@/lib/time';
import type { Examiner, Room, Student } from '@/lib/api/types';
import type { RosterKind } from './helpers';
import styles from './people.module.css';

export interface RosterEntry {
  item: Student | Examiner | Room;
  /** The facts that tell this one apart: a column each on a wide window, one line on a narrow one. */
  facts: ReadonlyArray<string>;
  /** What stands between this one and a booking, with the button that fixes it. */
  missing?: { says: string; fix: string; onFix: () => void };
}

interface RosterProps {
  kind: RosterKind;
  entries: Array<RosterEntry>;
  onEdit: (id: number) => void;
  onTimes: (entry: RosterEntry) => void;
  onRestore: (entry: RosterEntry) => void;
  /** Sits beside the "still missing" heading and fixes all of it at once. */
  bulkAction?: ReactNode;
}

export function Roster({ kind, entries, onEdit, onTimes, onRestore, bulkAction }: RosterProps) {
  const missing = entries.filter((entry) => entry.missing);
  const ready = entries.filter((entry) => !entry.missing);

  const list = (rows: Array<RosterEntry>) => (
    <ul className={styles.rows} data-kind={kind}>
      {rows.map((entry) => {
        const { item } = entry;
        return (
          <li key={item.id} className={`${styles.row} ${item.active ? '' : styles.removed}`}>
            <div className={styles.who}>
              <PointAt target={`${kind.slice(0, -1)}:${item.id}`} className={styles.name}>
                {item.name}
              </PointAt>
              <span className={styles.facts}>
                {entry.facts.map((fact, index) => (
                  <span key={index}>{fact}</span>
                ))}
              </span>
            </div>
            {entry.missing ? <p className={styles.says}>{entry.missing.says}</p> : null}
            {!entry.missing && 'submitted_at' in item && item.submitted_at ? (
              <p className={styles.saved}>Free times saved {formatIstDay(item.submitted_at)}</p>
            ) : null}
            <div className={styles.rowActions}>
              {item.active ? null : (
                <Button size="compact" onClick={() => onRestore(entry)}>
                  Restore<span className={styles.srOnly}> {item.name}</span>
                </Button>
              )}
              {entry.missing ? (
                <Button size="compact" className={styles.fix} onClick={entry.missing.onFix}>
                  {entry.missing.fix}
                  <span className={styles.srOnly}> for {item.name}</span>
                </Button>
              ) : (
                <Button variant="quiet" size="compact" onClick={() => onTimes(entry)}>
                  Free times<span className={styles.srOnly}> of {item.name}</span>
                </Button>
              )}
              <Button variant="quiet" size="compact" onClick={() => onEdit(item.id)}>
                Edit<span className={styles.srOnly}> {item.name}</span>
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );

  if (missing.length === 0) {
    return list(ready);
  }

  return (
    <>
      <section aria-labelledby={`${kind}-missing`}>
        <div className={styles.groupHead}>
          <h2 id={`${kind}-missing`} className={styles.groupTitle}>
            {missing.length} still {missing.length === 1 ? 'needs' : 'need'} something
          </h2>
          {bulkAction}
        </div>
        {list(missing)}
      </section>
      {ready.length > 0 ? (
        <section aria-labelledby={`${kind}-ready`}>
          <div className={styles.groupHead}>
            <h2 id={`${kind}-ready`} className={styles.groupTitle}>
              {ready.length} ready
            </h2>
          </div>
          {list(ready)}
        </section>
      ) : null}
    </>
  );
}
