import { Plus } from 'lucide-react';
import styles from './questions.module.css';
import shared from './sections.module.css';

const QUESTIONS = [
  {
    ask: 'Do students and examiners need an account?',
    answer:
      'No, they get a private link to their own page. Only the coordinator signs in.',
  },
  {
    ask: 'What if a student can’t make their time?',
    answer:
      'They can say so on their private page, and you’ll get a request in Messages.',
  },
  {
    ask: 'Can I place someone by hand?',
    answer:
      'Yes, in a draft. It shows the times and rooms that work for that student. A viva you place yourself gets pinned, so it won’t be moved later.',
  },
  {
    ask: 'Can I go back to an earlier timetable?',
    answer: 'Yes. They’re saved under Earlier timetables, and you can bring one back as a draft.',
  },
  {
    ask: 'How big can a round be?',
    answer: 'Up to 150 students. I tested one that size and everyone got a slot.',
  },
  {
    ask: 'Does the demo email anyone?',
    answer:
      'No, but you can read the messages it would have sent.',
  },
];

export function Questions() {
  return (
    <section className={`${shared.section} ${styles.split}`}>
      <h2>Questions</h2>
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
