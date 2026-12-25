import { Lock, OctagonAlert, Pin } from 'lucide-react';
import type { Booking, Conflict, Move } from '@/lib/api/types';
import { VivaBlock } from '@/components/ui/VivaBlock';
import type { VivaBlockState } from '@/components/ui/VivaBlock';
import { formatWasNote, shortExaminerLabel } from './helpers';
import type { People } from './status';

export interface BookingCellProps {
  booking: Booking;
  people: People;
  conflicts: ReadonlyArray<Conflict>;
  move: Move | undefined;
  started: boolean;
  noticeHours: number;
  selected: boolean;
  /** Stands back while something else on the board needs attention. */
  quiet: boolean;
  onSelect: (studentId: number) => void;
}

function blockState(hasConflict: boolean, moved: boolean, quiet: boolean): VivaBlockState {
  if (quiet) {return 'quiet';}
  if (hasConflict) {return 'conflict';}
  return moved ? 'moved' : 'still';
}

export function BookingCell({
  booking,
  people: { students, examiners, slots, rooms },
  conflicts,
  move,
  started,
  noticeHours,
  selected,
  quiet,
  onSelect,
}: BookingCellProps) {
  const student = students.get(booking.student_id);
  const hasConflict = conflicts.length > 0;
  const cannotMove = started || booking.frozen;

  let note: string | undefined;
  if (hasConflict) {
    note = conflicts[0].message;
  } else if (move) {
    note = formatWasNote(move, slots, rooms, examiners);
  } else if (started) {
    note = 'Started';
  }

  const hints = [
    booking.pinned ? 'Pinned. Repairs and new runs leave it alone.' : '',
    booking.frozen
      ? `Starts within the notice period (${noticeHours} h). Repairs never move it.`
      : '',
    hasConflict ? conflicts[0].message : '',
  ].filter(Boolean);

  return (
    <VivaBlock
      slim
      data-block={booking.student_id}
      data-place={`${booking.slot_id}:${booking.room_id}:${booking.examiner_ids.toSorted((a, b) => a - b).join()}`}
      name={student?.name ?? 'Unknown student'}
      detail={`${rooms.get(booking.room_id)?.code ?? ''}, ${shortExaminerLabel(booking.examiner_ids, examiners)}`}
      note={note}
      icons={
        <>
          {hasConflict ? <OctagonAlert size={16} aria-label="Conflict" /> : null}
          {booking.pinned ? <Pin size={16} aria-label="Pinned" /> : null}
          {cannotMove ? <Lock size={16} aria-label="Can’t move any more" /> : null}
        </>
      }
      state={blockState(hasConflict, Boolean(move), quiet)}
      fixed={cannotMove}
      selected={selected}
      title={hints.length > 0 ? hints.join(' ') : undefined}
      aria-pressed={selected}
      onClick={() => onSelect(booking.student_id)}
    />
  );
}
