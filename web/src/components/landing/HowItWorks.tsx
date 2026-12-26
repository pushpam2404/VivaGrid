import { REPAIR_TIMES, ROHAN_IS_FREE, STUDENT_ROWS, TUESDAY, WEEK } from './exampleRound';
import styles from './howItWorks.module.css';
import shared from './sections.module.css';

const ROOMS = ['R01', 'R02', 'R03'];

export function HowItWorks() {
  return (
    <section className={shared.section}>
      <h2>How to make a timetable</h2>
      <ol className={styles.steps}>
        <li className={styles.add}>
          <h3>Add the people and rooms</h3>
          <p>Import CSV files, or type them in.</p>
          <pre className={styles.file} aria-hidden="true">
            {STUDENT_ROWS.join('\n')}
          </pre>
        </li>
        <li className={styles.ask}>
          <h3>Ask everyone when they’re free</h3>
          <p>
            Students and examiners each get a private link, so they don’t need an account. This is
            what Rohan Kulkarni filled in.
          </p>
          <div className={styles.free} aria-hidden="true">
            <span />
            {WEEK.map((day) => (
              <b key={day}>{day}</b>
            ))}
            {ROHAN_IS_FREE.flatMap((row, r) => [
              <span key={REPAIR_TIMES[r]}>{REPAIR_TIMES[r]}</span>,
              ...Array.from(row, (cell, c) => (
                <i key={`${r}-${c}`} data-free={cell === '1' ? '' : undefined} />
              )),
            ])}
          </div>
        </li>
        <li className={styles.make}>
          <h3>Make the timetable, then publish it</h3>
          <p>It’s a draft until you press Publish.</p>
          <table className={styles.day}>
            <caption>Tuesday 29 December, first two hours</caption>
            <thead>
              <tr>
                <td />
                {ROOMS.map((room) => (
                  <th key={room} scope="col">
                    {room}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REPAIR_TIMES.map((time, row) => (
                <tr key={time}>
                  <th scope="row">{time}</th>
                  {ROOMS.map((room) => {
                    const viva = TUESDAY.find((v) => v.row === row && v.detail.startsWith(room));
                    return (
                      <td key={room} data-booked={viva ? '' : undefined}>
                        {viva ? (
                          <>
                            <b>{viva.student}</b>
                            <span>{viva.detail.slice(room.length + 2)}</span>
                          </>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </li>
      </ol>
    </section>
  );
}
