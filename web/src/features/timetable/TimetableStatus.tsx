'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { StatusBand } from '@/components/app/StatusBand';
import { Button, ButtonLink, Popover } from '@/components/ui';
import type { RoundDetail, Timetable, TimetableSummary } from '@/lib/api/types';
import { formatIstDay } from '@/lib/time';
import {
  countOf,
  formatElapsedClock,
  formatLoadSentence,
  formatPlace,
  formatSolveSeconds,
  slugifyRoundName,
} from './helpers';
import { describeTimetable } from './status';
import type { People } from './status';
import styles from './status.module.css';

export interface TimetableStatusProps {
  round: RoundDetail;
  timetable: Timetable;
  liveSummary: TimetableSummary | null;
  people: People;
  /** How many people the latest publish wrote to, while they still need telling. */
  toTell: number;
  /** First visit to a demo: point at the one thing worth trying. */
  invite: boolean;
  solvingKind: 'generate' | 'repair' | null;
  solvingElapsed: number;
  actionBusy: boolean;
  publishBlocked: boolean;
  /** The "who can’t make it" form, while that question is open. */
  awayForm: ReactNode;
  onAskWho: () => void;
  onShowConflict: () => void;
  onCancelAsk: () => void;
  onMakeNew: () => void;
  onDiscardDraft: () => void;
  onOpenPublish: () => void;
  onShowLive: () => void;
}

function proofSentence({ metrics }: Timetable): string {
  return metrics.proven_best
    ? 'Every possibility was checked: nothing better exists.'
    : 'Time ran out before every possibility was checked, so a better one may exist.';
}

function MoveSentence({ timetable, people }: { timetable: Timetable; people: People }) {
  const rest = timetable.moves.length - 2;
  return (
    <ul className={styles.moves}>
      {timetable.moves.map(({ student_id, before, after }) => {
        const samePlace =
          before?.slot_id === after?.slot_id && before?.room_id === after?.room_id;
        return (
          <li key={student_id}>
            <strong>{people.students.get(student_id)?.name}</strong>{' '}
            {after
              ? samePlace
                ? 'keeps the slot, new examiner'
                : `to ${formatPlace(after, before, people.slots, people.rooms)}`
              : 'has no slot now'}
          </li>
        );
      })}
      {rest > 0 ? (
        <li className={styles.rest}>
          <a href="#changes">and {rest} more</a>
        </li>
      ) : null}
    </ul>
  );
}

