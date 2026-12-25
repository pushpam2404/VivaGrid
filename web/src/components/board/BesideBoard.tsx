import type { ReactNode } from 'react';
import { BoardField } from './BoardField';
import type { FieldRows } from './BoardField';
import styles from './boardField.module.css';

interface BesideBoardProps {
  rows?: FieldRows;
  /** Fills the rest of the page and runs off its right edge. */
  bleed?: boolean;
  children: ReactNode;
}

/** A page with little to say keeps a board next to the words; phones get the words alone. */
export function BesideBoard({ rows, bleed = false, children }: BesideBoardProps) {
  return (
    <div className={`${styles.beside} ${bleed ? styles.bleed : ''}`}>
      <div>{children}</div>
      <div className={styles.board}>
        <BoardField rows={rows} />
      </div>
    </div>
  );
}

/** Empty places down to the end of a short page. Gone when the window has no room for it. */
export function BoardFloor() {
  return (
    <div className={styles.floor}>
      <BoardField />
    </div>
  );
}
