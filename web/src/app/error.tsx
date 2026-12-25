'use client';

import Link from 'next/link';
import { StatusBand } from '@/components/app/StatusBand';
import { Button, ErrorNote } from '@/components/ui';
import { AppFrame } from '@/features/auth/AppFrame';
import { BesideBoard } from '@/components/board/BesideBoard';
import { EXAMPLE_DAY } from '@/components/board/blockRows';
import styles from '@/features/auth/signIn.module.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppFrame
      headerAction={
        <Link href="/" className={styles.headerLink}>
          Home
        </Link>
      }
    >
      <StatusBand
        tone="broken"
        title="Something stopped this page."
        detail="Your saved timetables weren’t changed."
        actions={
          <>
            <Button variant="primary" onClick={reset}>
              Try again
            </Button>
            <Link href="/" className={styles.bandLink}>
              Go home
            </Link>
          </>
        }
      />

      <BesideBoard rows={EXAMPLE_DAY} bleed>
        <div className={styles.statusBody}>
          <ErrorNote
            error={{
              message: error.message || 'An unexpected error stopped this page from loading.',
              requestId: error.digest ?? null,
            }}
          />
          <p className={styles.note}>
            If this keeps happening, go back to{' '}
            <Link href="/rounds" className={styles.inlineLink}>
              your rounds
            </Link>{' '}
            and open it again.
          </p>
        </div>
      </BesideBoard>
    </AppFrame>
  );
}
