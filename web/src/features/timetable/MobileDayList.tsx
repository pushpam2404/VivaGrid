'use client';

import { Tabs } from '@/components/ui';
import { VivaBlockFace } from '@/components/ui/VivaBlock';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type { Booking, Conflict, Move, Slot, Unscheduled } from '@/lib/api/types';
import { formatWasNote, fullExaminerNames, shortExaminerLabel } from './helpers';
import type { DayGroup } from './helpers';
import type { People } from './status';
import styles from './mobile.module.css';

export interface MobileDayListProps {
  days: ReadonlyArray<DayGroup>;
  dayKey: string;
  onDayChange: (dayKey: string) => void;
  bookings: ReadonlyArray<Booking>;
  moves: ReadonlyArray<Move>;
  conflicts: ReadonlyArray<Conflict>;
  unscheduled: ReadonlyArray<Unscheduled>;
  people: People;
  nowMs: number;
}

export function MobileDayList({
  days,
  dayKey,
  onDayChange,
  bookings,
  moves,
  conflicts,
  unscheduled,
  people,
  nowMs,
}: MobileDayListProps) {
  const { students, examiners, rooms, slots } = people;
  const bySlot = Map.groupBy(
    bookings.toSorted((a, b) => a.room_id - b.room_id),
    (booking) => booking.slot_id,
  );
  const allSlots = days.flatMap((day) => day.slots);
  const next = allSlots.find(
    (slot) => new Date(slot.end_at).getTime() > nowMs && bySlot.has(slot.id),
  );
  const daySlots = days.find((day) => day.key === dayKey)?.slots ?? [];
  const roomCode = (booking: Booking) =>
    rooms.get(booking.room_id)?.code ?? `Room ${booking.room_id}`;

  function noteFor(booking: Booking): string | undefined {
    const conflict = conflicts.find((item) => item.student_id === booking.student_id);
    if (conflict) {return conflict.message;}
    const move = moves.find((item) => item.student_id === booking.student_id);
    return move ? formatWasNote(move, slots, rooms, examiners) : undefined;
  }

  function renderNext(slot: Slot) {
    const started = new Date(slot.start_at).getTime() <= nowMs;
    return (
      <section className={styles.next} aria-label="Next viva">
        <h2>
          {started ? 'On now, until' : 'Next is'} {started ? formatIstTime(slot.end_at) : `${formatIstDay(slot.start_at)}, ${formatIstTime(slot.start_at)}`}
        </h2>
        {(bySlot.get(slot.id) ?? []).map((booking) => (
          <div key={booking.student_id} className={styles.nextRow}>
            <p className={styles.nextRoom}>
              {roomCode(booking)}
              <span>{rooms.get(booking.room_id)?.name}</span>
            </p>
            <VivaBlockFace
              name={students.get(booking.student_id)?.name ?? 'Unknown student'}
              detail={shortExaminerLabel(booking.examiner_ids, examiners)}
            />
          </div>
        ))}
      </section>
    );
  }

  return (
    <div className={styles.phone}>
      {next ? renderNext(next) : <p>Every viva in this timetable is over.</p>}

      {unscheduled.length > 0 ? (
        <p className={styles.waiting}>
          <strong>No slot yet:</strong>{' '}
          {unscheduled
            .map((item) => students.get(item.student_id)?.name ?? item.message)
            .join(', ')}
        </p>
      ) : null}

      <div className={styles.days}>
        <Tabs
          ariaLabel="Day"
          value={dayKey}
          onChange={onDayChange}
          items={days.map((day) => ({ id: day.key, label: day.label }))}
        />
      </div>

      <ol className={styles.agenda}>
        {daySlots.flatMap((slot) => {
          const items = bySlot.get(slot.id);
          return items
            ? [
                <li key={slot.id} className={styles.slot}>
                  <h3>{formatIstTime(slot.start_at)}</h3>
                  <ul>
                    {items.map((booking) => {
                      const note = noteFor(booking);
                      return (
                        <li key={booking.student_id}>
                          <span className={styles.roomTag}>{roomCode(booking)}</span>
                          <span>
                            <strong>
                              {students.get(booking.student_id)?.name ?? 'Unknown student'}
                            </strong>
                            {fullExaminerNames(booking.examiner_ids, examiners)}
                            {note ? <em>{note}</em> : null}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </li>,
              ]
            : [];
        })}
      </ol>
      <p className={styles.quiet}>All times IST. To place someone by hand, open this on a larger screen.</p>
    </div>
  );
}
