import type { StatusTone } from '@/components/app/StatusBand';
import type {
  Examiner,
  RepairChange,
  Room,
  Slot,
  Student,
  Timetable,
} from '@/lib/api/types';
import { formatIstDay, formatIstTime } from '@/lib/time';
import { countOf } from './helpers';

export interface People {
  students: ReadonlyMap<number, Student>;
  examiners: ReadonlyMap<number, Examiner>;
  rooms: ReadonlyMap<number, Room>;
  slots: ReadonlyMap<number, Slot>;
}

interface Statement {
  tone: StatusTone;
  title: string;
  detail: string;
}

function describeAbsence(change: RepairChange, people: People): string {
  if (change.type === 'withdrawn') {
    return `${people.students.get(change.student_id)?.name ?? 'A student'} withdrew.`;
  }
  const names = { student: people.students, examiner: people.examiners, room: people.rooms };
  const who = names[change.kind].get(change.id)?.name ?? 'Someone';
  const verb = change.kind === 'room' ? "can’t be used" : "can’t make it";
  if (change.slot_ids === 'all') {
    return `${who} ${verb} at any time in this round.`;
  }
  const away = change.slot_ids.flatMap((id) => people.slots.get(id) ?? []);
  const last = away.at(-1);
  return last
    ? `${who} ${verb} on ${formatIstDay(away[0].start_at)}, ${formatIstTime(away[0].start_at)} to ${formatIstTime(last.end_at)}.`
    : `${who} ${verb}.`;
}

function brokenRules(timetable: Timetable): Statement | null {
  const broken = new Set(timetable.conflicts.map((conflict) => conflict.student_id)).size;
  if (broken === 0) {return null;}
  const frozen = timetable.bookings.some(
    (b) => b.frozen && timetable.conflicts.some((c) => c.student_id === b.student_id),
  );
  return {
    tone: 'broken',
    title: `${countOf(broken, 'booking breaks', 'bookings break')} a rule.`,
    detail: frozen
      ? 'One is frozen. Move it by hand or take it off before publishing.'
      : 'Select a red block to see why, then move it.',
  };
}

export function describeRepair(timetable: Timetable, people: People): Statement {
  const { moved } = timetable.metrics;
  const lost = timetable.moves.filter((move) => !move.after).length;
  const added = timetable.moves.filter((move) => !move.before).length;
  const stay = timetable.bookings.length - moved - added;
  const parts = [
    moved > 0 ? countOf(moved, 'booking changes', 'bookings change') : '',
    lost > 0 ? `${lost} ${lost === 1 ? 'comes' : 'come'} off` : '',
    added > 0 ? `${added} ${added === 1 ? 'is' : 'are'} new` : '',
  ].filter(Boolean);
  const reasons = timetable.changes.map((change) => describeAbsence(change, people));
  const [reason = ''] = reasons;

  return {
    tone: 'changes',
    title: `${parts.length > 0 ? parts.join(', ') : 'Nothing has to change'}. ${stay} stay put.`,
    detail: reasons.length > 1 ? `${reason} And ${reasons.length - 1} more.` : reason,
  };
}

export function describeTimetable(
  timetable: Timetable,
  people: People,
  invite: boolean,
): Statement {
  const broken = brokenRules(timetable);
  if (broken) {return broken;}
  if (timetable.status === 'draft' && timetable.copied_from !== null) {
    return describeRepair(timetable, people);
  }

  if (timetable.status !== 'draft' && !timetable.is_live) {
    return {
      tone: 'calm',
      title: `Timetable ${timetable.number} was replaced.`,
      detail: 'You’re looking at how it was. Nobody else sees it now.',
    };
  }

  const { scheduled, unscheduled } = timetable.metrics;
  if (timetable.status === 'draft') {
    return unscheduled > 0
      ? {
          tone: 'calm',
          title: `${scheduled} of ${scheduled + unscheduled} students have a slot.`,
          detail: `Place the other ${unscheduled}, or publish without them.`,
        }
      : {
          tone: 'calm',
          title: 'Every student has a slot.',
          detail: "It’s still a draft. Publish it when it looks right.",
        };
  }

  let detail = 'Every student has a slot.';
  if (invite) {
    detail = 'Try it: say an examiner is away, and watch what moves.';
  } else if (unscheduled > 0) {
    detail = `${countOf(unscheduled, 'student has', 'students have')} no slot yet.`;
  }
  return { tone: 'calm', title: 'The timetable is published.', detail };
}
