'use client';

import { useState } from 'react';
import { DemoButton } from '@/components/site/DemoButton';
import { GOALS, WEEK } from './exampleRound';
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
          <h2>Three kinds of timetable</h2>
          <p className={shared.lead}>
            Each one finds a slot for 38 of the 40 students in the demo.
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

      <p className={styles.timings}>
        In my tests, 30 students took 0.9 seconds and 150 took 11.7. The solver gets about 10 seconds
        and keeps the best timetable it has found by then.
      </p>
    </section>
  );
}
