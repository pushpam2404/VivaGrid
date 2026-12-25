'use client';

import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type { Booking, Conflict, Move } from '@/lib/api/types';
import { BookingCell } from './BookingCell';
import { MoveTraces } from './MoveTraces';
import { countOf, formatPlace, isSlotStarted } from './helpers';
import type { DayGroup, PreviewFilter } from './helpers';
import type { People } from './status';
import styles from './board.module.css';

export interface WeekBoardProps {
  days: ReadonlyArray<DayGroup>;
  people: People;
  bookings: ReadonlyArray<Booking>;
  moves: ReadonlyArray<Move>;
  conflicts: ReadonlyArray<Conflict>;
  selectedStudentId: number | null;
  highlight: string;
  previewFilter: PreviewFilter;
  /** Shows where each changed booking came from. */
  showsMoves: boolean;
  noticeHours: number;
  nowMs: number;
  nearMissSlots: ReadonlySet<number>;
  placing: boolean;
  validOptions: ReadonlyArray<Booking>;
  onSelectBooking: (studentId: number) => void;
  onPickTargetCell: (slotId: number, roomId: number) => void;
  onCancelPlace: () => void;
  onAnnounce: (message: string) => void;
}

const placeKey = ({ slot_id, room_id }: Booking) => `${slot_id}:${room_id}`;

