'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { Move } from '@/lib/api/types';
import styles from './board.module.css';

interface Trace {
  id: number;
  path: string;
  startX: number;
  startY: number;
}

/** Walks the gaps between cells, so the line is never hidden under a block. */
function traceBetween(id: number, from: DOMRect, to: DOMRect, origin: DOMRect): Trace {
  const down = to.top > from.top;
  const startX = from.left - origin.left + 24;
  const startY = (down ? from.bottom : from.top) - origin.top;
  const gapY = startY + (down ? 13 : -5);
  const gapX = to.left - origin.left - 5;
  const endY = to.top - origin.top + to.height / 2;
  return {
    id,
    startX,
    startY,
    path: `M${startX} ${startY}V${gapY}H${gapX}V${endY}h5`,
  };
}

/** Coral lines from where each booking was to where it is now, on the day in view. */
export function MoveTraces({ moves }: { moves: ReadonlyArray<Move> }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [traces, setTraces] = useState<ReadonlyArray<Trace>>([]);

  useLayoutEffect(() => {
    const board = svgRef.current?.parentElement;
    if (!board) {
      return;
    }
    function draw(target: HTMLElement) {
      const origin = target.getBoundingClientRect();
      const cell = (slotId: number, roomId: number) =>
        target.querySelector(`[data-cell="${slotId}:${roomId}"]`)?.getBoundingClientRect();
      setTraces(
        moves.flatMap(({ student_id, before, after }) => {
          const from = before ? cell(before.slot_id, before.room_id) : undefined;
          const to = after ? cell(after.slot_id, after.room_id) : undefined;
          const stayed = from?.left === to?.left && from?.top === to?.top;
          return from && to && !stayed ? [traceBetween(student_id, from, to, origin)] : [];
        }),
      );
    }
    const observer = new ResizeObserver(() => draw(board));
    observer.observe(board);
    return () => observer.disconnect();
  }, [moves]);

  return (
    <svg ref={svgRef} className={styles.traces} aria-hidden="true">
      {traces.map((trace) => (
        <g key={trace.id}>
          <path d={trace.path} pathLength={1} />
          <circle cx={trace.startX} cy={trace.startY} r={5} />
        </g>
      ))}
    </svg>
  );
}
