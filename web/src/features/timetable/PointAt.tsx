'use client';

import type { ReactNode } from 'react';
import { useBoard } from './boardContext';
import styles from './board.module.css';

interface PointAtProps {
  /** A highlight value such as "examiner:3". */
  target: string;
  className?: string;
  children: ReactNode;
}

/** A name that picks out its vivas on the board beside it. Plain text when there is no board. */
export function PointAt({ target, className = '', children }: PointAtProps) {
  const board = useBoard();
  if (!board) {
    return <span className={className}>{children}</span>;
  }
  const on = board.highlight === target;
  return (
    <button
      type="button"
      className={`${styles.pointAt} ${className}`}
      aria-pressed={on}
      onClick={() => board.onHighlight(on ? 'everyone' : target)}
    >
      {children}
    </button>
  );
}
