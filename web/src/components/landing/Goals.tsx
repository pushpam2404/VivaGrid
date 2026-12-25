'use client';

import { useState } from 'react';
import { DemoButton } from '@/components/site/DemoButton';
import { GOALS, TIMINGS, WEEK } from './exampleRound';
import styles from './goals.module.css';
import shared from './sections.module.css';

const ROOMS = [0, 1, 2, 3];

export function Goals() {
  const [chosen, setChosen] = useState(0);
  const goal = GOALS[chosen];

  return (
    <section className={`${shared.section} ${shared.raised}`}>
      <div className={styles.split}>
        <div className={styles.words}>
          <h2>Pick what matters most this time</h2>
          <p className={shared.lead}>
            The same 40 students, 12 examiners and 4 rooms, solved three ways. Each one places 38
            students.
          </p>
          <div className={styles.choices}>
            {GOALS.map((item, i) => (
              <button
                key={item.name}
                type="button"
                aria-pressed={i === chosen}
                onClick={() => setChosen(i)}
              >
                <b>{item.name}</b>
                <span>{item.says}</span>
              </button>
            ))}
          </div>
          <DemoButton size="large" label="Try all three in the demo" inlineStatus />
        </div>

        <div className={`${shared.panel} ${shared.blue}`}>
          <figure className={styles.result} aria-live="polite">
            <figcaption>
              <b>{goal.name}</b>
              <span>Mon 28 Dec to Fri 1 Jan</span>
            </figcaption>
            <div className={styles.week} aria-hidden="true">
              {goal.days.map((slots, d) => (
                <div key={WEEK[d]}>
                  <span>{WEEK[d]}</span>
                  {Array.from(slots, (count, s) => (
                    <div key={s} className={styles.slot} data-after-lunch={s === 6 ? '' : undefined}>
                      {ROOMS.map((room) => (
                        <i key={room} data-taken={room < Number(count) ? '' : undefined} />
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>Vivas per examiner</dt>
                <dd>{goal.perExaminer}</dd>
              </div>
              <div>
                <dt>Examiner days on campus</dt>
                <dd>{goal.visits}</dd>
              </div>
              <div>
                <dt>Last viva</dt>
                <dd>{goal.lastViva}</dd>
              </div>
            </dl>
          </figure>
        </div>
      </div>

      <div className={styles.timings}>
        <p>
          How long it takes, from my own test rounds. The solver gets about 10 seconds, then keeps
          the best timetable it has found.
        </p>
        <dl>
          {TIMINGS.map(({ students, seconds }) => (
            <div key={students}>
              <dt>{students} students</dt>
              <dd>{seconds} s</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
