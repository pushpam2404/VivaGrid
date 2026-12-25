import type { Examiner, Move, Room, Slot, Student } from '@/lib/api/types';
import {
  formatBookingLocation,
  fullExaminerNames,
  moveKindLabels,
} from './helpers';
import styles from './timetable.module.css';

export interface ChangesTableProps {
  moves: ReadonlyArray<Move>;
  students: ReadonlyMap<number, Student>;
  slots: ReadonlyMap<number, Slot>;
  rooms: ReadonlyMap<number, Room>;
  examiners: ReadonlyMap<number, Examiner>;
}

export function ChangesTable({
  moves,
  students,
  slots,
  rooms,
  examiners,
}: ChangesTableProps) {
  if (moves.length === 0) {return null;}

  return (
    <section id="changes" className={styles.changes}>
      <h2>Everything that changes</h2>
      <div className={styles.changesScroll}>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>What changes</th>
              <th>Before</th>
              <th>After</th>
            </tr>
          </thead>
          <tbody>
            {moves.map((move) => {
              const student = students.get(move.student_id);
              const kinds = moveKindLabels(move);
              const beforeText =
                kinds.length === 1 && kinds[0] === 'Examiners' && move.before
                  ? fullExaminerNames(move.before.examiner_ids, examiners)
                  : formatBookingLocation(move.before, slots, rooms);
              const afterText =
                kinds.length === 1 && kinds[0] === 'Examiners' && move.after
                  ? fullExaminerNames(move.after.examiner_ids, examiners)
                  : formatBookingLocation(move.after, slots, rooms);

              return (
                <tr key={move.student_id}>
                  <td>
                    <strong>{student?.name ?? 'Unknown student'}</strong>{' '}
                    {student?.code ?? `#${move.student_id}`}
                  </td>
                  <td>{kinds.join(', ')}</td>
                  <td>{beforeText}</td>
                  <td className={styles.changedTo}>{afterText}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
