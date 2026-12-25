import styles from './landing.module.css';

const RULES = [
  'One viva per student',
  'Two different examiners per viva',
  'Nobody, and no room, in two places at once',
  'The guide never examines their own student',
  'Everyone and the room is free at that time',
  'No examiner goes over their daily limit',
  "At least one examiner covers the student's subject, unless you switch this off",
  'Only active people and rooms are used',
];

const REASONS = [
  { title: 'No availability', detail: "The student hasn't said when they're free." },
  {
    title: 'No suitable examiner',
    detail: "Only the student's own guide covers the subject, or nobody does.",
  },
  {
    title: 'No shared free time',
    detail: 'No time works for the student and two suitable examiners.',
  },
  { title: 'No room', detail: 'Everyone is free at the same time, but no room is open then.' },
  {
    title: 'Daily limits reached',
    detail: 'The examiners who could take it are full on those days.',
  },
];

export function RulesSection() {
  return (
    <section className={styles.rules}>
      <div>
        <h2 className={styles.title}>Eight rules, checked every time.</h2>
        <p className={styles.lead}>
          The example at the top only checks for double booking. A real round checks all of these,
          also when you place someone by hand.
        </p>
        <ul className={styles.ruleList}>
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className={styles.title}>No slot? It says why.</h2>
        <p className={styles.lead}>
          If a student can&apos;t be booked without breaking a rule, you see which of these it is.
        </p>
        <dl className={styles.reasonList}>
          {REASONS.map((reason) => (
            <div key={reason.title}>
              <dt>{reason.title}</dt>
              <dd>{reason.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
