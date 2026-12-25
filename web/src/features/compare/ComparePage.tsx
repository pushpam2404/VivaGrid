'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { PageTitle } from '@/components/app/PageTitle';
import { Button, ButtonLink, Empty, ErrorNote, Select, Waiting } from '@/components/ui';
import { timetableOptionLabel, toError } from '@/features/history/shared';
import { api } from '@/lib/api/client';
import {
  apiKeys,
  useExaminers,
  useRooms,
  useRound,
  useStudents,
  useTimetable,
  useTimetables,
} from '@/lib/api/hooks';
import type { Compare, Metrics } from '@/lib/api/types';
import { formatIstDay } from '@/lib/time';
import { ChangePairs } from './ChangePairs';
import { CompareBoard } from './CompareBoard';
import { DifferenceTable } from './DifferenceTable';
import styles from './compare.module.css';

const MEASURES: ReadonlyArray<[keyof Metrics, string]> = [
  ['scheduled', 'Vivas placed'],
  ['unscheduled', 'Without a slot'],
  ['load_spread', 'Gap between the busiest and least busy examiner'],
  ['examiner_days', 'Examiner days'],
  ['last_day', 'Last viva day'],
];

function measure(metrics: Metrics, key: keyof Metrics): string {
  if (key === 'last_day') {
    return metrics.last_day ? formatIstDay(`${metrics.last_day}T12:00:00+05:30`) : 'None';
  }
  return String(metrics[key]);
}

export function ComparePage({ roundId }: { roundId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roundQuery = useRound(roundId);
  const timetablesQuery = useTimetables(roundId);
  const studentsQuery = useStudents(roundId);
  const examinersQuery = useExaminers(roundId);
  const roomsQuery = useRooms(roundId);

  const timetables = timetablesQuery.data ?? [];
  const asked = (name: string) => timetables.find((item) => item.number === Number(searchParams.get(name)))?.number;
  // Older on the left, newer on the right, so "was" and "now" read the right way round.
  const base = timetables.find((item) => item.is_live) ?? timetables[0];
  const other = timetables.find((item) => item.number !== base?.number);
  const [older, newer] = base && other ? [base.number, other.number].sort((x, y) => x - y) : [];
  const a = asked('a') ?? older;
  const b = asked('b') ?? newer;
  const pair = a !== undefined && b !== undefined && a !== b;

  const compareQuery = useSWR<Compare>(pair ? apiKeys.compare(roundId, a, b) : null, (path: string) =>
    api<Compare>(path),
  );
  const afterQuery = useTimetable(roundId, pair ? b : null);

  function choose(nextA: number, nextB: number) {
    router.replace(`/rounds/${roundId}/compare?a=${nextA}&b=${nextB}`, { scroll: false });
  }

  const error: unknown =
    roundQuery.error ?? timetablesQuery.error ?? studentsQuery.error ?? examinersQuery.error ??
    roomsQuery.error ?? compareQuery.error ?? afterQuery.error;
  const round = roundQuery.data;
  const students = studentsQuery.data;
  const examiners = examinersQuery.data;
  const rooms = roomsQuery.data;

  if (!round || !timetablesQuery.data || !students || !examiners || !rooms) {
    return (
      <>
        <PageTitle title="Compare two timetables" />
        <div className={styles.content}>
          {error ? <ErrorNote error={toError(error)} /> : <Waiting label="Loading timetables." />}
        </div>
      </>
    );
  }

  if (timetables.length < 2) {
    const none = timetables.length === 0;
    return (
      <>
        <PageTitle title="There is nothing to compare yet." />
        <div className={styles.content}>
          <Empty
            title={none ? 'Make a timetable first' : 'There is only one timetable'}
            description={
              none
                ? 'Once there are two, the differences between them show up here.'
                : "Say someone can’t make it, or make a new timetable. Then you can compare it with this one."
            }
            actions={<ButtonLink href={`/rounds/${roundId}`}>Go to the timetable</ButtonLink>}
          />
        </div>
      </>
    );
  }

  const compare = compareQuery.data;
  const after = afterQuery.data;
  const lookups = {
    students: new Map(students.map((item) => [item.id, item])),
    examiners: new Map(examiners.map((item) => [item.id, item])),
    rooms: new Map(rooms.map((item) => [item.id, item])),
    slots: new Map(round.slots.map((item) => [item.id, item])),
  };

  let title = 'Choose two different timetables.';
  let detail = '';
  if (pair && compare && after) {
    const count = compare.changes.length;
    const changed = new Set(compare.changes.map((change) => change.student_id));
    const same = after.bookings.filter((booking) => !changed.has(booking.student_id)).length;
    title =
      count === 0
        ? 'Nothing differs.'
        : `${count} ${count === 1 ? 'viva differs' : 'vivas differ'}. ${same} ${same === 1 ? 'is' : 'are'} the same.`;
    detail = `Timetable ${b} compared with Timetable ${a}.`;
  } else if (pair) {
    title = 'Comparing two timetables.';
  }

  return (
    <>
      <PageTitle title={title} subtitle={detail || undefined} />
      <div className={styles.content}>
        <div className={styles.controls}>
          {(['Before', 'After'] as const).map((label) => (
            <Select
              key={label}
              label={label}
              value={String(label === 'Before' ? a : b)}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (a !== undefined && b !== undefined) {
                  choose(label === 'Before' ? next : a, label === 'After' ? next : b);
                }
              }}
            >
              {timetables.map((item) => (
                <option key={item.number} value={item.number}>
                  {timetableOptionLabel(item)}
                </option>
              ))}
            </Select>
          ))}
          <Button variant="secondary" disabled={!pair} onClick={() => pair && choose(b, a)}>
            Swap
          </Button>
        </div>

        {error ? <ErrorNote error={toError(error)} /> : null}
        {pair && !error && (!compare || !after) ? <Waiting label="Comparing timetables." /> : null}

        {pair && compare && after ? (
          <>
            {compare.changes.length > 0 ? (
              <>
                <div className={styles.wide}>
                  <CompareBoard key={`${a}-${b}`} moves={compare.changes} bookings={after.bookings} {...lookups} />
                  <DifferenceTable a={a} b={b} moves={compare.changes} {...lookups} />
                </div>
                <div className={styles.narrow}>
                  <ChangePairs moves={compare.changes} {...lookups} />
                </div>
              </>
            ) : (
              <p>
                Timetable {a} and Timetable {b} have the same bookings.
              </p>
            )}

            <section className={styles.measures} aria-labelledby="measures-heading">
              <h2 id="measures-heading">How they measure up</h2>
              <table>
                <thead>
                  <tr>
                    <td />
                    <th scope="col">Timetable {a}</th>
                    <th scope="col">Timetable {b}</th>
                  </tr>
                </thead>
                <tbody>
                  {MEASURES.map(([key, label]) => {
                    const before = measure(compare.a_metrics, key);
                    const now = measure(compare.b_metrics, key);
                    return (
                      <tr key={key}>
                        <th scope="row">{label}</th>
                        <td>{before}</td>
                        <td className={before === now ? undefined : styles.changed}>{now}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}
