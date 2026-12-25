import { Chip } from '@/components/ui';
import type { MyNotice, MyRequest } from '@/lib/api/types';
import { formatIstDateTime } from '@/lib/time';
import { parseNoticeBody } from './parseNotices';
import styles from './private.module.css';

function requestStatusLabel(status: string): string {
  if (status === 'open') {
    return 'Waiting for coordinator';
  }
  if (status === 'declined') {
    return 'Declined';
  }
  if (status === 'resolved') {
    return 'Resolved';
  }
  return status;
}

export interface PrivateMessagesProps {
  notices: Array<MyNotice>;
  requests: Array<MyRequest>;
  slotLabelById: Map<number, string>;
}

export function PrivateMessages({
  notices,
  requests,
  slotLabelById,
}: PrivateMessagesProps) {
  return (
    <>
      {notices.length > 0 ? (
        <section className={styles.section} aria-labelledby="messages-heading">
          <h2 className={styles.sectionTitle} id="messages-heading">
            Messages
          </h2>
          <ul className={styles.messageList}>
            {notices.map((notice) => {
              const unread = notice.read_at === null;
              const lines = parseNoticeBody(notice.body);

              return (
                <li
                  key={notice.id}
                  className={[
                    styles.messageRow,
                    unread ? styles.messageRowUnread : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className={styles.messageHead}>
                    <span className={styles.messageTag}>
                      {unread ? 'New message' : 'Message'}
                    </span>
                    <span>{formatIstDateTime(notice.created_at)}</span>
                  </div>

                  <div className={styles.parsedLines}>
                    {lines.map((line, index) => {
                      if (line.type === 'changed') {
                        return (
                          <div key={index} className={styles.parsedLines}>
                            {line.subject ? (
                              <span className={styles.parsedSubject}>{line.subject}</span>
                            ) : null}
                            <div className={styles.diffGrid}>
                              <span className={styles.diffLabel}>Before</span>
                              <span className={styles.diffOld}>{line.was.raw}</span>
                              <span className={styles.diffLabel}>Now</span>
                              <span className={styles.diffNew}>{line.now.raw}</span>
                            </div>
                          </div>
                        );
                      }

                      if (line.type === 'added') {
                        return (
                          <p key={index} className={styles.messageBody}>
                            {line.subject
                              ? `Added: examining ${line.subject} on ${line.now.raw}.`
                              : `Booked for ${line.now.raw}.`}
                          </p>
                        );
                      }

                      if (line.type === 'removed') {
                        return (
                          <p key={index} className={styles.messageBody}>
                            {line.subject ? (
                              <>
                                {`Removed: ${line.subject} on `}
                                <span className={styles.diffOld}>{line.was}</span>
                                .
                              </>
                            ) : (
                              <>
                                {'Off the timetable: '}
                                <span className={styles.diffOld}>{line.was}</span>
                                .
                              </>
                            )}
                          </p>
                        );
                      }

                      return (
                        <p key={index} className={styles.messageBody}>
                          {line.text}
                        </p>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {requests.length > 0 ? (
        <section className={styles.section} aria-labelledby="requests-heading">
          <h2 className={styles.sectionTitle} id="requests-heading">
            Your requests
          </h2>
          <ul className={styles.requestList}>
            {requests.map((request) => (
              <li
                key={`${request.slot_id}-${request.created_at}`}
                className={styles.requestRow}
              >
                <div className={styles.requestTop}>
                  <span className={styles.requestSlot}>
                    {slotLabelById.get(request.slot_id) ?? 'Requested slot'}
                  </span>
                  <Chip tone={request.status === 'open' ? 'marked' : 'neutral'}>
                    {requestStatusLabel(request.status)}
                  </Chip>
                </div>
                <span className={styles.requestReason}>{request.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
