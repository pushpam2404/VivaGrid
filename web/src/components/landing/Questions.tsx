import { Plus } from 'lucide-react';
import styles from './questions.module.css';
import shared from './sections.module.css';

const QUESTIONS = [
  {
    ask: 'Do students and examiners need an account?',
    answer:
      'No. Each person gets a private link that opens their own page. Only the coordinator signs in.',
  },
  {
    ask: 'What if a student can’t make their time?',
    answer:
      'They say so on their private page, and it shows up as a request in Messages. You see what would move before you decide.',
  },
  {
    ask: 'Can I place someone by hand?',
    answer:
      'Yes, in a draft. It shows which times and rooms work for that student. A viva you place yourself is pinned, so later runs leave it alone.',
  },
  {
    ask: 'Can I go back to an earlier timetable?',
    answer: 'Yes. Every published timetable is kept, and you can return to one from the history.',
  },
  {
    ask: 'How big can a round be?',
    answer: 'Up to 150 students. My 150-student test round took 11.7 seconds and everyone got a slot.',
  },
  {
    ask: 'Does the demo email anyone?',
    answer:
      'No. Sending is off in the demo, and the people in it are made up. You can still read every message it would have sent.',
  },
];

export function Questions() {
  return (
    <section className={`${shared.section} ${styles.split}`}>
      <h2>Questions you might have</h2>
      <div className={styles.list}>
        {QUESTIONS.map(({ ask, answer }) => (
          <details key={ask} name="question">
            <summary>
              {ask}
              <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
