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

const GAP = 6;

/** Leaves by the gap beside the day, crosses in the gap above the new row, and arrives from the left. */
function traceBetween(id: number, from: DOMRect, to: DOMRect, rowTop: number, origin: DOMRect): Trace {
  const startX = from.left - origin.left;
  const startY = from.top - origin.top + from.height / 2;
  const endX = to.left - origin.left;
  const endY = to.top - origin.top + to.height / 2;
  return {
    id,
    startX,
    startY,
    path: `M${startX} ${startY}H${startX - GAP}V${rowTop - origin.top - GAP}H${endX - GAP}V${endY}H${endX}`,
  };
}

/** Ink lines from where each booking was to where it is now, across the week. */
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
        target.querySelector(`[data-cell="${slotId}:${roomId}"]`) ?? undefined;
      setTraces(
        moves.flatMap(({ student_id, before, after }) => {
          const from = before ? cell(before.slot_id, before.room_id) : undefined;
          const to = after ? cell(after.slot_id, after.room_id) : undefined;
          const row = to?.closest('tr');
          if (!from || !row || !to || from === to) {
            return [];
          }
          const rowTop = row.getBoundingClientRect().top;
          return [traceBetween(student_id, from.getBoundingClientRect(), to.getBoundingClientRect(), rowTop, origin)];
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
          <circle cx={trace.startX} cy={trace.startY} r={4} />
        </g>
      ))}
    </svg>
  );
}
