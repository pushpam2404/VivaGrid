'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import styles from './Popover.module.css';

export interface PopoverProps {
  label: ReactNode;
  /** Pressing anything inside closes the panel. Turn off for reading matter. */
  closeOnPress?: boolean;
  align?: 'start' | 'end';
  children: ReactNode;
}

/** A button that opens a small panel over the page. Escape or a press outside closes it. */
export function Popover({ label, closeOnPress = true, align = 'end', children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: PointerEvent) {
      if (wrapRef.current && !event.composedPath().includes(wrapRef.current)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.querySelector('button')?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <span ref={buttonRef}>
        <Button variant="quiet" aria-expanded={open} onClick={() => setOpen((prev) => !prev)}>
          {label}
        </Button>
      </span>
      {open ? (
        <div
          className={`${styles.panel} ${align === 'start' ? styles.start : ''}`}
          onClick={closeOnPress ? () => setOpen(false) : undefined}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
