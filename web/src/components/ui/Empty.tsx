import type { ReactNode } from 'react';
import { BesideBoard } from '@/components/board/BesideBoard';
import styles from './ui.module.css';

export interface EmptyProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function Empty({ title, description, actions }: EmptyProps) {
  return (
    <BesideBoard>
      <div className={styles.empty}>
        <h2 className={styles.emptyTitle}>{title}</h2>
        {description ? <p className={styles.emptyText}>{description}</p> : null}
        {actions ? <div className={styles.emptyActions}>{actions}</div> : null}
      </div>
    </BesideBoard>
  );
}
