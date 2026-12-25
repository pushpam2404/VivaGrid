'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StatusBand } from '@/components/app/StatusBand';
import { BesideBoard } from '@/components/board/BesideBoard';
import { EXAMPLE_DAY } from '@/components/board/blockRows';
import { DemoButton } from '@/components/site/DemoButton';
import { Button, ButtonLink, ErrorNote, Field } from '@/components/ui';
import { ApiError, api } from '@/lib/api/client';
import { useMe } from '@/lib/api/hooks';
import { AppFrame } from './AppFrame';
import styles from './signIn.module.css';

export function SignInForm() {
  const router = useRouter();
  const { data: me } = useMe();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }
    if (!password) {
      setError(new ApiError(400, 'EMPTY_PASSWORD', 'Enter the coordinator password.'));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await api<void>('/login', {
        method: 'POST',
        body: { password },
      });
      router.push('/rounds');
      router.refresh();
    } catch (error_: unknown) {
      if (error_ instanceof ApiError) {
        setError(error_);
      } else {
        setError(new ApiError(0, 'LOGIN_FAILED', 'Could not sign in. Try again.'));
      }
      setBusy(false);
    }
  }

  const alreadySignedIn = me?.is_coordinator === true;

  return (
    <AppFrame
      headerAction={
        <Link href="/" className={styles.headerLink}>
          Home
        </Link>
      }
    >
      <StatusBand
        title={alreadySignedIn ? "You’re already signed in." : 'Coordinator sign in.'}
        detail={
          alreadySignedIn
            ? 'Open your rounds to keep working on a timetable.'
            : 'Enter the password to manage your rounds.'
        }
        actions={
          alreadySignedIn ? (
            <ButtonLink href="/rounds">Open rounds</ButtonLink>
          ) : undefined
        }
      />

      <BesideBoard rows={EXAMPLE_DAY} bleed>
        <div className={styles.body}>
          <div className={styles.formColumn}>
            {alreadySignedIn ? (
              <p className={styles.note}>
                You have coordinator access for this browser. Use the button above to open your
                rounds, or try a separate fictional demo round alongside it.
              </p>
            ) : (
              <form
                className={styles.form}
                onSubmit={(event) => {
                  void handleSubmit(event);
                }}
                noValidate
              >
                <Field
                  label="Coordinator password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) {
                      setError(null);
                    }
                  }}
                  error={error?.fields?.password ?? null}
                  required
                />

                {error ? <ErrorNote error={error} /> : null}

                <div className={styles.submitRow}>
                  <Button type="submit" variant="primary" size="large" busy={busy}>
                    {busy ? 'Signing in' : 'Sign in'}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <section className={styles.secondChoice} aria-labelledby="demo-choice-heading">
            <h2 className={styles.secondHeading} id="demo-choice-heading">
              Just looking around?
            </h2>
            <p className={styles.note}>
              Open a demo round with fictional students, examiners and rooms. It needs no
              password and deletes itself after 24 hours.
            </p>
            <DemoButton label="Try the demo" variant="secondary" inlineStatus />
          </section>
        </div>
      </BesideBoard>
    </AppFrame>
  );
}
