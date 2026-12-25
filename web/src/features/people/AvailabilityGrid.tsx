'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Slot } from '@/lib/api/types';
import { formatIstTime } from '@/lib/time';
import { groupSlotsByDay } from './helpers';
import styles from './availability.module.css';

interface AvailabilityGridProps {
  slots: Array<Slot>;
  free: Set<number>;
  onSet: (slotIds: Array<number>, free: boolean) => void;
}

const ARROWS: Record<string, [row: number, column: number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** Times down, days across. Tap or drag a cell; a day or time heading flips its whole line. */
export function AvailabilityGrid({ slots, free, onSet }: AvailabilityGridProps) {
  const { days, times, rows } = useMemo(() => {
    const groups = groupSlotsByDay(slots);
    const labels = [...new Set(slots.map((slot) => formatIstTime(slot.start_at)))].sort();
    return {
      days: groups,
      times: labels,
      rows: labels.map((label) =>
        groups.map((day) => day.slots.find((slot) => formatIstTime(slot.start_at) === label)),
      ),
    };
  }, [slots]);
  const [current, setCurrent] = useState<number | null>(null);
  const painting = useRef<boolean | null>(null);
  const pointer = useRef('');
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const tabStop = current ?? rows.flat().find(Boolean)?.id;

  useEffect(() => {
    const stop = () => {
      painting.current = null;
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  function flipLine(line: Array<Slot | undefined>) {
    const ids = line.flatMap((slot) => (slot ? [slot.id] : []));
    onSet(
      ids,
      ids.some((id) => !free.has(id)),
    );
  }

  function onKeyDown(event: KeyboardEvent, row: number, column: number) {
    const step = ARROWS[event.key];
    let next: Slot | undefined;
    if (step) {
      let r = row + step[0];
      let c = column + step[1];
      while (rows[r] && c >= 0 && c < days.length && !rows[r][c]) {
        r += step[0];
        c += step[1];
      }
      next = rows[r]?.[c];
    } else if (event.key === 'Home') {
      next = rows[row].find(Boolean);
    } else if (event.key === 'End') {
      next = rows[row].findLast(Boolean);
    } else {
      return;
    }
    event.preventDefault();
    if (next) {
      cells.current.get(next.id)?.focus();
    }
  }

  return (
    <table className={styles.grid} aria-label="Free times">
      <thead>
        <tr>
          <td />
          {days.map((day) => (
            <th key={day.dayKey} scope="col">
              <button type="button" className={styles.head} onClick={() => flipLine(day.slots)}>
                <span className={styles.srOnly}>Flip all of </span>
                {/* Keeps "12 Jan" together when a narrow column wraps the heading. */}
                {day.label.replace(/ (?=\D+$)/, '\u00a0')}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((line, row) => (
          <tr key={times[row]}>
            <th scope="row">
              <button type="button" className={styles.head} onClick={() => flipLine(line)}>
                <span className={styles.srOnly}>Flip every day at </span>
                {times[row]}
              </button>
            </th>
            {line.map((slot, column) => {
              if (!slot) {
                return <td key={days[column].dayKey} />;
              }
              const isFree = free.has(slot.id);
              return (
                <td key={days[column].dayKey}>
                  <button
                    ref={(node) => {
                      if (node) {
                        cells.current.set(slot.id, node);
                      } else {
                        cells.current.delete(slot.id);
                      }
                    }}
                    type="button"
                    tabIndex={slot.id === tabStop ? 0 : -1}
                    aria-pressed={isFree}
                    aria-label={`${days[column].label} ${times[row]}, free`}
                    className={styles.cell}
                    onFocus={() => setCurrent(slot.id)}
                    onKeyDown={(event) => onKeyDown(event, row, column)}
                    onPointerDown={(event) => {
                      pointer.current = event.pointerType;
                      // A finger scrolls; only a mouse paints by dragging.
                      if (event.pointerType === 'mouse' && event.button === 0) {
                        event.preventDefault();
                        event.currentTarget.focus();
                        painting.current = !isFree;
                        onSet([slot.id], !isFree);
                      }
                    }}
                    onPointerEnter={() => {
                      if (painting.current !== null) {
                        onSet([slot.id], painting.current);
                      }
                    }}
                    onClick={(event) => {
                      // The mouse already painted on the way down.
                      if (event.detail === 0 || pointer.current !== 'mouse') {
                        onSet([slot.id], !isFree);
                      }
                    }}
                  >
                    {isFree ? 'Free' : ''}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
