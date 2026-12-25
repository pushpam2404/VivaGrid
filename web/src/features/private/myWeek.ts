import type { MyPage } from '@/lib/api/types';
import { formatIstDayKey } from '@/lib/time';

/** A row per day: the times this person is free stand up, their vivas in the marker colour. */
export function myWeek({ slots, bookings }: MyPage) {
  const booked = new Set(bookings.map((item) => item.slot_id));
  const days = new Map<string, string>();
  for (const slot of slots) {
    const key = formatIstDayKey(slot.start_at);
    const mark = booked.has(slot.id) ? '*' : slot.open ? '#' : '.';
    days.set(key, (days.get(key) ?? '') + mark);
  }
  return {
    rows: [...days.values()],
    caption:
      bookings.length > 0
        ? `A row per day: free times, ${bookings.length === 1 ? 'your viva' : 'your vivas'} marked`
        : 'A row per day: your free times',
  };
}
