import { Check, OctagonAlert } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type {
  Booking,
  Conflict,
  Examiner,
  Room,
  RoundDetail,
  Slot,
  Student,
} from '@/lib/api/types';
import { evaluateRulesForStudent, fullExaminerNames } from './helpers';
import styles from './rail.module.css';

export interface InspectorPanelProps {
  booking: Booking;
  student: Student | undefined;
  examiners: ReadonlyMap<number, Examiner>;
  slots: ReadonlyMap<number, Slot>;
  rooms: ReadonlyMap<number, Room>;
  conflicts: ReadonlyArray<Conflict>;
  round: RoundDetail;
  isDraft: boolean;
  /** False for a replaced timetable, which can only be looked at. */
  current: boolean;
  started: boolean;
  busy: boolean;
  open: boolean;
  onBack: () => void;
  onPlaceByHand: (studentId: number) => void;
  onChangeExaminer: (studentId: number) => void;
  onTakeOff: (studentId: number) => void;
  onRecordWithdraw: (studentId: number) => void;
  /** Away for the whole day of this viva. */
  onAway: (kind: 'examiner' | 'student', id: number) => void;
}

export function InspectorPanel({
  booking,
  student,
  examiners,
  slots,
  rooms,
  conflicts,
  round,
  isDraft,
  current,
  started,
  busy,
  open,
  onBack,
  onPlaceByHand,
  onChangeExaminer,
  onTakeOff,
  onRecordWithdraw,
  onAway,
}: InspectorPanelProps) {
  const slot = slots.get(booking.slot_id);
  const room = rooms.get(booking.room_id);
  const guide = student ? examiners.get(student.guide_id) : undefined;
  const rules = evaluateRulesForStudent(booking.student_id, conflicts, round);

  const cannotMove = isDraft && started;

  return (
    <aside className={`${styles.rail} ${open ? styles.railOpen : ''}`} aria-label="Booking details">
      <div className={styles.titleRow}>
        <h2 className={styles.title}>{student?.name ?? `Student #${booking.student_id}`}</h2>
        <Button variant="quiet" size="compact" onClick={onBack}>
          Close
        </Button>
      </div>

      <div className={styles.booking}>
        <p className={styles.when}>
          {slot
            ? `${formatIstDay(slot.start_at)}, ${formatIstTime(slot.start_at)} to ${formatIstTime(slot.end_at)}`
            : `Slot ${booking.slot_id}`}
          <br />
          {room ? `${room.code} ${room.name}` : `Room ${booking.room_id}`}
        </p>

        <dl className={styles.people}>
          <dt>Examiners</dt>
          <dd>{fullExaminerNames(booking.examiner_ids, examiners)}</dd>
          <dt>Guide</dt>
          <dd>{guide ? `${guide.name}, so not an examiner here` : 'Not an examiner here'}</dd>
          <dt>Student</dt>
          <dd>{student ? `${student.code}, ${student.subject}` : `#${booking.student_id}`}</dd>
        </dl>

        {booking.pinned ? <p>Pinned. Repairs and new runs leave it alone.</p> : null}
        {booking.frozen ? (
          <p>
            Frozen. It starts within {Math.round(round.notice_minutes / 60)} hours, so repairs
            never move it.
          </p>
        ) : null}
        {cannotMove ? <p>This viva has started, so it cannot move or be taken off.</p> : null}

        {current && !started && !booking.frozen && slot ? (
          <section className={styles.away} aria-labelledby="away-heading">
            <h3 id="away-heading">Who can’t make it on {formatIstDay(slot.start_at)}?</h3>
            {booking.examiner_ids.map((id) => (
              <Button key={id} disabled={busy} onClick={() => onAway('examiner', id)}>
                {examiners.get(id)?.name ?? `Examiner ${id}`}
              </Button>
            ))}
            <Button disabled={busy} onClick={() => onAway('student', booking.student_id)}>
              {student?.name ?? 'The student'}
            </Button>
            <p>You’ll see what moves first. Nothing changes until you publish.</p>
          </section>
        ) : null}

        {current ? (
        <div className={styles.stack}>
          {isDraft && !started ? (
            <>
              <Button disabled={busy} onClick={() => onPlaceByHand(booking.student_id)}>
                Move to another slot
              </Button>
              <Button disabled={busy} onClick={() => onChangeExaminer(booking.student_id)}>
                Change examiner
              </Button>
              <Button disabled={busy} onClick={() => onTakeOff(booking.student_id)}>
                Take off the timetable
              </Button>
            </>
          ) : null}
          <Button disabled={busy} onClick={() => onRecordWithdraw(booking.student_id)}>
            This student has withdrawn
          </Button>
        </div>
        ) : null}

        <details className={styles.rules} open={conflicts.some((c) => c.student_id === booking.student_id)}>
          <summary>
            {rules.every((rule) => rule.passed) ? 'Keeps every rule' : 'Breaks a rule'}
          </summary>
          <ul className={styles.ruleList}>
            {rules.map((rule) => (
              <li key={rule.id} className={rule.passed ? undefined : styles.broken}>
                {rule.passed ? (
                  <Check size={14} aria-label="Passed" />
                ) : (
                  <OctagonAlert size={14} aria-label="Conflict" />
                )}
                <span>{rule.detail ?? rule.label}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </aside>
  );
}
