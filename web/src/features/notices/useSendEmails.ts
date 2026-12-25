import { useState } from 'react';
import { useToast } from '@/components/ui';
import { toError } from '@/features/history/shared';
import { api } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import type { EmailStatus, InvitationsResult, SendResult } from '@/lib/api/types';

export interface SendProgress {
  active: boolean;
  sent: number;
  failed: number;
  left: number;
  total: number;
  batches: number;
  stopped: string | null;
}

export function useSendEmails(
  roundId: string,
  emails: EmailStatus | undefined,
  refresh: () => Promise<object | undefined>,
) {
  const { push } = useToast();
  const [inviting, setInviting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [notSetUp, setNotSetUp] = useState(false);
  const [progress, setProgress] = useState<SendProgress | null>(null);

  function fail(error_: unknown) {
    const apiError = toError(error_);
    if (apiError.code === 'EMAIL_NOT_SET_UP') {
      setNotSetUp(true);
    } else {
      setError(apiError);
    }
  }

  async function invite() {
    setError(null);
    setNotSetUp(false);
    setInviting(true);
    try {
      const result = await api<InvitationsResult>(`/rounds/${roundId}/invitations`, {
        method: 'POST',
      });
      await refresh();
      push({
        message:
          result.created === 0
            ? 'Everyone with an email already has an invitation.'
            : `Wrote ${result.created} invitation${result.created === 1 ? '' : 's'}. Send them when you’re ready.`,
      });
    } catch (error_) {
      fail(error_);
    } finally {
      setInviting(false);
    }
  }

  async function send(retryFailed: boolean) {
    if (!emails) {
      return;
    }
    setError(null);
    setNotSetUp(false);
    setSending(true);

    let left = retryFailed ? emails.waiting + emails.failed.length : emails.waiting;
    const startingTotal = Math.max(left, 1);
    let sent = 0;
    let failed = 0;
    let batches = 0;
    let retryNext = retryFailed;

    setProgress({ active: true, sent, failed, left, total: startingTotal, batches, stopped: null });

    try {
      while (true) {
        const result = await api<SendResult>(`/rounds/${roundId}/emails/send`, {
          method: 'POST',
          body: { retry_failed: retryNext },
        });
        retryNext = false;
        sent += result.sent;
        failed += result.failed;
        left = result.left;
        batches += 1;
        const { stopped } = result;
        const done = Boolean(stopped) || left === 0 || (result.sent === 0 && result.failed === 0);

        setProgress({
          active: !done,
          sent,
          failed,
          left,
          total: Math.max(startingTotal, sent + failed + left),
          batches,
          stopped,
        });
        await refresh();

        if (done) {
          if (!stopped) {
            push({
              message:
                sent === 0 && failed === 0
                  ? 'No emails were waiting to be sent.'
                  : `Finished sending: ${sent} sent${failed > 0 ? `, ${failed} failed` : ''}.`,
            });
          }
          break;
        }
      }
    } catch (error_) {
      fail(error_);
      setProgress((current) => (current ? { ...current, active: false } : null));
    } finally {
      setSending(false);
    }
  }

  return { inviting, sending, error, notSetUp, progress, invite, send };
}
