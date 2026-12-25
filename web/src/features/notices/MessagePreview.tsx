'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import type { Messages } from '@/lib/api/types';
import { Letter } from './Letter';
import styles from './notices.module.css';

const FIRST_SHOWN = 8;

/** The messages the latest publish wrote, as the emails will read. */
export function MessagePreview({ messages, heading, note }: { messages: Messages['published']; heading: string; note: string }) {
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const shown = showAll ? messages : messages.slice(0, FIRST_SHOWN);
  const open = messages.find((message) => message.notice_id === openId) ?? messages[0];
  const letter = open ? <Letter subject={open.subject} text={open.text} /> : null;

  return (
    <section className={styles.section} aria-labelledby="messages-heading">
      <h2 id="messages-heading">{heading}</h2>
      <p className={styles.soft}>{note}</p>
      {messages.length === 0 ? <p>The latest publish changed nobody’s viva, so it wrote no messages.</p> : null}
      <div className={styles.desk}>
        <ul className={styles.list}>
          {shown.map((message) => (
            <li key={message.notice_id} className={styles.message}>
              <button
                type="button"
                aria-pressed={message === open}
                onClick={() => setOpenId(message.notice_id)}
              >
                <span className={styles.who}>{message.name}</span>
                <span className={styles.soft}>
                  {message.kind === 'student' ? 'Student' : 'Examiner'}
                  {message.has_email ? '' : ', no email address'}
                </span>
                <span className={styles.gist}>{message.body}</span>
              </button>
              {message === open ? <div className={styles.letterBelow}>{letter}</div> : null}
            </li>
          ))}
        </ul>
        <div key={open?.notice_id} className={styles.letterBeside} aria-live="polite">
          {letter}
        </div>
      </div>
      {messages.length > shown.length ? (
        <div>
          <Button variant="secondary" onClick={() => setShowAll(true)}>
            Show all {messages.length}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
