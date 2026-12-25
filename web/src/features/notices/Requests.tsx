'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, ErrorNote, useToast } from '@/components/ui';
import { toError } from '@/features/history/shared';
import { api } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import type { RoundRequest } from '@/lib/api/types';
import { formatIstDateTime } from '@/lib/time';
import styles from './notices.module.css';

function sentence(request: RoundRequest): string {
  const whose = request.kind === 'student' ? 'their viva' : `${request.student_name}'s viva`;
  return `${request.person_name} can't make ${whose} on ${formatIstDateTime(request.start_at)}.`;
}

const ANSWERS: Record<string, string> = { declined: 'Declined', closed: 'Resolved' };

export function Requests({
  roundId,
  requests,
  refresh,
}: {
  roundId: string;
  requests: ReadonlyArray<RoundRequest>;
  refresh: () => Promise<object | undefined>;
}) {
  const { push } = useToast();
  const [decliningId, setDecliningId] = useState<number | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const open = requests.filter((request) => request.status === 'open');
  const answered = requests.filter((request) => request.status !== 'open');

  async function decline(request: RoundRequest) {
    setError(null);
    setDecliningId(request.id);
    try {
      await api<RoundRequest>(`/rounds/${roundId}/requests/${request.id}/decline`, { method: 'POST' });
      await refresh();
      push({ message: `Declined ${request.person_name}'s request. The booking stays.` });
    } catch (error_) {
      setError(toError(error_));
    } finally {
      setDecliningId(null);
    }
  }

  if (requests.length === 0) {
    return (
      <section id="requests" className={styles.section}>
        <h2>Nobody has asked to move</h2>
        <p className={styles.soft}>
          When a student or examiner says they can&apos;t make a viva, it shows up here.
        </p>
      </section>
    );
  }

  return (
    <section id="requests" className={styles.section} aria-labelledby="requests-heading">
      <h2 id="requests-heading">
        {open.length === 0
          ? 'No request is waiting for you'
          : `${open.length} ${open.length === 1 ? 'request needs' : 'requests need'} an answer`}
      </h2>
      <ErrorNote error={error} />
      <ul className={styles.rows}>
        {open.map((request) => (
          <li key={request.id} className={styles.request}>
            <p className={styles.who}>{sentence(request)}</p>
            <p className={styles.reason}>&ldquo;{request.reason}&rdquo;</p>
            <div className={styles.requestActions}>
              <Link href={`/rounds/${roundId}`}>Fix it on the timetable</Link>
              <Button
                size="compact"
                busy={decliningId === request.id}
                disabled={decliningId !== null}
                onClick={() => {
                  void decline(request);
                }}
              >
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {answered.length > 0 ? (
        <details className={styles.answered}>
          <summary>Answered requests ({answered.length})</summary>
          <ul className={styles.rows}>
            {answered.map((request) => (
              <li key={request.id} className={styles.request}>
                <p>
                  {ANSWERS[request.status] ?? request.status}: {sentence(request)}
                </p>
                <p className={styles.reason}>
                  &ldquo;{request.reason}&rdquo; Asked {formatIstDateTime(request.created_at)}.
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
