'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { StatusBand } from '@/components/app/StatusBand';
import { BoardFloor } from '@/components/board/BesideBoard';
import { DemoButton } from '@/components/site/DemoButton';
import { Button, ButtonLink, Empty, ErrorNote, Waiting, useToast } from '@/components/ui';
import { AppFrame } from '@/features/auth/AppFrame';
import { ApiError, api } from '@/lib/api/client';
import { apiKeys, useMe } from '@/lib/api/hooks';
import type { Round } from '@/lib/api/types';
import { formatIstDay } from '@/lib/time';
import { CreateRoundDialog } from './CreateRoundDialog';
import styles from './rounds.module.css';

function formatDayLabel(isoDate: string): string {
  return formatIstDay(`${isoDate}T12:00:00+05:30`);
}

function formatExpiry(expiresAt: string, nowMs: number): string {
  const diffMs = Math.max(0, new Date(expiresAt).getTime() - nowMs);
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} h ${minutes} min`;
}

function roundStateLine(round: Round, nowMs: number | null): string {
  if (round.is_demo) {
    const expiry =
      round.expires_at && nowMs !== null
        ? ` Deletes itself in ${formatExpiry(round.expires_at, nowMs)}.`
        : ' Deletes itself after 24 hours.';
    return round.live_timetable_id !== null
      ? `Fictional demo data, published.${expiry}`
      : `Fictional demo data, not published yet.${expiry}`;
  }

  return round.live_timetable_id !== null
    ? 'Published. Open it to see the timetable or make changes.'
    : 'Not published yet. Open it to see the next step.';
}

function getRoundsBand({
  isLoading,
  isAuthError,
  hasError,
  totalCount,
  realRounds,
  demoCount,
}: {
  isLoading: boolean;
  isAuthError: boolean;
  hasError: boolean;
  totalCount: number;
  realRounds: Array<Round>;
  demoCount: number;
}): { tone: 'calm' | 'broken'; title: string; detail: string } {
  if (isLoading) {
    return { tone: 'calm', title: 'Loading your rounds.', detail: 'One moment.' };
  }
  if (isAuthError) {
    return {
      tone: 'calm',
      title: 'Sign in to open your rounds.',
      detail: 'Or try the demo with fictional data.',
    };
  }
  if (hasError) {
    return { tone: 'broken', title: "Couldn’t load your rounds.", detail: 'Nothing was changed.' };
  }
  if (totalCount === 0) {
    return {
      tone: 'calm',
      title: 'No rounds yet.',
      detail: 'Start with a name and dates to build a timetable.',
    };
  }
  if (realRounds.length === 0 && demoCount > 0) {
    return {
      tone: 'calm',
      title: 'No coordinator rounds yet.',
      detail: 'Try the demo below, or create your first round.',
    };
  }
  if (realRounds.length === 1) {
    const only = realRounds[0];
    return {
      tone: 'calm',
      title: '1 round.',
      detail:
        only && only.live_timetable_id !== null
          ? 'It is published and ready for changes.'
          : 'It still needs setup before publishing.',
    };
  }
  const publishedCount = realRounds.filter((round) => round.live_timetable_id !== null).length;
  const draftCount = realRounds.length - publishedCount;
  const detail =
    draftCount === 0
      ? 'All published and ready for changes.'
      : publishedCount === 0
        ? 'None are published yet.'
        : `${publishedCount} published. ${draftCount} still being set up.`;
  return { tone: 'calm', title: `${realRounds.length} rounds.`, detail };
}

interface RoundRowProps {
  round: Round;
  nowMs: number | null;
}

function RoundRow({ round, nowMs }: RoundRowProps) {
  const isPublished = round.live_timetable_id !== null;
  const dateRange =
    round.last_day !== round.first_day
      ? `${formatDayLabel(round.first_day)} to ${formatDayLabel(round.last_day)}`
      : formatDayLabel(round.first_day);

  return (
    <li className={`${styles.row} ${round.is_demo ? styles.rowDemo : ''}`}>
      <div className={styles.rowMain}>
        <h3 className={styles.rowTitle}>
          <Link href={`/rounds/${round.id}`} className={styles.rowLink}>
            {round.name}
          </Link>
        </h3>
        <p className={`${styles.rowState} ${isPublished ? '' : styles.rowStateDraft}`}>
          {roundStateLine(round, nowMs)}
        </p>
        <p className={styles.rowMeta}>
          {`${dateRange} · ${round.day_start.slice(0, 5)} to ${round.day_end.slice(0, 5)} IST · ${round.viva_minutes} min vivas`}
        </p>
      </div>
      <Link href={`/rounds/${round.id}`} className={styles.rowAction}>
        {isPublished ? 'Open timetable' : 'Continue setup'}
      </Link>
    </li>
  );
}

export function RoundsListView() {
  const router = useRouter();
  const toast = useToast();
  const { data: me } = useMe();
  const { data: rounds, error, isLoading, mutate } = useSWR<Array<Round>, Error>(
    apiKeys.rounds(),
    (path: string) => api<Array<Round>>(path),
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const hasDemoRound = rounds?.some((round) => round.is_demo && round.expires_at) ?? false;

  useEffect(() => {
    if (!hasDemoRound) {
      return;
    }
    const immediate = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [hasDemoRound]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await api<void>('/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch {
      toast.push({ message: 'Could not sign out. Please try again.', tone: 'correction' });
      setSigningOut(false);
    }
  }

  function handleCreated(round: Round) {
    setDialogOpen(false);
    toast.push({ message: `Created ${round.name}.` });
    void mutate();
    router.push(`/rounds/${round.id}`);
  }

  const isAuthError = error instanceof ApiError && error.status === 401;
  const canCreate = me?.is_coordinator === true;
  const isSignedIn = me?.is_coordinator === true || Boolean(me?.demo_round_id);

  const realRounds = (rounds ?? []).filter((round) => !round.is_demo);
  const demoRounds = (rounds ?? []).filter((round) => round.is_demo);

  const band = getRoundsBand({
    isLoading,
    isAuthError,
    hasError: Boolean(error),
    totalCount: rounds?.length ?? 0,
    realRounds,
    demoCount: demoRounds.length,
  });

  return (
    <AppFrame
      headerAction={
        isSignedIn ? (
          <button
            type="button"
            className={styles.headerLink}
            disabled={signingOut}
            onClick={() => {
              void handleSignOut();
            }}
          >
            Sign out
          </button>
        ) : (
          <Link href="/sign-in" className={styles.headerLink}>
            Coordinator sign in
          </Link>
        )
      }
    >
      <StatusBand
        tone={band.tone}
        title={band.title}
        detail={band.detail}
        actions={
          isAuthError ? (
            <>
              <ButtonLink href="/sign-in">Coordinator sign in</ButtonLink>
              <DemoButton label="Try the demo" variant="secondary" />
            </>
          ) : error ? (
            <Button variant="primary" onClick={() => void mutate()}>
              Try again
            </Button>
          ) : canCreate ? (
            <Button variant="primary" onClick={() => setDialogOpen(true)}>
              New round
            </Button>
          ) : null
        }
      />

      <div className={`${styles.content} ${realRounds.length > 0 ? styles.both : ''}`}>
        {me && !me.is_coordinator && me.demo_round_id ? (
          <div className={styles.noticeRow}>
            <span>A demo has one fictional round. Sign in as coordinator to create your own.</span>
            <Link href="/sign-in" className={styles.inlineLink}>
              Coordinator sign in
            </Link>
          </div>
        ) : null}

        {isLoading ? (
          <Waiting label="Loading your rounds." />
        ) : isAuthError ? (
          <Empty
            title="Coordinator access needed"
            description="Sign in with the coordinator password to open or create your own rounds, or try a fictional demo round without signing in."
          />
        ) : error ? (
          <ErrorNote error={error} />
        ) : !rounds || rounds.length === 0 ? (
          <section className={styles.section} aria-labelledby="demo-heading">
            <h2 className={styles.sectionHeading} id="demo-heading">
              Try the demo (fictional data)
            </h2>
            <p className={styles.sectionNote}>
              Want to see a full timetable first? Start a demo filled with fictional students,
              examiners and rooms. It deletes itself after 24 hours.
            </p>
            <div className={styles.demoFooter}>
              <DemoButton label="Start a fictional demo" variant="secondary" inlineStatus />
            </div>
          </section>
        ) : (
          <>
            {realRounds.length > 0 ? (
              <section className={styles.section} aria-labelledby="rounds-heading">
                <h2 className={styles.sectionHeading} id="rounds-heading">
                  Your rounds
                </h2>
                <ul className={styles.list}>
                  {realRounds.map((round) => (
                    <RoundRow key={round.id} round={round} nowMs={nowMs} />
                  ))}
                </ul>
              </section>
            ) : null}

            <section className={styles.section} aria-labelledby="demo-heading">
              <h2 className={styles.sectionHeading} id="demo-heading">
                Demo (fictional data)
              </h2>
              <p className={styles.sectionNote}>
                Fictional students, examiners and rooms for testing repairs. Real rounds are never
                touched.
              </p>
              {demoRounds.length > 0 ? (
                <ul className={styles.list}>
                  {demoRounds.map((round) => (
                    <RoundRow key={round.id} round={round} nowMs={nowMs} />
                  ))}
                </ul>
              ) : null}
              <div className={styles.demoFooter}>
                <DemoButton
                  label={demoRounds.length > 0 ? 'Start a fresh demo' : 'Try the demo'}
                  variant="secondary"
                  inlineStatus
                />
              </div>
            </section>
          </>
        )}
      </div>

      {rounds && rounds.length < 4 ? <BoardFloor /> : null}

      <CreateRoundDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={handleCreated}
      />
    </AppFrame>
  );
}
