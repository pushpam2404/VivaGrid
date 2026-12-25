import type { Ref } from 'react';
import styles from './studentPage.module.css';

/** The page a student gets after a change. It starts as the yellow report, and the cover opens. */
export function StudentPage({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={styles.page} role="group" aria-label="Example of a student’s private page">
      <p className={styles.person}>
        Rohan Joshi <span>23CS003</span>
      </p>
      <p className={styles.time}>09:30</p>
      <p className={styles.place}>Room 301, with Patel and Iyer</p>
      <dl className={styles.change}>
        <div>
          <dt>Before</dt>
          <dd>
            <s>09:00, Lab 5, Patel and Nair</s>
          </dd>
        </div>
        <div className={styles.now}>
          <dt>Now</dt>
          <dd>09:30, Room 301, Patel and Iyer</dd>
        </div>
      </dl>
      <div className={styles.cover} aria-hidden="true" />
    </div>
  );
}
