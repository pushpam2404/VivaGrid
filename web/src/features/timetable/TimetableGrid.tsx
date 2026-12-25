'use client';

import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type {
  Booking,
  Conflict,
  Examiner,
  Move,
  Room,
  Slot,
  Student,
} from '@/lib/api/types';
import { BookingCell } from './BookingCell';
import { MoveTraces } from './MoveTraces';
import { formatPlace, isSlotStarted } from './helpers';
import type { PreviewFilter } from './helpers';
import styles from './board.module.css';

export interface TimetableGridProps {
  daySlots: ReadonlyArray<Slot>;
  roomsList: ReadonlyArray<Room>;
  bookings: ReadonlyArray<Booking>;
  moves: ReadonlyArray<Move>;
  conflicts: ReadonlyArray<Conflict>;
  students: ReadonlyMap<number, Student>;
  examiners: ReadonlyMap<number, Examiner>;
  slots: ReadonlyMap<number, Slot>;
  rooms: ReadonlyMap<number, Room>;
  selectedStudentId: number | null;
  highlight: string;
  previewFilter: PreviewFilter;
  isPreview: boolean;
  noticeHours: number;
  nowMs: number;
  nearMissSlots: ReadonlySet<number>;
  placingStudentId: number | null;
  validOptions: ReadonlyArray<Booking>;
  onSelectBooking: (studentId: number) => void;
  onPickTargetCell: (slotId: number, roomId: number) => void;
  onCancelPlace: () => void;
  onAnnounce: (message: string) => void;
}

function matchesHighlight(booking: Booking, highlight: string): boolean {
  if (!highlight || highlight === 'everyone') {return true;}
  const [kind, rawId] = highlight.split(':');
  const id = Number(rawId);
  if (!Number.isFinite(id)) {return true;}
  if (kind === 'examiner') {return booking.examiner_ids.includes(id);}
  if (kind === 'room') {return booking.room_id === id;}
  if (kind === 'student') {return booking.student_id === id;}
  return true;
}

