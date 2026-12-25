import { DemoButton } from '@/components/site/DemoButton';
import styles from './firstTimetable.module.css';
import { GatheringBoard } from './GatheringBoard';

export function FirstTimetableSection() {
  return (
    <section className={styles.first}>
      <h2>The first timetable takes about 10 seconds.</h2>
      <div className={styles.copy}>
        <p>
          In my test, 100 students took 10.8 seconds and all of them got a slot. You pick what
          matters most: a fair share for every examiner, fewer days in, or finishing early.
        </p>
        <p>
          Nobody is booked twice at once, a guide never examines their own student, and examiners
          stay within their daily limit. If a student can’t be placed, it says why.
        </p>
        <DemoButton size="large" inlineStatus />
      </div>
      <GatheringBoard />
    </section>
  );
}
