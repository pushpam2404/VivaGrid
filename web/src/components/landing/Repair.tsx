'use client';

import { LayoutGroup, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { VivaBlockFace } from '@/components/ui/VivaBlock';
import { AFTER, BEFORE, REPAIR_TIMES } from './exampleRound';
import styles from './repair.module.css';
import shared from './sections.module.css';

const DAYS = ['Mon 28 Dec', 'Tue 29 Dec'];
const PINS: Record<string, number> = { 'Aarav Sharma': 2, 'Aisha Ansari': 3, 'Diya Nair': 4 };
const KAUR = /Kaur/;

export function Repair() {
  const [repaired, setRepaired] = useState(true);
  const vivas = repaired ? AFTER : BEFORE;

  return (
    <section className={shared.section}>
      <div className={styles.split}>
        <div className={`${shared.panel} ${shared.yellow}`}>
          <div className={styles.board}>
            <div className={styles.bar}>
              <p>{repaired ? '5 change, 33 stay' : 'The published week'}</p>
              <div className={styles.toggle} role="group" aria-label="Show the timetable">
                <button type="button" aria-pressed={!repaired} onClick={() => setRepaired(false)}>
                  Before
                </button>
                <button type="button" aria-pressed={repaired} onClick={() => setRepaired(true)}>
                  After
                </button>
              </div>
            </div>
            <MotionConfig
              reducedMotion="user"
              transition={{ duration: 0.55, ease: [0.65, 0, 0.2, 1] }}
            >
              <LayoutGroup>
                <div className={styles.grid}>
                  <span />
                  {DAYS.map((day, d) => (
                    <p key={day} className={styles.day}>
                      {day}
                      {d === 1 ? (
                        <span className={styles.away}>
                          <i className={shared.pin}>1</i> Kaur is away
                        </span>
                      ) : null}
                    </p>
                  ))}
                  {REPAIR_TIMES.flatMap((time, row) => [
                    <span key={time} className={styles.time}>
                      {time}
                    </span>,
                    ...DAYS.map((day, d) => (
                      <ul key={`${time} ${day}`} className={styles.slot}>
                        {vivas
                          .filter((viva) => viva.day === d && viva.row === row)
                          .map((viva) => {
                            const pin = repaired ? PINS[viva.student] : undefined;
                            const lost = !repaired && d === 1 && KAUR.test(viva.detail);
                            return (
                              <motion.li key={viva.student} layoutId={viva.student}>
                                <VivaBlockFace
                                  state={viva.was ? 'moved' : lost ? 'conflict' : 'still'}
                                  name={viva.student}
                                  detail={viva.was ?? viva.detail}
                                />
                                {pin ? <i className={shared.pin}>{pin}</i> : null}
                              </motion.li>
                            );
                          })}
                      </ul>
                    )),
                  ])}
                </div>
              </LayoutGroup>
            </MotionConfig>
          </div>
        </div>

        <div>
          <h2>One examiner drops out. 33 of 38 vivas don’t move.</h2>
          <p className={shared.lead}>
            Starting over could give almost everyone a new time. VivaGrid looks for the timetable with the
            fewest changes instead.
          </p>
          <ol className={styles.points}>
            <li>
              <b>Say who, and when.</b> Dr. Kaur can’t come on Tuesday from 10:00 to 16:00.
            </li>
            <li>
              <b>Two keep their time.</b> Aarav and Raghavendra get another examiner instead of
              Kaur.
            </li>
            <li>
              <b>Three move.</b> Simran and Aisha go to Monday. Nikhil, later on Tuesday, goes to
              Wednesday.
            </li>
            <li>
              <b>Everyone else stays.</b> Same time, same room, same examiners, and no message to
              read.
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
