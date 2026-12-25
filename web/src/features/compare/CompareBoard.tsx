'use client';

import { useState } from 'react';
import { Tabs } from '@/components/ui';
import { VivaBlockFace } from '@/components/ui/VivaBlock';
import board from '@/features/timetable/board.module.css';
import {
  formatPlace,
  formatWasNote,
  groupSlotsByDay,
  shortExaminerLabel,
} from '@/features/timetable/helpers';
import { MoveTraces } from '@/features/timetable/MoveTraces';
import type { Booking, Examiner, Move, Room, Slot, Student } from '@/lib/api/types';
import { formatIstTime } from '@/lib/time';

export interface Lookups {
  students: ReadonlyMap<number, Student>;
  examiners: ReadonlyMap<number, Examiner>;
  rooms: ReadonlyMap<number, Room>;
  slots: ReadonlyMap<number, Slot>;
}

/** The newer timetable, with what differs in yellow and where it came from left behind. */
export function CompareBoard({
  moves,
  bookings,
  students,
  examiners,
  rooms,
  slots,
}: Lookups & { moves: ReadonlyArray<Move>; bookings: ReadonlyArray<Booking> }) {
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const days = groupSlotsByDay([...slots.values()]);
  const changedOn = (ids: ReadonlySet<number>) =>
    moves.filter(({ before, after }) => ids.has(before?.slot_id ?? -1) || ids.has(after?.slot_id ?? -1)).length;
  const counted = days.map((day) => ({ ...day, changed: changedOn(new Set(day.slots.map((slot) => slot.id))) }));
  const day = counted.find((item) => item.key === chosenDay) ?? counted.find((item) => item.changed > 0) ?? counted[0];
  if (!day) {
    return null;
  }

  const used = new Set(
    [...bookings, ...moves.flatMap((move) => move.before ?? [])].map((booking) => booking.room_id),
  );
  const shownRooms = [...rooms.values()].filter((room) => room.active || used.has(room.id));
  const moveFor = new Map(moves.map((move) => [move.student_id, move]));

  return (
    <div>
      <Tabs
        ariaLabel="Day"
        value={day.key}
        onChange={setChosenDay}
        items={counted.map((item) => ({
          id: item.key,
          label: item.label,
          note: item.changed > 0 ? `${item.changed} changed` : undefined,
        }))}
      />
      <p className={board.hint}>Yellow blocks differ. The pale ones are exactly where they were. All times IST.</p>
      <div className={board.scroller} data-wide={shownRooms.length > 5 || undefined}>
        <div className={board.area}>
          <table className={board.board}>
            <thead>
              <tr>
                <td className={board.corner} />
                {shownRooms.map((room) => (
                  <th key={room.id} className={board.room} scope="col">
                    {room.code} <span>{room.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {day.slots.map((slot) => (
                <tr key={slot.id}>
                  <th className={board.time} scope="row">
                    {formatIstTime(slot.start_at)}
                  </th>
                  {shownRooms.map((room) => {
                    const here = bookings.filter((b) => b.slot_id === slot.id && b.room_id === room.id);
                    const left = moves.filter(
                      ({ before, after }) =>
                        before?.slot_id === slot.id &&
                        before.room_id === room.id &&
                        (after?.slot_id !== slot.id || after.room_id !== room.id),
                    );
                    const ghost = here.length === 0 && left.length > 0;
                    return (
                      <td key={room.id} className={board.cell}>
                        <div
                          data-cell={`${slot.id}:${room.id}`}
                          className={`${board.socket} ${ghost ? board.leftBehind : ''}`}
                        >
                          {here.map((booking) => {
                            const student = students.get(booking.student_id);
                            const move = moveFor.get(booking.student_id);
                            return (
                              <VivaBlockFace
                                key={booking.student_id}
                                name={student?.name ?? `Student ${booking.student_id}`}
                                detail={`${student?.code ?? ''} ${shortExaminerLabel(booking.examiner_ids, examiners)}`}
                                note={move ? formatWasNote(move, slots, rooms, examiners) : undefined}
                                state={move ? 'moved' : 'quiet'}
                              />
                            );
                          })}
                          {ghost
                            ? left.map((move) => (
                                <p key={move.student_id} className={board.was}>
                                  <s>{students.get(move.student_id)?.name ?? `#${move.student_id}`}</s>
                                  <span>
                                    {move.after
                                      ? `now ${formatPlace(move.after, move.before, slots, rooms)}`
                                      : 'no slot now'}
                                  </span>
                                </p>
                              ))
                            : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <MoveTraces key={day.key} moves={moves} />
        </div>
      </div>
    </div>
  );
}
