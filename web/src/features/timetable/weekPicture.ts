import type { RoundDetail, Timetable } from '@/lib/api/types';
import { formatIstDayKey } from '@/lib/time';
import type { People } from './status';

/** The whole round as board rows: times down, each day's rooms across, a gap between days. */
export function weekPicture(round: RoundDetail, timetable: Timetable, people: People) {
  const roomIds = [...people.rooms.values()].filter((room) => room.active).map((room) => room.id);
  const days = Map.groupBy(round.slots, (slot) => formatIstDayKey(slot.start_at));
  const booked = new Set(timetable.bookings.map((item) => `${item.slot_id}-${item.room_id}`));
  const marked = new Set(
    timetable.moves.flatMap(({ after }) => (after ? [`${after.slot_id}-${after.room_id}`] : [])),
  );
  const longest = Math.max(0, ...[...days.values()].map((slots) => slots.length));
  const rows = Array.from({ length: longest }, (_, index) =>
    [...days.values()]
      .map((slots) =>
        roomIds
          .map((room) => {
            const place = `${slots[index]?.id}-${room}`;
            return marked.has(place) ? '*' : booked.has(place) ? '#' : slots[index] ? '.' : ' ';
          })
          .join(''),
      )
      .join(' '),
  );
  return {
    rows,
    caption: `Every day and room: ${booked.size} booked${marked.size ? `, ${marked.size} changed` : ''}`,
  };
}
