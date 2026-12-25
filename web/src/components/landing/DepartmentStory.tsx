'use client';

import { animate } from 'motion/react';
import type { FocusEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { prefersReducedMotion } from '@/lib/motion';
import { NAIR_LEAVES } from './story';
import styles from './story.module.css';
import { StudentPage } from './StudentPage';
import { useStory } from './useStory';

const ROOMS = [
  { place: '0.2 0.8', room: 'Seminar hall', who: 'Aarav, 09:00' },
  { place: '0.443 0.775', room: 'Lab 2', who: 'Diya, 09:00' },
  { place: '0.7 0.7', room: 'Lab 5', who: 'Rohan, 09:00', later: 'Rohan moved out' },
  { place: '0.88 0.645', room: 'Room 301', who: 'Free', later: 'Rohan, 09:30' },
];

const SEATS_IN_LAB = [
  { place: '0.609 0.335', name: 'Patel' },
  { place: '0.6374 0.327', name: 'Nair', leaves: true },
  { place: '0.6376 0.447', name: 'Rohan' },
];
const SEATS_IN_301 = [
  { place: '0.7853 0.285', name: 'Patel' },
  { place: '0.8129 0.276', name: 'Iyer' },
  { place: '0.8185 0.394', name: 'Rohan' },
];

/** The first screen's button is under the story once you scroll, so focus coming back uncovers it. */
function bringBack(event: FocusEvent<HTMLElement>) {
  if (event.target.matches(':focus-visible')) {
    scrollTo({ top: 0 });
  }
}

export function DepartmentStory() {
  const { track, stage, canvas, page } = useStory();

  function playNairLeaving() {
    const distance = (track.current?.offsetHeight ?? 0) - (stage.current?.offsetHeight ?? 0);
    const to = distance * NAIR_LEAVES;
    if (prefersReducedMotion()) {
      scrollTo({ top: to });
      return;
    }
    const ride = animate(scrollY, to, {
      duration: 3.4,
      ease: [0.45, 0, 0.3, 1],
      onUpdate: (y) => scrollTo({ top: y, behavior: 'instant' }),
    });
    const letGo = () => ride.stop();
    const once = { once: true, passive: true };
    window.addEventListener('wheel', letGo, once);
    window.addEventListener('touchstart', letGo, once);
    window.addEventListener('keydown', letGo, once);
  }

  return (
    <section ref={track} className={styles.track}>
      <div ref={stage} className={styles.stage} data-step="0">
        <canvas
          ref={canvas}
          className={styles.canvas}
          role="img"
          aria-label="A college department seen from above with the roof off: four exam rooms along a corridor, each with a table, two examiners’ chairs and a student’s chair."
        />

        <div className={styles.rooms} aria-hidden="true">
          {ROOMS.map(({ place, room, who, later }) => (
            <p key={room} data-place={place} data-changed={later ? '' : undefined}>
              <span className={styles.room}>
                <b>{room}</b>
                <span className={styles.morning}>{who}</span>
                <span className={styles.evening}>{later ?? who}</span>
              </span>
            </p>
          ))}
        </div>
        <div className={styles.seatsInLab} aria-hidden="true">
          {SEATS_IN_LAB.map(({ place, name, leaves }) => (
            <p key={name} data-place={place}>
              <span className={leaves ? styles.leaves : undefined}>{name}</span>
            </p>
          ))}
        </div>
        <div className={styles.seatsIn301} aria-hidden="true">
          {SEATS_IN_301.map(({ place, name }) => (
            <p key={name} data-place={place}>
              <span>{name}</span>
            </p>
          ))}
        </div>

        <div className={styles.hero} onFocusCapture={bringBack}>
          <h1>Viva timetables for college departments.</h1>
          <p>When someone can’t make it, only what has to move, moves.</p>
          <Button size="large" variant="primary" onClick={playNairLeaving}>
            Nair can’t make it
          </Button>
        </div>

        <div className={`${styles.note} ${styles.viva}`}>
          <p className={styles.label}>Booked</p>
          <h2>09:00 in Lab 5</h2>
          <p>Rohan’s viva needs two examiners: Patel and Nair. (All names here are made up.)</p>
        </div>
        <div className={`${styles.note} ${styles.away}`}>
          <p className={styles.label}>One examiner short</p>
          <h2>Nair can’t make it</h2>
          <p>Now Rohan has one examiner, and nobody else is free at 09:00.</p>
        </div>
        <div className={`${styles.note} ${styles.move}`}>
          <p className={styles.label}>Moved</p>
          <h2>Rohan’s viva moves to Room 301</h2>
          <p>09:30, with Patel and Iyer. Both are free then, and so is the room.</p>
        </div>

        <div className={styles.others}>
          <h2>Everyone else keeps their place.</h2>
          <p>Aarav and Diya have the same time, room and examiners as before.</p>
        </div>

        <div className={styles.message}>
          <h2>Rohan gets one message.</h2>
          <p>
            It links to a private page like this one, with no account or password. Rohan can add the
            viva to a calendar there, or say the new time doesn’t work.
          </p>
        </div>
        <StudentPage ref={page} />
      </div>
    </section>
  );
}
