'use client';

import Link from 'next/link';
import { PageTitle } from '@/components/app/PageTitle';
import { StatusBand } from '@/components/app/StatusBand';
import { blockRows } from '@/components/board/blockRows';
import { Button, ButtonLink, ErrorNote, Waiting } from '@/components/ui';
import { toError } from '@/features/history/shared';
import { useEmails, useMe, useMessages, useRequests, useRound } from '@/lib/api/hooks';
import type { EmailStatus } from '@/lib/api/types';
import { Letter } from './Letter';
import { MessagePreview } from './MessagePreview';
import { Requests } from './Requests';
import { useSendEmails } from './useSendEmails';
import styles from './notices.module.css';

const plural = (count: number) => `${count} email${count === 1 ? '' : 's'}`;
const tell = (count: number) => `Tell ${count === 1 ? 'one person' : `${count} people`}.`;

function previewWords({ waiting, sent, failed }: EmailStatus, blocked: boolean) {
  if (sent === 0 && failed.length === 0 && waiting > 0) {
    return {
      heading: 'Who hasn’t been emailed, and what they’ll read',
      note: blocked
        ? 'These are the messages from the latest publish. None has been emailed.'
        : 'These are the messages from the latest publish. None has been sent yet. Unsent invitations go out with them, and so does earlier news that someone missed.',
    };
  }
  if (waiting === 0) {
    const note = failed.length === 0 ? 'Nothing is left to send.' : 'The ones that failed are listed above.';
    return { heading: 'What the latest publish wrote', note };
  }
  return {
    heading: 'What the latest publish wrote',
    note: `${plural(sent)} sent so far. The app counts them but doesn’t show which of these are still waiting.`,
  };
}

export function NoticesPage({ roundId }: { roundId: string }) {
  const roundQuery = useRound(roundId);
  const emailsQuery = useEmails(roundId);
  const messagesQuery = useMessages(roundId);
  const requestsQuery = useRequests(roundId);
  const me = useMe();
  const mail = useSendEmails(roundId, emailsQuery.data, () => Promise.all([emailsQuery.mutate(), messagesQuery.mutate()]));

  const round = roundQuery.data;
  const emails = emailsQuery.data;
  const messages = messagesQuery.data;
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
  const shareLinks = <ButtonLink href={`/rounds/${roundId}/people?links=1`}>Share private links</ButtonLink>;

  if (mail.sending && progress) {
    title = `Sending. ${progress.sent} sent, ${progress.left} to go.`;
    detail = 'Keep this page open until it finishes.';
    action = <Button variant="primary" busy>Sending</Button>;
  } else if (blocked && waiting + failed > 0) {
    title = tell(messages?.published.length || waiting + failed);
    detail = demo
      ? 'A demo can’t send email. This is what each of them would read.'
      : 'Email isn’t set up on this server, so share their private links.';
    action = shareLinks;
  } else if (waiting > 0) {
    const latest = messages?.published.filter((message) => message.has_email).length ?? waiting;
    title = tell(waiting);
    detail = failed > 0 ? `${plural(failed)} failed to send.` : waiting > latest
        ? `${waiting - latest} of these are from before the latest publish.`
        : sent > 0
          ? `${plural(sent)} already sent.`
          : 'Nobody has been emailed yet.';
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
  } else if (notSetUp) {
    title = 'Email isn’t set up on this server.';
    detail = 'People can still use their private pages.';
    action = shareLinks;
  } else if (sent === 0 && round.live_timetable_id !== null && emails.no_email.length > 0) {
    title = 'There is no email to send.';
    detail = `${emails.no_email.length} ${emails.no_email.length === 1 ? 'person has' : 'people have'} no email address.`;
    action = shareLinks;
  } else if (sent > 0) {
    title = 'Every written email has been sent.';
    detail = `${plural(sent)} in all.`;
    action = null;
  }

  const total = waiting + sent + failed;
  const picture = total === 0 ? undefined : {
    rows: blockRows([
      ...Array<string>(sent).fill('#'),
      ...Array<string>(waiting).fill('.'),
      ...Array<string>(failed).fill('*'),
    ]),
    caption: `One place per email. ${sent} of ${total} sent${failed > 0 ? `, ${failed} failed` : ''}`,
  };

  return (
    <>
      <StatusBand
        picture={picture}
        tone={failed > 0 && !blocked && !mail.sending ? 'broken' : 'calm'}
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
            <h2 id="failed-heading">{plural(failed)} didn’t go</h2>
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

        {messages ? null : messagesQuery.error ? (
          <ErrorNote error={toError(messagesQuery.error)} />
        ) : (
          <Waiting label="Loading what the emails say." />
        )}
        {round.live_timetable_id === null || !messages ? null : (
          <MessagePreview messages={messages.published} {...previewWords(emails, blocked)} />
        )}

        <div className={styles.columns}>
          <Requests roundId={roundId} requests={requests} refresh={() => requestsQuery.mutate()} />

          {emails.no_email.length > 0 ? (
            <section className={styles.section} aria-labelledby="no-email-heading">
              <h2 id="no-email-heading">
                {emails.no_email.length} {emails.no_email.length === 1 ? 'person has' : 'people have'} no email address
              </h2>
              <p className={styles.soft}>
                They won’t be emailed. <Link href={`/rounds/${roundId}/people?links=1`}>Send them their private link.</Link>
              </p>
              <p className={styles.names}>{emails.no_email.join(', ')}</p>
            </section>
          ) : null}

          <section className={styles.section} aria-labelledby="invite-heading">
            <h2 id="invite-heading">Invitations</h2>
            <p className={styles.soft}>
              An invitation asks someone to mark when they’re free.
              {blocked
                ? ''
                : ' Write one for everyone with an email address who hasn’t had one. Nothing is sent until you press Send.'}
            </p>
            {messages ? (
              <details className={styles.answered}>
                <summary>Read the invitation</summary>
                <Letter subject={messages.invitation.subject} text={messages.invitation.text} />
              </details>
            ) : null}
            {blocked ? null : (
              <div>
                <Button busy={mail.inviting} disabled={mail.inviting || mail.sending} onClick={() => void mail.invite()}>
                  Write invitations
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
