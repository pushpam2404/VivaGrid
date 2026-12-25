'use client';

import Link from 'next/link';
import { Button } from '@/components/ui';
import { GOAL_OPTIONS } from '@/features/timetable/helpers';
import { describeRepair } from '@/features/timetable/status';
import type { People } from '@/features/timetable/status';
import { useTimetable } from '@/lib/api/hooks';
import type { Timetable, TimetableSummary } from '@/lib/api/types';
import { formatIstDateTime } from '@/lib/time';
import { timetableState } from './shared';
import styles from './history.module.css';

const STATE_WORDS = {
  draft: 'Draft, not published',
  published: 'Published now',
  replaced: 'Replaced',
};

/** What changed and why, from what the timetable itself records. */
function story(item: TimetableSummary, detail: Timetable | undefined, people: People): string {
  if (detail && detail.changes.length > 0) {
    const repair = describeRepair(detail, people);
    return `${repair.detail} ${repair.title}`;
  }
  if (detail && detail.copied_from !== null) {
    const count = detail.moves.length;
    return count === 0
      ? `Same bookings as Timetable ${detail.copied_from}.`
      : `Started from Timetable ${detail.copied_from}. ${count} ${count === 1 ? 'viva differs' : 'vivas differ'} from it.`;
  }
  const goal = GOAL_OPTIONS.find((option) => option.value === item.goal);
  return goal ? `Made from scratch. ${goal.description}` : '';
}

export interface HistoryEntryProps {
  roundId: string;
  item: TimetableSummary;
  people: People;
  compareWith: number | null;
  deletingNumber: number | null;
  onRestore: (item: TimetableSummary) => void;
  onDiscard: (number: number) => void;
}

export function HistoryEntry({
  roundId,
  item,
  people,
  compareWith,
  deletingNumber,
  onRestore,
  onDiscard,
}: HistoryEntryProps) {
  const { data: detail } = useTimetable(roundId, item.number);
  const state = timetableState(item);
  const { scheduled, unscheduled, load_spread: spread } = item.metrics;

  return (
    <li className={styles.entry}>
      <div className={styles.head}>
        <h2>Timetable {item.number}</h2>
        <p className={state === 'published' ? styles.live : styles.state}>{STATE_WORDS[state]}</p>
        <p className={styles.when}>
          {item.published_at ? 'Published' : 'Saved'} {formatIstDateTime(item.published_at ?? item.created_at)}
        </p>
      </div>
      <div className={styles.body}>
        <p className={styles.story}>{story(item, detail, people)}</p>
        <p className={styles.facts}>
          {scheduled} {scheduled === 1 ? 'viva' : 'vivas'} placed,{' '}
          {unscheduled === 0 ? 'nobody waiting' : `${unscheduled} without a slot`}.{' '}
          {spread === 0 ? 'Examiners share evenly.' : `The busiest examiner has ${spread} more than the least busy.`}
        </p>
      </div>
      <div className={styles.actions}>
        {compareWith === null ? null : (
          <Link href={`/rounds/${roundId}/compare?a=${Math.min(compareWith, item.number)}&b=${Math.max(compareWith, item.number)}`}>
            Compare with Timetable {compareWith}
          </Link>
        )}
        {state === 'replaced' ? (
          <Button size="compact" onClick={() => onRestore(item)}>
            Restore as draft
          </Button>
        ) : null}
        {state === 'draft' ? (
          <Button
            variant="quiet"
            size="compact"
            busy={deletingNumber === item.number}
            disabled={deletingNumber !== null}
            onClick={() => onDiscard(item.number)}
          >
            Discard
          </Button>
        ) : null}
      </div>
    </li>
  );
}
