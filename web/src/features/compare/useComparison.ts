'use client';

import { useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { api } from '@/lib/api/client';
import { apiKeys, useTimetable, useTimetables } from '@/lib/api/hooks';
import type { Compare } from '@/lib/api/types';

/** The two timetables named in the address, or the published one and its neighbour. */
export function useComparison(roundId: string, active = true) {
  const searchParams = useSearchParams();
  const timetables = useTimetables(roundId).data ?? [];
  const asked = (name: string) =>
    timetables.find((item) => item.number === Number(searchParams.get(name)))?.number;
  // Older first, newer second, so "was" and "now" read the right way round.
  const base = timetables.find((item) => item.is_live) ?? timetables[0];
  const other = timetables.find((item) => item.number !== base?.number);
  const [older, newer] = base && other ? [base.number, other.number].sort((x, y) => x - y) : [];
  const a = asked('a') ?? older;
  const b = asked('b') ?? newer;
  const pair = active && a !== undefined && b !== undefined && a !== b;

  const compareQuery = useSWR<Compare>(pair ? apiKeys.compare(roundId, a, b) : null, (path: string) =>
    api<Compare>(path),
  );
  const afterQuery = useTimetable(roundId, pair ? b : null);
  return {
    a,
    b,
    pair,
    compare: compareQuery.data,
    after: afterQuery.data,
    error: (compareQuery.error ?? afterQuery.error) as unknown,
  };
}
