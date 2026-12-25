import type { ReactNode } from 'react';
import styles from './StatusBand.module.css';

export type StatusTone = 'calm' | 'changes' | 'broken';

export interface StatusBandProps {
  tone?: StatusTone;
  /** What this screen has to say, as one short sentence. */
  title: ReactNode;
  /** The second half of the thought. */
  detail?: ReactNode;
  actions?: ReactNode;
  /** One row of reserved height, so its content can change without moving the page. */
  children?: ReactNode;
}

const toneClass: Record<StatusTone, string> = {
  calm: styles.calm,
  changes: styles.changes,
  broken: styles.broken,
};

export function StatusBand({
  tone = 'calm',
  title,
  detail,
  actions,
  children,
}: StatusBandProps) {
  return (
    <div className={`${styles.band} ${toneClass[tone]}`}>
      <div className={styles.top}>
        <div className={styles.statement}>
          <h1 className={styles.title} tabIndex={-1}>{title}</h1>
          <p className={styles.detail}>{detail}</p>
        </div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {children ? <div className={styles.row}>{children}</div> : null}
    </div>
  );
}