function groupBy<T, K>(items: ReadonlyArray<T>, keyOf: (item: T) => K): Map<K, Array<T>> {
  const groups = new Map<K, Array<T>>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

function matchesHighlight(booking: Booking, highlight: string): boolean {
  const [kind, rawId] = highlight.split(':');
  const id = Number(rawId);
  if (kind === 'examiner') {return booking.examiner_ids.includes(id);}
  if (kind === 'room') {return booking.room_id === id;}
  if (kind === 'student') {return booking.student_id === id;}
  return true;
}

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** The whole round at once: a column per day, a row per time, a block per viva. */
export function WeekBoard({
  days,
  people,
  bookings,
  moves,
  conflicts,
  selectedStudentId,
  highlight,
  previewFilter,
  showsMoves,
  noticeHours,
  nowMs,
  nearMissSlots,
  placing,
  validOptions,
  onSelectBooking,
  onPickTargetCell,
  onCancelPlace,
  onAnnounce,
}: WeekBoardProps) {
  const { students, rooms, slots } = people;
  const tableRef = useRef<HTMLTableElement>(null);
  const moveByStudent = new Map(moves.map((move) => [move.student_id, move]));
  const conflictsByStudent = groupBy(conflicts, (conflict) => conflict.student_id);
  const roomOrder = new Map([...rooms.keys()].map((id, index) => [id, index]));
  const byRoom = (a: { room: number }, b: { room: number }) =>
    (roomOrder.get(a.room) ?? 0) - (roomOrder.get(b.room) ?? 0);

  const shown = bookings.filter(
    (booking) =>
      !showsMoves ||
      previewFilter === 'all' ||
      moveByStudent.has(booking.student_id) === (previewFilter === 'moved'),
  );
  const taken = new Set(shown.map(placeKey));
  const left = moves.flatMap((move) => {
    const { before, after } = move;
    const gone = before && (!after || placeKey(before) !== placeKey(after));
    return showsMoves && previewFilter !== 'untouched' && gone && !taken.has(placeKey(before))
      ? [{ ...before, move }]
      : [];
  });
  const shownBySlot = groupBy(shown, (booking) => booking.slot_id);
  const leftBySlot = groupBy(left, (item) => item.slot_id);
  const targetsBySlot = groupBy(placing ? validOptions : [], (option) => option.slot_id);
  const dayTotals = days.map((day) => {
    const ids = new Set(day.slots.map((slot) => slot.id));
    return {
      booked: bookings.filter((booking) => ids.has(booking.slot_id)).length,
      changed: showsMoves
        ? moves.filter(({ before, after }) => ids.has((after ?? before)?.slot_id ?? -1)).length
        : 0,
    };
  });
  const times = [...new Set(days.flatMap((day) => day.slots.map((slot) => formatIstTime(slot.start_at))))].sort();

  useEffect(() => {
    if (validOptions.length > 0) {
      tableRef.current?.querySelector<HTMLElement>('[data-valid-target]')?.focus();
    }
  }, [validOptions]);

  function onTargetKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancelPlace();
      return;
    }
    const step = STEPS[event.key];
    if (!step || !tableRef.current) {return;}
    event.preventDefault();
    const targets = [...tableRef.current.querySelectorAll<HTMLButtonElement>('[data-valid-target]')];
    targets.at((targets.indexOf(event.currentTarget) + step) % targets.length)?.focus();
  }

  return (
    <div className={styles.scroller} data-wide={days.length > 6 || undefined}>
      <table ref={tableRef} className={styles.board}>
        <thead>
          <tr>
            <td className={styles.corner} />
            {days.map((day, index) => (
              <th key={day.key} className={styles.day} scope="col">
                {day.label}{' '}
                {dayTotals[index].changed > 0 ? (
                  <span className={styles.dayChanged}>{dayTotals[index].changed} changed</span>
                ) : (
                  <span className={styles.dayCount}>{countOf(dayTotals[index].booked, 'viva', 'vivas')}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time}>
              <th className={styles.time} scope="row">
                {time}
              </th>
              {days.map((day) => {
                const slot = day.slots.find((item) => formatIstTime(item.start_at) === time);
                if (!slot) {
                  return <td key={day.key} className={styles.cell} />;
                }
                const targets = groupBy(targetsBySlot.get(slot.id) ?? [], (option) => option.room_id);
                const items = [
                  ...(shownBySlot.get(slot.id) ?? []).map((booking) => ({
                    room: booking.room_id,
                    key: `booking-${booking.student_id}`,
                    node: (
                      <BookingCell
                        booking={booking}
                        people={people}
                        conflicts={conflictsByStudent.get(booking.student_id) ?? []}
                        move={moveByStudent.get(booking.student_id)}
                        started={isSlotStarted(slot, nowMs)}
                        noticeHours={noticeHours}
                        selected={selectedStudentId === booking.student_id}
                        quiet={placing || !matchesHighlight(booking, highlight)}
                        onSelect={onSelectBooking}
                      />
                    ),
                  })),
                  ...(leftBySlot.get(slot.id) ?? []).map(({ room_id, student_id, move }) => ({
                    room: room_id,
                    key: `left-${student_id}`,
                    node: (
                      <p className={styles.was}>
                        <s>{students.get(student_id)?.name ?? `#${student_id}`}</s>{' '}
                        <span>
                          {move.after ? `now ${formatPlace(move.after, move.before, slots, rooms)}` : 'no slot now'}
                        </span>
                      </p>
                    ),
                  })),
                  ...[...targets].map(([room, options]) => {
                    const code = rooms.get(room)?.code ?? '';
                    return {
                      room,
                      key: `target-${room}`,
                      node: (
                        <button
                          type="button"
                          data-valid-target="true"
                          className={styles.target}
                          title={`${countOf(options.length, 'pair', 'pairs')} of examiners free`}
                          onKeyDown={onTargetKeyDown}
                          onFocus={() => onAnnounce(`${formatIstDay(slot.start_at)} ${time}, ${code}. Valid target.`)}
                          onClick={() => onPickTargetCell(slot.id, room)}
                        >
                          Place in {code}
                        </button>
                      ),
                    };
                  }),
                ].sort(byRoom);

                return (
                  <td key={day.key} className={styles.cell}>
                    <ul className={`${styles.socket} ${nearMissSlots.has(slot.id) ? styles.nearMiss : ''}`}>
                      {items.map(({ key, room, node }) => (
                        <li key={key} data-cell={`${slot.id}:${room}`}>
                          {node}
                        </li>
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {showsMoves && previewFilter !== 'untouched' && !placing ? <MoveTraces moves={moves} /> : null}
    </div>
  );
}
