import { GatheringBoard } from './GatheringBoard';
import styles from './landing.module.css';

const TIMINGS = [
  { students: 30, seconds: 0.9, placed: 28, result: 'Proven best' },
  { students: 60, seconds: 10.2, placed: 60, result: 'Best found in time' },
  { students: 100, seconds: 10.8, placed: 100, result: 'Best found in time' },
  { students: 150, seconds: 11.7, placed: 150, result: 'Best found in time' },
];
const LONGEST = 12;

const GOALS = [
  { name: 'Fairest', detail: 'No examiner ends up with most of the vivas.' },
  { name: 'Fewest days in', detail: 'Examiners come in on as few days as possible.' },
  { name: 'Finish earliest', detail: 'Vivas go as early in the round as they can.' },
];

export function FirstTimetableSection() {
  return (
    <section className={styles.first}>
      <div className={styles.firstCopy}>
        <h2 className={styles.title}>The first timetable takes about 10 seconds.</h2>
        <p className={styles.lead}>
          VivaGrid books as many students as it can. Then it uses the time left on the one goal you
          pick.
        </p>
        <dl className={styles.goals}>
          {GOALS.map((goal) => (
            <div key={goal.name}>
              <dt>{goal.name}</dt>
              <dd>{goal.detail}</dd>
            </div>
          ))}
        </dl>
      </div>

      <table className={styles.timings}>
        <caption>Time to make a timetable, by round size. The limit is 150 students.</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Students</th>
            <th scope="col">Seconds</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          {TIMINGS.map(({ students, seconds, placed, result }) => (
            <tr key={students}>
              <th scope="row">{students} students</th>
              <td className={styles.timingBar}>
                <span style={{ width: `${(seconds / LONGEST) * 100}%` }}>{seconds} s</span>
              </td>
              <td className={styles.timingResult}>
                {placed} booked. {result}.
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <GatheringBoard />
    </section>
  );
}
