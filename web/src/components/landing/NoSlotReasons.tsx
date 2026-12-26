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
      <h2 className={styles.heading}>If a student has no slot, it tells you why</h2>
      <div className={styles.card}>
        <ol className={styles.list}>
          {REASONS.map((item, i) => (
            <li key={item.name}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)}>
                {item.name}
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.detail} aria-live="polite">
          <p className={styles.message}>{reason.message}</p>
          <p className={styles.next}>{reason.next}</p>
        </div>
      </div>
    </section>
  );
}
