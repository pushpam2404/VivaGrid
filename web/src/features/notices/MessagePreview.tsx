'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Button, ErrorNote, Waiting } from '@/components/ui';
import { toError } from '@/features/history/shared';
import { api } from '@/lib/api/client';
import {
  apiKeys,
  useExaminers,
  useRooms,
  useStudents,
  useTimetable,
  useTimetables,
} from '@/lib/api/hooks';
import type { Compare, Move, RoundDetail } from '@/lib/api/types';
import { invitationLine, publishedMessages } from './messageText';
import styles from './notices.module.css';

const FIRST_SHOWN = 8;

function Letter({ subject, name, lines }: { subject: string; name: string; lines: ReadonlyArray<string> }) {
  return (
    <div className={styles.letter}>
      <p className={styles.subject}>{subject}</p>
      <p>Hi {name},</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className={styles.letterFoot}>
        Your private page: (their own link)
        <br />
        This link is only for you, so please don&apos;t forward it.
      </p>
    </div>
  );
}

/** The messages the latest publish wrote, worded as the email will read. */
export function MessagePreview({ round, heading, note }: { round: RoundDetail; heading: string; note: string }) {
  const roundId = round.id;
  const timetablesQuery = useTimetables(roundId);
  const studentsQuery = useStudents(roundId);
  const examinersQuery = useExaminers(roundId);
  const roomsQuery = useRooms(roundId);
  const [showAll, setShowAll] = useState(false);

  const timetables = timetablesQuery.data ?? [];
  const live = timetables.find((item) => item.is_live);
  const publishedAt = live?.published_at ?? '';
  const previous = timetables
    .filter((item) => item.published_at !== null && item.published_at < publishedAt)
    .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))[0];

  const firstQuery = useTimetable(roundId, live && !previous ? live.number : null);
  const compareQuery = useSWR<Compare>(
    live && previous ? apiKeys.compare(roundId, previous.number, live.number) : null,
    (path: string) => api<Compare>(path),
  );

  const moves: ReadonlyArray<Move> | undefined = previous
    ? compareQuery.data?.changes
    : firstQuery.data?.bookings.map((booking) => ({
        student_id: booking.student_id,
        before: null,
        after: booking,
        kinds: ['new'],
      }));

  const names = useMemo(
    () => ({
      students: new Map((studentsQuery.data ?? []).map((item) => [item.id, item])),
      examiners: new Map((examinersQuery.data ?? []).map((item) => [item.id, item])),
      rooms: new Map((roomsQuery.data ?? []).map((item) => [item.id, item])),
      slots: new Map(round.slots.map((item) => [item.id, item])),
    }),
    [studentsQuery.data, examinersQuery.data, roomsQuery.data, round.slots],
  );

  const error: unknown =
    timetablesQuery.error ?? studentsQuery.error ?? examinersQuery.error ?? roomsQuery.error ?? firstQuery.error ?? compareQuery.error;
  if (error) {
    return <ErrorNote error={toError(error)} />;
  }

  const ready = studentsQuery.data && examinersQuery.data && roomsQuery.data;
  if (timetablesQuery.data && !live) {
    return (
      <section className={styles.section}>
        <h2>What an invitation says</h2>
        <Letter subject={`Your private page for ${round.name}`} name="(their name)" lines={[invitationLine(round.name)]} />
      </section>
    );
  }
  if (!ready || !moves) {
    return <Waiting label="Writing out the messages." />;
  }

  const messages = publishedMessages(moves, names);
  const shown = showAll ? messages : messages.slice(0, FIRST_SHOWN);

  return (
    <section className={styles.section} aria-labelledby="messages-heading">
      <h2 id="messages-heading">{heading}</h2>
      <p className={styles.soft}>{note}</p>
      {messages.length === 0 ? <p>The latest publish changed nobody&apos;s viva, so it wrote no messages.</p> : null}
      <div className={styles.list}>
        {shown.map((message, index) => (
          <details key={message.key} className={styles.message} open={index === 0}>
            <summary>
              <span className={styles.who}>{message.name}</span>
              <span className={styles.soft}>
                {message.role}
                {message.hasEmail ? '' : ', no email address'}
              </span>
              <span className={styles.gist}>{message.lines.join(' ')}</span>
            </summary>
            <Letter subject={`Your viva time: ${round.name}`} name={message.name} lines={message.lines} />
          </details>
        ))}
      </div>
      {messages.length > shown.length ? (
        <div>
          <Button variant="secondary" onClick={() => setShowAll(true)}>
            Show all {messages.length}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
