import { formatBookingLocation, fullExaminerNames } from '@/features/timetable/helpers';
import type { Booking, Move } from '@/lib/api/types';
import type { Lookups } from './CompareBoard';
import styles from './compare.module.css';

export function DifferenceTable({
  a,
  b,
  moves,
  students,
  examiners,
  rooms,
  slots,
}: Lookups & { a: number; b: number; moves: ReadonlyArray<Move> }) {
  const side = (booking: Booking | null) =>
    booking ? (
      <>
        {formatBookingLocation(booking, slots, rooms)}
        <span>{fullExaminerNames(booking.examiner_ids, examiners)}</span>
      </>
    ) : (
      'No slot'
    );

  return (
    <section className={styles.differences} aria-labelledby="differences-heading">
      <h2 id="differences-heading">Everything that differs</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Student</th>
            <th scope="col">Before, Timetable {a}</th>
            <th scope="col">After, Timetable {b}</th>
          </tr>
        </thead>
        <tbody>
          {moves.map((move) => (
            <tr key={move.student_id}>
              <th scope="row">{students.get(move.student_id)?.name ?? `Student ${move.student_id}`}</th>
              <td>{side(move.before)}</td>
              <td>{side(move.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
