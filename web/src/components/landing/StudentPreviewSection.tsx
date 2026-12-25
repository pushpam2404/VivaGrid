import { changedBetween, repair, ROOMS, START, TIMES } from './exampleBoard';
import type { ExampleBooking } from './exampleBoard';
import styles from './landing.module.css';

const changes = changedBetween(START, repair(START, 'Nair') ?? START);
const { was, now } = changes[0];
const firstName = now.student.split(' ')[0];

function describe({ time, room, examiners }: ExampleBooking) {
  return `${TIMES[time]}, ${ROOMS[room]}, ${examiners.join(' and ')}`;
}

export function StudentPreviewSection() {
  return (
    <section className={styles.student}>
      <div className={styles.studentCopy}>
        <h2 className={styles.title}>
          If Nair can&apos;t make it, {firstName} gets a message. People who stay put don&apos;t.
        </h2>
        <p className={styles.lead}>
          The message links to a private page like this one. There&apos;s no account or password. A
          student can add the viva to their calendar there, or say they can&apos;t make it.
        </p>
      </div>

      <div className={styles.page} role="group" aria-label="Example of a student's private page">
        <p className={styles.pagePerson}>
          {now.student} <span>{now.id}</span>
        </p>
        <p className={styles.pageTime}>{TIMES[now.time]}</p>
        <p className={styles.pagePlace}>
          {ROOMS[now.room]}, with {now.examiners.join(' and ')}
        </p>
        <dl className={styles.pageChange}>
          <div>
            <dt>Before</dt>
            <dd>
              <s>{describe(was)}</s>
            </dd>
          </div>
          <div className={styles.pageNow}>
            <dt>Now</dt>
            <dd>{describe(now)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
