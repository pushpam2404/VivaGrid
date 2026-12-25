'use client';

import { useState } from 'react';
import { REASONS } from './exampleRound';
import styles from './reasons.module.css';
import shared from './sections.module.css';

export function NoSlotReasons() {
  const [open, setOpen] = useState(2);
  const reason = REASONS[open];

  return (
    <section className={`${shared.section} ${shared.raised}`}>
      <header className={shared.head}>
        <h2>When someone has no slot, it says why</h2>
        <p>Not just “unscheduled”. You get the reason, and it’s usually one thing you can fix.</p>
      </header>
      <div className={styles.card}>
        <ol className={styles.list}>
          {REASONS.map((item, i) => (
            <li key={item.name}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)}>
                <span>{i + 1}</span>
                {item.name}
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.detail} aria-live="polite">
          <p className={styles.label}>What it tells you</p>
          <p className={styles.message}>{reason.message}</p>
          <p className={styles.label}>What you can do</p>
          <p className={styles.next}>{reason.next}</p>
        </div>
      </div>
    </section>
  );
}
