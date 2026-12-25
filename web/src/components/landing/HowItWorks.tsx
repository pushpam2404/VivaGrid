import { Chip } from '@/components/ui';
import { VivaBlockFace } from '@/components/ui/VivaBlock';
import styles from './howItWorks.module.css';
import shared from './sections.module.css';

const FILES = [
  { name: 'students.csv', rows: '40 students' },
  { name: 'examiners.csv', rows: '12 examiners' },
  { name: 'rooms.csv', rows: '4 rooms' },
];

const FREE_TIMES = ['01110', '11010', '11011', '00111'];
const TIMES = ['10:00', '10:30', '11:00', '11:30'];
const DAYS = ['M', 'T', 'W', 'T', 'F'];

export function HowItWorks() {
  return (
    <section className={shared.section}>
      <header className={shared.head}>
        <h2>From a class list to a published week</h2>
        <p>What a coordinator does for one round of vivas, start to finish.</p>
      </header>
      <ol className={styles.steps}>
        <li className={styles.step}>
          <h3>Add the people and rooms</h3>
          <p>
            Import CSV files or type them in. Students have a subject and a guide. Examiners have
            subjects and a daily limit.
          </p>
          <div className={styles.scene} aria-hidden="true">
            <ul className={styles.files}>
              {FILES.map((file) => (
                <li key={file.name}>
                  <b>{file.name}</b>
                  <span>{file.rows}</span>
                </li>
              ))}
            </ul>
          </div>
        </li>
        <li className={styles.step}>
          <h3>Everyone marks when they’re free</h3>
          <p>
            Students and examiners each get a private link. There’s no account to make and no
            password to forget.
          </p>
          <div className={styles.scene} aria-hidden="true">
            <div className={styles.free}>
              <span />
              {DAYS.map((day, i) => (
                <b key={i}>{day}</b>
              ))}
              {FREE_TIMES.flatMap((row, r) => [
                <span key={TIMES[r]}>{TIMES[r]}</span>,
                ...Array.from(row, (cell, c) => (
                  <i key={`${r}-${c}`} data-free={cell === '1' ? '' : undefined} />
                )),
              ])}
            </div>
          </div>
        </li>
        <li className={styles.step}>
          <h3>Make it, check it, publish it</h3>
          <p>
            You see the whole week as a draft first. Nobody hears about it until you publish.
          </p>
          <div className={styles.scene} aria-hidden="true">
            <div className={styles.day}>
              <p>
                Tue 29 Dec <Chip tone="published">Published</Chip>
              </p>
              <VivaBlockFace name="Ishita Banerjee" detail="10:00, R01, Chatterjee, Siddiqui" />
              <VivaBlockFace name="Rohan Kulkarni" detail="10:30, R01, Siddiqui, Subramanian" />
              <VivaBlockFace name="Ritu Das" detail="11:00, R02, Deshmukh, Menon" />
            </div>
          </div>
        </li>
      </ol>
    </section>
  );
}
