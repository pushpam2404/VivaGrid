import styles from './gathering.module.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const ROWS = ['##.#.##.#.', '#.##.#.###', '.##.###.##', '##.##..#.#'];

/** Loose bookings that settle into a week as the section scrolls by. */
export function GatheringBoard() {
  return (
    <figure className={styles.gathering}>
      <div className={styles.board} aria-hidden="true">
        {DAYS.map((day) => (
          <span key={day} className={styles.day}>
            {day}
          </span>
        ))}
        {ROWS.flatMap((line, row) =>
          line.split('').map((mark, col) => {
            const seed = row * 10 + col;
            return (
              <span key={seed} className={styles.socket}>
                {mark === '#' ? (
                  <span
                    className={styles.loose}
                    style={{
                      '--x': `${(((seed * 37) % 11) - 5) * 26}%`,
                      '--y': `${(1.5 - row) * 70 + (((seed * 53) % 7) - 3) * 14}%`,
                      '--turn': `${(((seed * 29) % 9) - 4) * 5}deg`,
                    }}
                  />
                ) : null}
              </span>
            );
          }),
        )}
      </div>
      <figcaption>An example week with two rooms. Each block is one viva.</figcaption>
    </figure>
  );
}
