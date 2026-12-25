/** The small made-up day on the front page, and the repair the browser works out for it. */

export interface ExampleBooking {
  id: string;
  student: string;
  time: number;
  room: number;
  examiners: readonly [string, string];
}

export type ExampleBoard = ReadonlyArray<ExampleBooking>;

export const TIMES = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'];
export const ROOMS = ['Seminar hall', 'Lab 2', 'Lab 5'];
export const EXAMINERS = ['Nair', 'Iyer', 'Kulkarni', 'Roy', 'Patel', 'Kaur'];

export const START: ExampleBoard = [
  { id: '23CS001', student: 'Aarav Sharma', time: 0, room: 0, examiners: ['Kulkarni', 'Roy'] },
  { id: '23CS002', student: 'Diya Menon', time: 0, room: 1, examiners: ['Kaur', 'Iyer'] },
  { id: '23CS003', student: 'Rohan Joshi', time: 0, room: 2, examiners: ['Patel', 'Nair'] },
  { id: '23CS004', student: 'Ishita Banerjee', time: 1, room: 2, examiners: ['Patel', 'Kaur'] },
  { id: '23CS005', student: 'Karthik Reddy', time: 2, room: 0, examiners: ['Roy', 'Kulkarni'] },
  { id: '23CS006', student: 'Simran Gill', time: 2, room: 1, examiners: ['Iyer', 'Kaur'] },
  { id: '23CS007', student: 'Aditya Rao', time: 3, room: 1, examiners: ['Patel', 'Roy'] },
  { id: '23CS008', student: 'Zoya Khan', time: 4, room: 0, examiners: ['Roy', 'Kaur'] },
  { id: '23CS009', student: 'Meera Pillai', time: 4, room: 1, examiners: ['Kulkarni', 'Patel'] },
  { id: '23CS010', student: 'Kabir Das', time: 4, room: 2, examiners: ['Nair', 'Iyer'] },
  { id: '23CS011', student: 'Tara Bose', time: 5, room: 0, examiners: ['Iyer', 'Kulkarni'] },
  { id: '23CS012', student: 'Sneha Patil', time: 5, room: 1, examiners: ['Patel', 'Nair'] },
];

const TIME_CHANGED = 10_000;
const EXAMINER_CHANGED = 100;
const ROOM_CHANGED = 10;
const MOST_OTHERS_MOVED = 2;

export function placeOf(booking: ExampleBooking): string {
  return `${booking.time}-${booking.room}-${booking.examiners.join('+')}`;
}

export function changedBetween(before: ExampleBoard, after: ExampleBoard) {
  return before.flatMap((was) => {
    const now = after.find((booking) => booking.id === was.id);
    return now && placeOf(now) !== placeOf(was) ? [{ was, now }] : [];
  });
}

function placementsFor(booking: ExampleBooking, away: string) {
  const options: Array<{ booking: ExampleBooking; cost: number }> = [];
  const present = EXAMINERS.filter((name) => name !== away);
  const pairs = present.flatMap((first, index) =>
    present.slice(index + 1).map((second) => {
      const kept = booking.examiners.filter((name) => name === first || name === second);
      const added = [first, second].filter((name) => !kept.includes(name));
      const [one, two] = [...kept, ...added];
      return { examiners: [one, two] as const, replaced: added.length };
    }),
  );
  for (let time = 0; time < TIMES.length; time += 1) {
    for (let room = 0; room < ROOMS.length; room += 1) {
      for (const { examiners, replaced } of pairs) {
        const cost =
          (time === booking.time ? 0 : TIME_CHANGED + Math.abs(time - booking.time)) +
          replaced * EXAMINER_CHANGED +
          (room === booking.room ? 0 : ROOM_CHANGED);
        options.push({ booking: { ...booking, time, room, examiners }, cost });
      }
    }
  }
  return options.sort((a, b) => a.cost - b.cost);
}

function clashes(a: ExampleBooking, b: ExampleBooking): boolean {
  return (
    a.time === b.time &&
    (a.room === b.room || a.examiners.some((name) => b.examiners.includes(name)))
  );
}

function cheapestPlacing(still: ExampleBoard, moving: ExampleBoard, away: string) {
  const options = moving.map((booking) =>
    placementsFor(booking, away).filter(
      (option) => !still.some((other) => clashes(option.booking, other)),
    ),
  );
  const leastLeft = options.map((_, from) =>
    options.slice(from).reduce((sum, choices) => sum + (choices[0]?.cost ?? Infinity), 0),
  );
  let best: { placed: Array<ExampleBooking>; cost: number } | null = null;

  function place(index: number, placed: Array<ExampleBooking>, cost: number) {
    if (index === moving.length) {
      best = { placed, cost };
      return;
    }
    const restAtLeast = leastLeft[index + 1] ?? 0;
    for (const option of options[index]) {
      if (best && cost + option.cost + restAtLeast >= best.cost) {
        return;
      }
      if (!placed.some((other) => clashes(option.booking, other))) {
        place(index + 1, [...placed, option.booking], cost + option.cost);
      }
    }
  }
  place(0, [], 0);
  return best as { placed: Array<ExampleBooking>; cost: number } | null;
}

function groupsOf(board: ExampleBoard, size: number): Array<ExampleBoard> {
  if (size === 0) {
    return [[]];
  }
  return board.flatMap((first, index) =>
    groupsOf(board.slice(index + 1), size - 1).map((rest) => [first, ...rest]),
  );
}

/**
 * Same order as the real repair: everyone stays booked, then as few bookings
 * change as possible, then as few times change as possible. The examiner's own
 * bookings always change, so others join them only when that is not enough.
 */
export function repair(board: ExampleBoard, away: string): ExampleBoard | null {
  const affected = board.filter((booking) => booking.examiners.includes(away));
  const others = board.filter((booking) => !booking.examiners.includes(away));

  for (let extra = 0; extra <= MOST_OTHERS_MOVED; extra += 1) {
    const answers = groupsOf(others, extra).flatMap((group) => {
      const still = others.filter((booking) => !group.includes(booking));
      const answer = cheapestPlacing(still, [...affected, ...group], away);
      return answer ? [answer] : [];
    });
    if (answers.length > 0) {
      const { placed } = answers.reduce((a, b) => (b.cost < a.cost ? b : a));
      return board.map((booking) => placed.find((now) => now.id === booking.id) ?? booking);
    }
  }
  return null;
}

export type MoveResult = { board: ExampleBoard } | { clash: string; time: number };

/** Moves a booking by hand, swapping with whoever is there. Refuses a double booking. */
export function moveByHand(
  board: ExampleBoard,
  id: string,
  time: number,
  room: number,
): MoveResult {
  const from = board.find((booking) => booking.id === id);
  const next = board.map((booking) => {
    if (booking.id === id) {
      return { ...booking, time, room };
    }
    if (from && booking.time === time && booking.room === room) {
      return { ...booking, time: from.time, room: from.room };
    }
    return booking;
  });
  for (const [index, a] of next.entries()) {
    for (const b of next.slice(index + 1)) {
      const clash = a.time === b.time && a.examiners.find((name) => b.examiners.includes(name));
      if (clash) {
        return { clash, time: a.time };
      }
    }
  }
  return { board: next };
}
