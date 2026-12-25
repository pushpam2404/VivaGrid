// Mirrors backend/vivagrid/notices.py and mailer.py. The API has no endpoint that returns
// queued messages, so the wording is rebuilt here from the published timetables.
import type { Booking, Examiner, Move, Room, Slot, Student } from '@/lib/api/types';
import { formatIstDateTime } from '@/lib/time';

export interface MessageNames {
  students: ReadonlyMap<number, Student>;
  examiners: ReadonlyMap<number, Examiner>;
  rooms: ReadonlyMap<number, Room>;
  slots: ReadonlyMap<number, Slot>;
}

export interface Message {
  key: string;
  name: string;
  role: 'Student' | 'Examiner';
  hasEmail: boolean;
  lines: ReadonlyArray<string>;
}

export function invitationLine(roundName: string): string {
  return `You’re part of ${roundName}. Use your private page to mark when you’re free and to see your viva times.`;
}

function words(names: MessageNames) {
  const examiner = (id: number) => names.examiners.get(id)?.name ?? `Examiner ${id}`;
  const day = (booking: Booking) => {
    const slot = names.slots.get(booking.slot_id);
    return slot ? formatIstDateTime(slot.start_at) : `slot ${booking.slot_id}`;
  };
  const where = (booking: Booking) =>
    `${day(booking)} in ${names.rooms.get(booking.room_id)?.name ?? `room ${booking.room_id}`}`;
  const pair = (booking: Booking) => booking.examiner_ids.map(examiner).join(' and ');
  const other = (booking: Booking, id: number) => {
    const rest = booking.examiner_ids.find((eid) => eid !== id);
    return rest === undefined ? 'another examiner' : examiner(rest);
  };
  return { day, where, pair, other };
}

export function studentLine({ before, after }: Move, names: MessageNames): string {
  const { day, where, pair } = words(names);
  if (!after) {
    return before ? `Your viva on ${day(before)} is off the timetable.` : '';
  }
  const now = `${where(after)} with ${pair(after)}`;
  if (!before) {
    return `Your viva is on ${now}.`;
  }
  return `Your viva has changed. It is now on ${now}. Before, it was on ${where(before)} with ${pair(before)}.`;
}

export function examinerLine(move: Move, id: number, names: MessageNames): string | null {
  const { day, where, other } = words(names);
  const { before, after } = move;
  const student = names.students.get(move.student_id)?.name ?? `Student ${move.student_id}`;
  const wasIn = before?.examiner_ids.includes(id) ?? false;
  if (after?.examiner_ids.includes(id)) {
    const now = `${where(after)} with ${other(after, id)}`;
    if (!wasIn || !before) {
      return `You’re examining ${student} on ${now}.`;
    }
    return `${student}’s viva has changed. It is now on ${now}. Before, it was on ${where(before)} with ${other(before, id)}.`;
  }
  return before && wasIn ? `You’re no longer examining ${student} on ${day(before)}.` : null;
}

/** One message per person in the before or after of a change, students first. */
export function publishedMessages(moves: ReadonlyArray<Move>, names: MessageNames): Array<Message> {
  const byName = (a: Message, b: Message) => a.name.localeCompare(b.name);
  const students = moves.map((move): Message => {
    const person = names.students.get(move.student_id);
    return {
      key: `student-${move.student_id}`,
      name: person?.name ?? `Student ${move.student_id}`,
      role: 'Student',
      hasEmail: Boolean(person?.email),
      lines: [studentLine(move, names)],
    };
  });

  const lines = new Map<number, Array<string>>();
  for (const move of moves) {
    const ids = new Set([...(move.before?.examiner_ids ?? []), ...(move.after?.examiner_ids ?? [])]);
    for (const id of ids) {
      const line = examinerLine(move, id, names);
      if (line) {
        lines.set(id, [...(lines.get(id) ?? []), line]);
      }
    }
  }
  const examiners = [...lines].map(([id, own]): Message => {
    const person = names.examiners.get(id);
    return {
      key: `examiner-${id}`,
      name: person?.name ?? `Examiner ${id}`,
      role: 'Examiner',
      hasEmail: Boolean(person?.email),
      lines: own,
    };
  });

  return [...students.sort(byName), ...examiners.sort(byName)];
}
