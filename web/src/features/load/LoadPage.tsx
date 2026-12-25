'use client';

import { useState } from 'react';
import { PageTitle } from '@/components/app/PageTitle';
import { StatusBand } from '@/components/app/StatusBand';
import { ButtonLink, Empty, ErrorNote, Select, Waiting } from '@/components/ui';
import { timetableOptionLabel, toError } from '@/features/history/shared';
import { useExaminers, useRound, useTimetable, useTimetables } from '@/lib/api/hooks';
import { headline } from './share';
import type { ShareRow } from './share';
import { ShareTable } from './ShareTable';
import { formatIstDay, formatIstDayKey } from '@/lib/time';
import styles from './load.module.css';

export function LoadPage({ roundId }: { roundId: string }) {
  const roundQuery = useRound(roundId);
  const examinersQuery = useExaminers(roundId);
  const timetablesQuery = useTimetables(roundId);
  const [chosenNumber, setChosenNumber] = useState<number | null>(null);

  const timetables = timetablesQuery.data ?? [];
  const chosen =
    timetables.find((item) => item.number === chosenNumber) ??
    timetables.find((item) => item.is_live) ??
    timetables[0];
  const timetableQuery = useTimetable(roundId, chosen?.number);

  const round = roundQuery.data;
  const examiners = examinersQuery.data;
  const timetable = timetableQuery.data;
  const loadError: unknown =
    roundQuery.error ?? examinersQuery.error ?? timetablesQuery.error ?? timetableQuery.error;

  if (!round || !examiners || !timetablesQuery.data || (chosen && !timetable)) {
    return (
      <>
        <PageTitle title="Each examiner's share" />
        <div className={styles.content}>
          {loadError ? <ErrorNote error={toError(loadError)} /> : <Waiting label="Loading examiners' vivas." />}
        </div>
      </>
    );
  }

  const active = examiners.filter((examiner) => examiner.active);
  if (!timetable || active.length === 0) {
    return (
      <>
        <PageTitle title="No share to show yet." />
        <div className={styles.content}>
          <Empty
            title={timetable ? 'No active examiners' : 'Make a timetable first'}
            description={
              timetable
                ? 'Add examiners on the People page to see their vivas.'
                : 'Each examiner’s vivas show up here once there is a timetable.'
            }
            actions={
              <ButtonLink href={timetable ? `/rounds/${roundId}/people` : `/rounds/${roundId}`}>
                {timetable ? 'Go to People' : 'Go to the timetable'}
              </ButtonLink>
            }
          />
        </div>
      </>
    );
  }

  const slotDays = new Map(round.slots.map((slot) => [slot.id, formatIstDayKey(slot.start_at)]));
  const days = [...new Map(round.slots.map((slot) => [formatIstDayKey(slot.start_at), formatIstDay(slot.start_at)]))]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, label]) => ({ key, label }));

  const rows: Array<ShareRow> = active.map((examiner) => {
    const perDay = new Map<string, number>();
    for (const booking of timetable.bookings) {
      const day = slotDays.get(booking.slot_id);
      if (day && booking.examiner_ids.includes(examiner.id)) {
        perDay.set(day, (perDay.get(day) ?? 0) + 1);
      }
    }
    return {
      examiner,
      perDay,
      total: [...perDay.values()].reduce((sum, count) => sum + count, 0),
      limit: examiner.daily_limit ?? round.daily_limit,
    };
  });

  const { title, detail, over } = headline(rows, days);
  const { metrics } = timetable;

  return (
    <>
      <StatusBand
        tone={over ? 'broken' : 'calm'}
        title={title}
        detail={detail}
        actions={over ? <ButtonLink href={`/rounds/${roundId}`}>Fix it on the timetable</ButtonLink> : null}
      />
      <div className={styles.content}>
        <div className={styles.toolbar}>
          <Select
            label="Timetable"
            value={String(timetable.number)}
            onChange={(event) => setChosenNumber(Number(event.target.value))}
          >
            {timetables.map((item) => (
              <option key={item.number} value={item.number}>
                {timetableOptionLabel(item)}
              </option>
            ))}
          </Select>
          <p>One block is one viva. The line marks an even share.</p>
        </div>

        <ShareTable rows={rows} days={days} />

        <p className={styles.soft}>
          {metrics.scheduled} {metrics.scheduled === 1 ? 'viva needs' : 'vivas need'} {metrics.scheduled * 2} examiner
          seats, shared by {active.length} active {active.length === 1 ? 'examiner' : 'examiners'} over{' '}
          {metrics.examiner_days} examiner {metrics.examiner_days === 1 ? 'day' : 'days'}.{' '}
          {metrics.load_spread > 0 ? `The busiest has ${metrics.load_spread} more than the least busy. ` : ''}The daily limit is {round.daily_limit} unless a row says
          otherwise.
        </p>
      </div>
    </>
  );
}
