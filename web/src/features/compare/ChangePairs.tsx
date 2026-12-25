import { VivaBlockFace } from '@/components/ui/VivaBlock';
import {
  formatBookingLocation,
  fullExaminerNames,
  shortExaminerLabel,
} from '@/features/timetable/helpers';
import type { Move } from '@/lib/api/types';
import type { Lookups } from './CompareBoard';
import styles from './compare.module.css';

/** The phone's version of the board: each difference as where it was, then where it is. */
export function ChangePairs({ moves, students, examiners, rooms, slots }: Lookups & { moves: ReadonlyArray<Move> }) {
  return (
    <ul className={styles.pairs}>
      {moves.map(({ student_id, before, after }) => {
        const name = students.get(student_id)?.name ?? `Student ${student_id}`;
        return (
          <li key={student_id}>
            {before ? (
              <p className={styles.was}>
                <s>{name}</s>
                <span>
                  was {formatBookingLocation(before, slots, rooms)}, {shortExaminerLabel(before.examiner_ids, examiners)}
                </span>
              </p>
            ) : null}
            <VivaBlockFace
              name={name}
              detail={after ? formatBookingLocation(after, slots, rooms) : 'No slot now'}
              note={after ? fullExaminerNames(after.examiner_ids, examiners) : undefined}
              state="moved"
            />
          </li>
        );
      })}
    </ul>
  );
}
