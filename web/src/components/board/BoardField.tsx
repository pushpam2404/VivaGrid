'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import styles from './boardField.module.css';

/** '#' a booking, '*' one that needs attention, '.' an empty place, ' ' nothing. */
export type FieldRows = ReadonlyArray<string>;

interface BoardFieldProps {
  /** Left out, the field covers its box with empty places. */
  rows?: FieldRows;
  className?: string;
}

interface Cell {
  mark: string;
  col: number;
  row: number;
  height: number;
  speed: number;
  /** Places rise left to right the first time the field is seen. */
  startsAt: number;
}

const REACH = 170;
const EMPTY_PLACE = { width: 168, height: 96 };
const TONES = ['socket', 'top', 'side', 'front', 'mark', 'mark-side', 'mark-front'] as const;

function emptyRows(width: number, height: number) {
  const cols = Math.max(1, Math.round(width / EMPTY_PLACE.width));
  return Array.from({ length: Math.max(1, Math.round(height / EMPTY_PLACE.height)) }, () => '.'.repeat(cols));
}

function makeCells(rows: FieldRows, still: boolean): Array<Cell> {
  return rows.flatMap((line, row) =>
    line.split('').flatMap((mark, col) =>
      mark === ' '
        ? []
        : [{ mark, col, row, height: still && mark !== '.' ? 1 : 0, speed: 0, startsAt: (col / line.length) * 420 + row * 24 }],
    ),
  );
}

/** A board drawn as solid blocks: bookings stand up, and any place near the pointer rises. */
export function BoardField({ rows, className = '' }: BoardFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pattern = rows?.join('\n');

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen) {
      return;
    }
    const still = prefersReducedMotion();
    let lines: FieldRows = pattern?.split('\n') ?? [];
    let cells = makeCells(lines, still);
    let cols = Math.max(...lines.map((line) => line.length));
    const css = getComputedStyle(canvas);
    const [socket, top, side, front, mark, markSide, markFront] = TONES.map((name) =>
      css.getPropertyValue(`--field-${name}`),
    );

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let seenAt = 0;
    let visible = false;
    let pointer: { x: number; y: number } | null = null;

    const draw = () => {
      const scale = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width, height);
      const stepX = width / cols;
      const stepY = height / lines.length;
      const depth = Math.min(stepX, stepY) * 0.2;
      const w = stepX - depth * 1.6;
      const h = stepY - depth * 1.6;
      for (const cell of cells) {
        const x = cell.col * stepX + depth * 1.6;
        const y = cell.row * stepY + depth * 1.6;
        pen.fillStyle = socket;
        pen.fillRect(x, y, w, h);
        const rise = cell.height * depth;
        if (rise < 0.2) {
          continue;
        }
        const marked = cell.mark === '*';
        const [left, up] = [x - rise, y - rise];
        pen.fillStyle = marked ? markSide : side;
        pen.beginPath();
        pen.moveTo(left + w, up);
        pen.lineTo(x + w, y);
        pen.lineTo(x + w, y + h);
        pen.lineTo(left + w, up + h);
        pen.fill();
        pen.fillStyle = marked ? markFront : front;
        pen.beginPath();
        pen.moveTo(left, up + h);
        pen.lineTo(left + w, up + h);
        pen.lineTo(x + w, y + h);
        pen.lineTo(x, y + h);
        pen.fill();
        pen.fillStyle = marked ? mark : top;
        pen.fillRect(left, up, w, h);
      }
    };

    const tick = (now: number) => {
      const step = Math.min((now - last) / 1000, 0.032);
      last = now;
      let moving = false;
      for (const cell of cells) {
        const waiting = now - seenAt < cell.startsAt;
        const base = cell.mark === '.' ? 0 : 1;
        let pull = 0;
        if (pointer) {
          const dx = ((cell.col + 0.5) / cols) * width - pointer.x;
          const dy = ((cell.row + 0.5) / lines.length) * height - pointer.y;
          pull = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        }
        const goal = waiting ? 0 : base + pull * (base ? 0.5 : 1);
        cell.speed += ((goal - cell.height) * 190 - cell.speed * 21) * step;
        cell.height = Math.max(0, cell.height + cell.speed * step);
        moving ||= waiting || Math.abs(goal - cell.height) > 0.004 || Math.abs(cell.speed) > 0.01;
      }
      draw();
      frame = moving && visible ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (frame || !visible || still) {
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const sizes = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      if (pattern === undefined) {
        lines = emptyRows(width, height);
        cells = makeCells(lines, still);
        cols = lines[0].length;
      }
      draw();
    });
    const sight = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !seenAt) {
          seenAt = performance.now();
        }
        wake();
      },
      { threshold: 0.15 },
    );
    const follow = (event: PointerEvent) => {
      if (!visible || event.pointerType !== 'mouse') {
        return;
      }
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const near = x > -REACH && x < width + REACH && y > -REACH && y < height + REACH;
      // While something is being dragged, everything behind it holds still.
      pointer = near && event.buttons === 0 ? { x, y } : null;
      wake();
    };

    sizes.observe(canvas);
    sight.observe(canvas);
    if (!still) {
      addEventListener('pointermove', follow, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      removeEventListener('pointermove', follow);
    };
  }, [pattern]);

  return <canvas ref={ref} className={`${styles.field} ${className}`} aria-hidden="true" />;
}