export function TimetableGrid({
  daySlots,
  roomsList,
  bookings,
  moves,
  conflicts,
  students,
  examiners,
  slots,
  rooms,
  selectedStudentId,
  highlight,
  previewFilter,
  isPreview,
  noticeHours,
  nowMs,
  nearMissSlots,
  placingStudentId,
  validOptions,
  onSelectBooking,
  onPickTargetCell,
  onCancelPlace,
  onAnnounce,
}: TimetableGridProps) {
  const moveByStudent = new Map<number, Move>();
  for (const move of moves) {
    moveByStudent.set(move.student_id, move);
  }

  const bookingGrid = new Map<string, Array<Booking>>();
  for (const booking of bookings) {
    const key = `${booking.slot_id}:${booking.room_id}`;
    const list = bookingGrid.get(key);
    if (list) {
      list.push(booking);
    } else {
      bookingGrid.set(key, [booking]);
    }
  }

  const ghostGrid = new Map<string, Array<Move>>();
  if (isPreview) {
    for (const move of moves) {
      if (!move.before) {continue;}
      const movedLocation =
        !move.after ||
        move.before.slot_id !== move.after.slot_id ||
        move.before.room_id !== move.after.room_id;
      if (!movedLocation) {continue;}
      const key = `${move.before.slot_id}:${move.before.room_id}`;
      const list = ghostGrid.get(key);
      if (list) {
        list.push(move);
      } else {
        ghostGrid.set(key, [move]);
      }
    }
  }

  const conflictsByStudent = new Map<number, Array<Conflict>>();
  for (const conflict of conflicts) {
    const list = conflictsByStudent.get(conflict.student_id);
    if (list) {
      list.push(conflict);
    } else {
      conflictsByStudent.set(conflict.student_id, [conflict]);
    }
  }

  const validTargetKeys = new Map<string, Array<Booking>>();
  for (const option of validOptions) {
    const key = `${option.slot_id}:${option.room_id}`;
    const list = validTargetKeys.get(key);
    if (list) {
      list.push(option);
    } else {
      validTargetKeys.set(key, [option]);
    }
  }

  const isPlacing = placingStudentId !== null;
  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (validOptions.length > 0) {
      tableRef.current
        ?.querySelector<HTMLElement>('[data-valid-target]')
        ?.focus({ preventScroll: true });
    }
  }, [validOptions]);

  function onTargetKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancelPlace();
      return;
    }
    if (
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp'
    ) {
      return;
    }
    const container = event.currentTarget.closest('table');
    if (!container) {return;}
    const targets = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-valid-target="true"]'),
    );
    const index = targets.indexOf(event.currentTarget);
    if (index === -1 || targets.length === 0) {return;}

    event.preventDefault();
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const nextIndex = forward
      ? (index + 1) % targets.length
      : (index - 1 + targets.length) % targets.length;
    targets[nextIndex]?.focus();
  }

  return (
    <div className={styles.scroller} data-wide={roomsList.length > 5 || undefined}>
      <table ref={tableRef} className={styles.board}>
        <thead>
          <tr>
            <td className={styles.corner} />
            {roomsList.map((room) => (
              <th key={room.id} className={styles.room} scope="col">
                {room.code} <span>{room.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {daySlots.map((slot) => {
            const started = isSlotStarted(slot, nowMs);
            return (
              <tr key={slot.id}>
                <th className={styles.time} scope="row">
                  {formatIstTime(slot.start_at)}
                </th>
                {roomsList.map((room) => {
                  const cellKey = `${slot.id}:${room.id}`;
                  const options = validTargetKeys.get(cellKey) ?? [];
                  const visibleBookings = (bookingGrid.get(cellKey) ?? []).filter((booking) => {
                    if (!isPreview || previewFilter === 'all') {return true;}
                    return moveByStudent.has(booking.student_id) === (previewFilter === 'moved');
                  });
                  const left =
                    previewFilter === 'untouched' ? [] : (ghostGrid.get(cellKey) ?? []);
                  const slotLabel = `${formatIstDay(slot.start_at)} ${formatIstTime(slot.start_at)}, ${room.code}`;

                  return (
                    <td key={room.id} className={styles.cell}>
                      <div
                        data-cell={cellKey}
                        className={[
                          styles.socket,
                          nearMissSlots.has(slot.id) ? styles.nearMiss : '',
                          left.length > 0 && visibleBookings.length === 0 ? styles.leftBehind : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {visibleBookings.map((booking) => (
                          <BookingCell
                            key={booking.student_id}
                            booking={booking}
                            student={students.get(booking.student_id)}
                            examiners={examiners}
                            slots={slots}
                            rooms={rooms}
                            conflicts={conflictsByStudent.get(booking.student_id) ?? []}
                            move={moveByStudent.get(booking.student_id)}
                            started={started}
                            noticeHours={noticeHours}
                            selected={selectedStudentId === booking.student_id}
                            quiet={
                              isPlacing ||
                              (highlight !== 'everyone' && !matchesHighlight(booking, highlight))
                            }
                            onSelect={onSelectBooking}
                          />
                        ))}

                        {isPlacing && options.length > 0 ? (
                          <button
                            type="button"
                            data-valid-target="true"
                            className={styles.target}
                            onKeyDown={onTargetKeyDown}
                            onFocus={() => onAnnounce(`${slotLabel}. Valid target.`)}
                            onClick={() => onPickTargetCell(slot.id, room.id)}
                          >
                            Place here
                            <span>
                              {options.length === 1
                                ? '1 pair of examiners is free'
                                : `${options.length} pairs of examiners are free`}
                            </span>
                          </button>
                        ) : visibleBookings.length === 0 && left.length > 0 ? (
                          left.map((move) => (
                            <p key={move.student_id} className={styles.was}>
                              <s>{students.get(move.student_id)?.name ?? `#${move.student_id}`}</s>
                              <span>
                                {move.after
                                  ? `now ${formatPlace(move.after, move.before, slots, rooms)}`
                                  : 'no slot now'}
                              </span>
                            </p>
                          ))
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {isPreview && previewFilter !== 'untouched' && !isPlacing ? (
        <MoveTraces moves={moves} />
      ) : null}
    </div>
  );
}
