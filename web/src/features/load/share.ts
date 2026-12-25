import type { Examiner } from '@/lib/api/types';

export interface ShareRow {
  examiner: Examiner;
  perDay: ReadonlyMap<string, number>;
  total: number;
  limit: number;
}

export interface Day {
  key: string;
  label: string;
}

const vivas = (count: number) => (count === 1 ? 'viva' : 'vivas');

function named(rows: ReadonlyArray<ShareRow>): string {
  return rows.length === 1 ? rows[0].examiner.name : `${rows.length} examiners`;
}

/** Who has too many and who has few, as the two halves of the band's sentence. */
export function headline(rows: ReadonlyArray<ShareRow>, days: ReadonlyArray<Day>) {
  const totals = rows.map((row) => row.total);
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  const title =
    min === max
      ? `Every examiner takes ${max} ${vivas(max)}.`
      : `Each examiner takes ${min} to ${max} ${vivas(max)}.`;

  const overRows = rows.filter((row) => [...row.perDay.values()].some((count) => count > row.limit));
  if (overRows.length > 0) {
    const [first] = overRows;
    const day = days.find((item) => (first.perDay.get(item.key) ?? 0) > first.limit);
    const detail =
      overRows.length === 1
        ? `${first.examiner.name} is over the daily limit on ${day?.label}.`
        : `${overRows.length} examiners are over their daily limit.`;
    return { title, detail, over: true };
  }

  if (min === max) {
    return { title, detail: 'Nobody has more than anyone else.', over: false };
  }
  const most = rows.filter((row) => row.total === max);
  const fewest = rows.filter((row) => row.total === min);
  const detail = `${named(most)} ${most.length === 1 ? 'has' : 'have'} the most, ${named(fewest)} the fewest.`;
  return { title, detail, over: false };
}
