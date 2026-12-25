'use client';

import Link from 'next/link';
import { PageTitle } from '@/components/app/PageTitle';
import { StatusBand } from '@/components/app/StatusBand';
import { Button, ButtonLink, ErrorNote, Waiting } from '@/components/ui';
import { toError } from '@/features/history/shared';
import { useEmails, useMe, useRequests, useRound } from '@/lib/api/hooks';
import type { EmailStatus } from '@/lib/api/types';
import { MessagePreview } from './MessagePreview';
import { Requests } from './Requests';
import { useSendEmails } from './useSendEmails';
import styles from './notices.module.css';

const plural = (count: number) => `${count} email${count === 1 ? '' : 's'}`;

function previewWords({ waiting, sent, failed }: EmailStatus, blocked: boolean) {
  if (sent === 0 && failed.length === 0 && waiting > 0) {
    return {
      heading: 'Who hasn’t been emailed, and what they’ll read',
      note: blocked
        ? 'These are the messages from the latest publish. None has been emailed.'
        : 'These are the messages from the latest publish. None has been sent yet. Unsent invitations and older messages go out with them.',
    };
  }
  if (waiting === 0 && failed.length === 0) {
    return { heading: 'What the latest publish wrote', note: 'Nothing is left to send.' };
  }
  return {
    heading: 'What the latest publish wrote',
    note: `${plural(sent)} sent so far. The app counts them but doesn’t record which of these are still waiting.`,
  };
}

export function NoticesPage({ roundId }: { roundId: string }) {
  const roundQuery = useRound(roundId);
  const emailsQuery = useEmails(roundId);
  const requestsQuery = useRequests(roundId);
  const me = useMe();
  const mail = useSendEmails(roundId, emailsQuery.data, () => emailsQuery.mutate());

  const round = roundQuery.data;
  const emails = emailsQuery.data;
  const requests = requestsQuery.data;
  const loadError: unknown = roundQuery.error ?? emailsQuery.error ?? requestsQuery.error;

  if (!round || !emails || !requests) {
    return (
      <>
        <PageTitle title="Messages" />
        <div className={styles.content}>
          {loadError ? <ErrorNote error={toError(loadError)} /> : <Waiting label="Loading messages." />}
        </div>
      </>
    );
  }

  const demo = round.is_demo;
  const notSetUp = !demo && (mail.notSetUp || me.data?.email_ready === false);
  const blocked = demo || notSetUp;
  const { waiting, sent } = emails;
  const failed = emails.failed.length;
  const open = requests.filter((request) => request.status === 'open').length;
  const { progress } = mail;
  const asked = open > 0 ? `${open} ${open === 1 ? 'person has' : 'people have'} asked to move.` : '';
  const askedLink = open > 0 ? <a href="#requests" className={styles.askedLink}>{asked} See {open === 1 ? 'the request' : 'the requests'}.</a> : null;

  let title = 'No messages yet.';
  let detail = 'Publishing a timetable writes one for each person.';
  let action = round.live_timetable_id === null ? <ButtonLink href={`/rounds/${roundId}`}>Go to the timetable</ButtonLink> : null;
  const shareLinks = <ButtonLink href={`/rounds/${roundId}/people`}>Share private links</ButtonLink>;

  if (mail.sending && progress) {
    title = `Sending. ${progress.sent} sent, ${progress.left} to go.`;
    detail = 'Keep this page open until it finishes.';
    action = <Button variant="primary" busy>Sending</Button>;
  } else if (blocked && waiting + failed > 0) {
    title = `${plural(waiting + failed)} written, not sent.`;
    detail = demo ? 'Demo rounds can’t send email.' : 'Email isn’t set up on this server.';
    action = shareLinks;
  } else if (waiting > 0) {
    title = `${plural(waiting)} waiting to be sent.`;
    detail = failed > 0 ? `${plural(failed)} failed to send.` : sent > 0 ? `${plural(sent)} already sent.` : 'Nobody has been emailed yet.';
    action = (
      <Button variant="primary" onClick={() => void mail.send(false)}>
        Send {plural(waiting)}
      </Button>
    );
  } else if (failed > 0) {
    title = `${plural(failed)} failed to send.`;
    detail = 'The reasons are below.';
    action = (
      <Button variant="primary" onClick={() => void mail.send(true)}>
        Retry {plural(failed)}
      </Button>
    );
  } else if (sent > 0) {
    title = 'Every written email has been sent.';
    detail = `${plural(sent)} in all.`;
    action = null;
  }

  const preview = round.live_timetable_id === null ? { heading: '', note: '' } : previewWords(emails, blocked);

  return (
    <>
      <StatusBand
        tone={notSetUp || (failed > 0 && !blocked && !mail.sending) ? 'broken' : 'calm'}
        title={title}
        detail={detail}
        actions={action}
      >
        {askedLink}
      </StatusBand>

      <div className={styles.content}>
        <ErrorNote error={mail.error} />

        {progress ? (
          <div className={styles.progress} role="status" aria-live="polite">
            <p>
              {progress.active ? `Sending batch ${progress.batches + 1}` : `Finished ${progress.batches} batch${progress.batches === 1 ? '' : 'es'}`}
              : {progress.sent} sent, {progress.failed} failed, {progress.left} left.
            </p>
            <div className={styles.track} aria-hidden="true">
              <div style={{ transform: `scaleX(${(progress.sent + progress.failed) / progress.total})` }} />
            </div>
            {progress.stopped ? <p className={styles.problem}>{progress.stopped}</p> : null}
          </div>
        ) : null}

        {failed > 0 ? (
          <section className={styles.section} aria-labelledby="failed-heading">
            <h2 id="failed-heading">{plural(failed)} didn&apos;t go</h2>
            <ul className={styles.rows}>
              {emails.failed.map((item, index) => (
                <li key={`${item.name}-${index}`} className={styles.failed}>
                  <span className={styles.who}>{item.name}</span>
                  <span className={styles.problem}>{item.error}</span>
                </li>
              ))}
            </ul>
            {waiting > 0 && !blocked ? (
              <div>
                <Button disabled={mail.sending} onClick={() => void mail.send(true)}>
                  Retry {failed} failed
                </Button>
              </div>
            ) : null}
          </section>
        ) : null}

        <MessagePreview round={round} heading={preview.heading} note={preview.note} />

        <Requests roundId={roundId} requests={requests} refresh={() => requestsQuery.mutate()} />

        {emails.no_email.length > 0 ? (
          <section className={styles.section} aria-labelledby="no-email-heading">
            <h2 id="no-email-heading">
              {emails.no_email.length} {emails.no_email.length === 1 ? 'person has' : 'people have'} no email address
            </h2>
            <p className={styles.soft}>
              They won&apos;t be emailed. <Link href={`/rounds/${roundId}/people`}>Send them their private link from People.</Link>
            </p>
            <p className={styles.names}>{emails.no_email.join(', ')}</p>
          </section>
        ) : null}

        {!blocked ? (
          <section className={styles.section} aria-labelledby="invite-heading">
            <h2 id="invite-heading">Invitations</h2>
            <p className={styles.soft}>
              Write one for everyone who has an email address and hasn&apos;t had one. It asks them to mark when they&apos;re free. Nothing is sent until you press Send.
            </p>
            <div>
              <Button busy={mail.inviting} disabled={mail.inviting || mail.sending} onClick={() => void mail.invite()}>
                Write invitations
              </Button>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
