'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BoardFloor } from '@/components/board/BesideBoard';
import { PageTitle } from '@/components/app/PageTitle';
import { Button, ButtonLink, Dialog, Empty, ErrorNote, Waiting, useToast } from '@/components/ui';
import { api } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import { useExaminers, useRooms, useRound, useStudents, useTimetables } from '@/lib/api/hooks';
import type { Timetable, TimetableSummary } from '@/lib/api/types';
import { HistoryEntry } from './HistoryEntry';
import { toError } from './shared';
import styles from './history.module.css';

export function HistoryPage({ roundId }: { roundId: string }) {
  const router = useRouter();
  const { push } = useToast();
  const roundQuery = useRound(roundId);
  const timetablesQuery = useTimetables(roundId);

  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<TimetableSummary | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [deletingNumber, setDeletingNumber] = useState<number | null>(null);

  const studentsQuery = useStudents(roundId);
  const examinersQuery = useExaminers(roundId);
  const roomsQuery = useRooms(roundId);

  const timetables = (timetablesQuery.data ?? []).toSorted((x, y) => y.number - x.number);
  const live = timetables.find((item) => item.is_live) ?? null;
  const people = {
    students: new Map((studentsQuery.data ?? []).map((item) => [item.id, item])),
    examiners: new Map((examinersQuery.data ?? []).map((item) => [item.id, item])),
    rooms: new Map((roomsQuery.data ?? []).map((item) => [item.id, item])),
    slots: new Map((roundQuery.data?.slots ?? []).map((item) => [item.id, item])),
  };

  async function handleRestore() {
    if (!restoreTarget) {
      return;
    }
    setActionError(null);
    setRestoring(true);
    try {
      const created = await api<Timetable>(
        `/rounds/${roundId}/timetables/${restoreTarget.number}/undo-to`,
        { method: 'POST' },
      );
      setRestoreTarget(null);
      await Promise.all([timetablesQuery.mutate(), roundQuery.mutate()]);
      push({
        message: `Restored Timetable ${restoreTarget.number} as draft Timetable ${created.number}.`,
      });
      router.push(`/rounds/${roundId}`);
    } catch (error) {
      setActionError(toError(error));
      setRestoreTarget(null);
    } finally {
      setRestoring(false);
    }
  }

  async function handleDeleteDraft(number: number) {
    setActionError(null);
    setDeletingNumber(number);
    try {
      await api<void>(`/rounds/${roundId}/timetables/${number}`, {
        method: 'DELETE',
      });
      await timetablesQuery.mutate();
      push({ message: `Discarded draft Timetable ${number}.` });
    } catch (error) {
      setActionError(toError(error));
    } finally {
      setDeletingNumber(null);
    }
  }

  const loading = timetablesQuery.isLoading || roundQuery.isLoading;
  const loadError: unknown = timetablesQuery.error ?? roundQuery.error;

  const earlier = timetables.filter((item) => item.number !== live?.number).length;
  let title = 'Earlier timetables';
  let detail: string | undefined;
  if (!loading && !loadError) {
    title = live ? `Timetable ${live.number} is published.` : 'Nothing is published yet.';
    if (timetables.length === 0) {
      detail = 'Nothing has been saved.';
    } else if (earlier === 0) {
      detail = 'It is the only one saved.';
    } else {
      detail = `${earlier} ${earlier === 1 ? 'other is' : 'others are'} saved here, newest first.`;
    }
  }

  return (
    <>
      <PageTitle title={title} subtitle={detail} />

      <div className={styles.content}>
        {loading ? <Waiting label="Loading earlier timetables." /> : null}
        {loadError ? <ErrorNote error={toError(loadError)} /> : null}
        <ErrorNote error={actionError} />

        {!loading && !loadError && timetables.length === 0 ? (
          <Empty
            title="No timetables yet"
            description="Each one you make is kept here, so you can see what changed and go back."
            actions={<ButtonLink href={`/rounds/${roundId}`}>Go to the timetable</ButtonLink>}
          />
        ) : null}

        <ol className={styles.list}>
          {timetables.map((item) => (
            <HistoryEntry
              key={item.number}
              roundId={roundId}
              item={item}
              people={people}
              compareWith={live && live.number !== item.number ? live.number : null}
              deletingNumber={deletingNumber}
              onRestore={setRestoreTarget}
              onDiscard={(number) => void handleDeleteDraft(number)}
            />
          ))}
        </ol>
        {timetables.length > 0 && timetables.length < 3 ? <BoardFloor /> : null}
      </div>

      <Dialog
        open={restoreTarget !== null}
        onClose={() => {
          if (!restoring) {
            setRestoreTarget(null);
          }
        }}
        title={restoreTarget ? `Restore Timetable ${restoreTarget.number} as a draft` : 'Restore timetable'}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={restoring}
              onClick={() => setRestoreTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              busy={restoring}
              onClick={() => {
                void handleRestore();
              }}
            >
              Restore as draft
            </Button>
          </>
        }
      >
        <p className={styles.dialogCopy}>
          This makes a new draft from Timetable {restoreTarget?.number}. The published timetable doesn’t change, and vivas that have already started stay where they are.
        </p>
      </Dialog>
    </>
  );
}