export function TimetableStatus({
  round,
  timetable,
  liveSummary,
  people,
  toTell,
  invite,
  solvingKind,
  solvingElapsed,
  actionBusy,
  publishBlocked,
  awayForm,
  onAskWho,
  onShowConflict,
  onCancelAsk,
  onMakeNew,
  onDiscardDraft,
  onOpenPublish,
  onShowLive,
}: TimetableStatusProps) {
  const base = `/rounds/${round.id}`;
  const isDraft = timetable.status === 'draft';
  const isReview = isDraft && timetable.copied_from !== null;
  const { metrics } = timetable;

  if (solvingKind || awayForm) {
    const isRepair = solvingKind !== 'generate';
    return (
      <StatusBand
        title={isRepair ? "Who can’t make it?" : 'Making a new timetable.'}
        detail={
          <span role="status">
            {!solvingKind
              ? 'Nothing changes for anyone until you publish.'
              : isRepair
                ? 'Looking for the fewest changes that work.'
                : 'Trying to give every student a slot.'}
          </span>
        }
        actions={
          solvingKind ? (
            <span className={styles.clock}>{formatElapsedClock(solvingElapsed)} of up to 0:10</span>
          ) : (
            <Button onClick={onCancelAsk}>Cancel</Button>
          )
        }
      >
        {awayForm ?? <span className={styles.facts}>The one on the board stays until this is ready.</span>}
      </StatusBand>
    );
  }

  const { tone, title, detail } = describeTimetable(timetable, people, invite);
  return (
    <StatusBand
      tone={tone}
      title={title}
      detail={detail}
      actions={
        <div className={styles.actions}>
          {isDraft ? (
            <>
              {isReview ? (
                <Button disabled={actionBusy} onClick={onDiscardDraft}>
                  Go back
                </Button>
              ) : null}
              {tone === 'broken' ? (
                <Button variant="primary" onClick={onShowConflict}>
                  Show the first one
                </Button>
              ) : null}
              <Button
                variant={tone === 'broken' ? 'secondary' : 'primary'}
                disabled={actionBusy || publishBlocked}
                onClick={onOpenPublish}
              >
                {isReview ? 'Publish these changes' : 'Publish'}
              </Button>
            </>
          ) : timetable.is_live ? (
            <>
              {toTell > 0 ? (
                <ButtonLink href={`${base}/notices`}>Tell {countOf(toTell, 'person', 'people')}</ButtonLink>
              ) : null}
              <Button variant={toTell > 0 ? 'secondary' : 'primary'} onClick={onAskWho}>
                Someone can’t make it
              </Button>
            </>
          ) : (
            <>
              <Link href={`${base}/history`}>Bring it back</Link>
              <Button variant="primary" onClick={onShowLive}>
                {liveSummary ? 'Show the published one' : 'Show the newest one'}
              </Button>
            </>
          )}
          <Popover label="More">
            {isDraft ? (
              <button type="button" onClick={onAskWho}>
                {isReview ? "Someone else can’t make it" : "Someone can’t make it"}
              </button>
            ) : null}
            <button type="button" onClick={onMakeNew}>
              Make a new timetable
            </button>
            {isDraft && !isReview ? (
              <button type="button" disabled={actionBusy} onClick={onDiscardDraft}>
                Discard this draft
              </button>
            ) : null}
            {round.live_timetable_id !== null ? (
              <a
                href={`/api/rounds/${round.id}/calendar.ics`}
                download={`vivagrid-${slugifyRoundName(round.name)}.ics`}
              >
                Export the published calendar
              </a>
            ) : null}
            <Link href={`${base}/load`}>Each examiner’s share</Link>
            <Link href={`${base}/compare`}>Compare two timetables</Link>
            <Link href={`${base}/history`}>Earlier timetables</Link>
          </Popover>
        </div>
      }
    >
      {isReview && timetable.moves.length > 0 ? (
        <MoveSentence timetable={timetable} people={people} />
      ) : (
        <p className={styles.facts}>
          <span>{timetable.conflicts.length === 0 ? 'No rule is broken.' : null}</span>{' '}
          <Link href={`${base}/load`}>{formatLoadSentence(metrics)}</Link>{' '}
          {metrics.last_day ? `The last viva is on ${formatIstDay(metrics.last_day)}.` : ''}
        </p>
      )}
      <div className={styles.about}>
        <Popover label="About this timetable" closeOnPress={false}>
          <div className={styles.panel}>
            <p>
              Timetable {timetable.number}
              {isDraft ? ', a draft' : timetable.is_live ? ', published' : ', replaced'}
              {timetable.copied_from !== null ? `, made from Timetable ${timetable.copied_from}` : ''}
              {isDraft && liveSummary ? `. Timetable ${liveSummary.number} is still published` : ''}.
            </p>
            <p>{proofSentence(timetable)}</p>
            <dl>
              <dt>Students placed</dt>
              <dd>{metrics.scheduled} of {metrics.scheduled + metrics.unscheduled}</dd>
              <dt>Most vivas minus fewest, per examiner</dt>
              <dd>{metrics.load_spread}</dd>
              <dt>Days in, added up over examiners</dt>
              <dd>{metrics.examiner_days}</dd>
              <dt>Time to work it out</dt>
              <dd>{formatSolveSeconds(metrics.solve_ms)}</dd>
            </dl>
          </div>
        </Popover>
      </div>
    </StatusBand>
  );
}
