import styles from './rules.module.css';
import shared from './sections.module.css';

const RULES = [
  'The student is free then, and has one viva at a time.',
  'The room is open, and holds one viva at a time.',
  'Both examiners are free, and in one room at a time.',
  'There are two different examiners.',
  'The student’s own guide isn’t one of them.',
  'At least one examiner knows the subject.',
  'Nobody goes over their daily limit.',
  'Vivas about to start don’t get moved.',
];

export function Rules() {
  return (
    <section className={`${shared.section} ${shared.night}`}>
      <div className={styles.split}>
        <div className={styles.words}>
          <h2>Rules every viva has to pass</h2>
          <p>
            You can’t publish a timetable that breaks one. The database also blocks double bookings,
            in case my code gets it wrong.
          </p>
        </div>
        <ul className={styles.rules}>
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
