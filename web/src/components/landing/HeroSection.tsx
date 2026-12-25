'use client';

import type { FocusEvent } from 'react';
import { BoardField } from '@/components/board/BoardField';
import { Button } from '@/components/ui/Button';
import { VivaBlock } from '@/components/ui/VivaBlock';
import { changedBetween, placeOf, ROOMS, TIMES } from './exampleBoard';
import type { ExampleBooking } from './exampleBoard';
import styles from './hero.module.css';
import { useBlockMove } from './useBlockMove';
import { useExampleBoard } from './useExampleBoard';

/** The rest of the week, past the edge of the headline. */
const BEYOND = ['#..#.', '.#..#', '..*#.', '#.#..'];
const CAN_BE_AWAY = ['Nair', 'Iyer'];

/** The section below slides over this one, so keyboard focus coming back has to uncover it. */
function bringBack(event: FocusEvent<HTMLElement>) {
  if (scrollY > 40 && event.target.matches(':focus-visible')) {
    scrollTo({ top: 0 });
  }
}

function whatWas(was: ExampleBooking, now: ExampleBooking) {
  if (was.time !== now.time) {
    return `was ${TIMES[was.time]}`;
  }
  if (was.room !== now.room) {
    return `was ${ROOMS[was.room]}`;
  }
  return `was with ${was.examiners.find((name) => !now.examiners.includes(name))}`;
}

function whereNow(was: ExampleBooking, now: ExampleBooking) {
  return was.time === now.time ? `now ${ROOMS[now.room]}` : `now ${TIMES[now.time]}`;
}

export function HeroSection() {
  const day = useExampleBoard();
  const { heldId, target, byKeyboard, propsFor } = useBlockMove(day.boardRef, day.drop);

  const changes = new Map(
    changedBetween(day.before, day.board).map((change) => [change.now.id, change]),
  );
  const leftCells = [...changes.values()].filter(
    ({ was }) => !day.board.some((now) => now.time === was.time && now.room === was.room),
  );

  return (
    <section className={styles.hero} onFocusCapture={bringBack}>
      <div className={styles.opening}>
        <h1 className={styles.headline}>
          Viva timetables for college departments.{' '}
          <span className={styles.promise}>
            When someone can’t make it, only what has to move, moves.
          </span>
        </h1>
        <div className={styles.beyond}>
          <BoardField rows={BEYOND} />
        </div>
      </div>

      <div className={styles.frame}>
        <div className={`${styles.status} ${styles[day.status.tone]}`}>
          <p className={styles.sentence} role="status">
            {day.status.title} <span className={styles.detail}>{day.status.detail}</span>
          </p>
          <div ref={day.controlsRef} className={styles.controls}>
            {day.away
              ? null
              : CAN_BE_AWAY.map((examiner, index) => (
                  <Button
                    key={examiner}
                    size="large"
                    variant={index === 0 ? 'primary' : 'secondary'}
                    onClick={() => day.markAway(examiner)}
                  >
                    {examiner} can’t make it
                  </Button>
                ))}
            {day.changedFromStart ? (
              <Button
                size="large"
                variant={day.away ? 'primary' : 'quiet'}
                onClick={day.putBack}
              >
                Put everything back
              </Button>
            ) : null}
          </div>
        </div>

        <div className={styles.stage}>
          <div
            ref={day.boardRef}
            className={styles.board}
            role="group"
            aria-label="Example day, times by rooms"
          >
            {TIMES.map((time, index) => (
              <span key={time} className={styles.time} style={{ '--t': index }}>
                {time}
              </span>
            ))}
            {ROOMS.map((room, index) => (
              <span key={room} className={styles.room} style={{ '--r': index }}>
                {room}
              </span>
            ))}
            {TIMES.flatMap((time, t) =>
              ROOMS.map((room, r) => (
                <span
                  key={`${time} ${room}`}
                  data-cell={`${t}-${r}`}
                  className={styles.socket}
                  style={{ '--t': t, '--r': r }}
                />
              )),
            )}
            {leftCells.map(({ was, now }) => (
              <span
                key={`left ${was.id}`}
                className={styles.left}
                style={{ '--t': was.time, '--r': was.room }}
              >
                <s>
                  {was.student.split(' ')[0]}
                  <span className={styles.surname}> {was.student.split(' ')[1]}</span>
                </s>
                <span>{whereNow(was, now)}</span>
              </span>
            ))}
            {day.board.map((booking) => {
              const change = changes.get(booking.id);
              const note = change ? whatWas(change.was, change.now) : undefined;
              const [first, surname] = booking.student.split(' ');
              const place = `${TIMES[booking.time]}, ${ROOMS[booking.room]}`;
              return (
                <div
                  key={booking.id}
                  className={`${styles.place} ${heldId === booking.id ? styles.held : ''}`}
                  style={{ '--t': booking.time, '--r': booking.room }}
                >
                  <VivaBlock
                    {...propsFor(booking)}
                    data-block={booking.id}
                    data-place={placeOf(booking)}
                    className={styles.block}
                    state={change ? 'moved' : 'still'}
                    name={
                      <>
                        {first}
                        <span className={styles.surname}> {surname}</span>
                      </>
                    }
                    detail={
                      <>
                        {booking.examiners.join(', ')}
                        <span className="sr-only">, {place}. Press Enter to move.</span>
                      </>
                    }
                    note={note}
                  />
                </div>
              );
            })}
            {target ? (
              <span
                className={`${styles.target} ${byKeyboard ? styles.keyTarget : ''}`}
                style={{ '--t': target.time, '--r': target.room }}
              />
            ) : null}
          </div>
          <div ref={day.layerRef} className={styles.flights} aria-hidden="true" />
        </div>

        <p className={styles.caption}>
          {byKeyboard
            ? 'Arrow keys choose a place, Enter drops it, Escape cancels.'
            : "Made-up names, worked out in your browser. You can drag bookings too. Try the demo for a full round of your own; it’s deleted after 24 hours."}
        </p>
        <span className="sr-only" aria-live="polite">
          {byKeyboard && target ? `${TIMES[target.time]}, ${ROOMS[target.room]}` : ''}
        </span>
      </div>
    </section>
  );
}
