import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './VivaBlock.module.css';

export type VivaBlockState = 'still' | 'moved' | 'conflict' | 'pinned' | 'frozen';

export interface VivaBlockProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  children: ReactNode;
  state?: VivaBlockState;
}

const stateClass: Record<VivaBlockState, string> = {
  still: styles.still,
  moved: styles.moved,
  conflict: styles.conflict,
  pinned: styles.pinned,
  frozen: styles.frozen,
};

export function VivaBlock({
  children,
  className,
  state = 'still',
  ...props
}: VivaBlockProps) {
  return (
    <button
      type="button"
      {...props}
      className={[styles.block, stateClass[state], className ?? '']
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}
