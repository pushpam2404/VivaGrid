import { Check } from 'lucide-react';
import styles from './rules.module.css';
import shared from './sections.module.css';

const RULES = [
  'A student is free then, and has one viva at a time.',
  'The room is open, and holds one viva at a time.',
  'Both examiners are free, and in one room at a time.',
  'Every viva has two different examiners.',
  'A guide never examines their own student.',
  'At least one examiner knows the subject.',
  'Nobody goes over their daily limit.',
  'Vivas about to happen stay where they are.',
];

export function Rules() {
  return (
    <section className={`${shared.section} ${shared.night}`}>
      <header className={shared.head}>
        <h2>Eight rules, checked on every viva</h2>
        <p>
          A timetable that breaks one can’t be published. Double bookings are also blocked by the
          database itself, in case my code ever gets it wrong.
        </p>
      </header>
      <ul className={styles.rules}>
        {RULES.map((rule) => (
          <li key={rule}>
            <Check size={18} strokeWidth={2} aria-hidden="true" />
            {rule}
          </li>
        ))}
      </ul>
    </section>
  );
}
