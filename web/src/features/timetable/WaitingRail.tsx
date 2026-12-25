'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import type { Student, Unscheduled } from '@/lib/api/types';
import { extractNearMissSlotIds } from './helpers';
import styles from './rail.module.css';

export interface WaitingRailProps {
  unscheduled: ReadonlyArray<Unscheduled>;
  students: ReadonlyMap<number, Student>;
  isDraft: boolean;
  nearMissStudentId: number | null;
  placingStudentId: number | null;
  placingLoading: boolean;
  open: boolean;
  onToggleNearMiss: (item: Unscheduled) => void;
  onPlaceByHand: (studentId: number) => void;
  onClose: () => void;
}

function formatFactValue(value: unknown): string {
  if (Array.isArray(value)) {return value.join(', ');}
  if (typeof value === 'object' && value !== null) {return JSON.stringify(value);}
  return String(value);
}

/** Students without a slot, one row each, beside the board. */
export function WaitingRail({
  unscheduled,
  students,
  isDraft,
  nearMissStudentId,
  placingStudentId,
  placingLoading,
  open,
  onToggleNearMiss,
  onPlaceByHand,
  onClose,
}: WaitingRailProps) {
  const [openFacts, setOpenFacts] = useState<Record<number, boolean>>({});

  return (
    <aside
      className={`${styles.rail} ${open ? styles.railOpen : ''}`}
      aria-label="Unscheduled students"
    >
      <div className={styles.titleRow}>
        <h2 className={styles.title}>
          {unscheduled.length === 0 ? 'Everyone has a slot' : 'No slot yet'}
        </h2>
        {unscheduled.length > 0 ? <span className={styles.count}>{unscheduled.length}</span> : null}
        <Button variant="quiet" size="compact" className={styles.close} onClick={onClose}>
          Close
        </Button>
      </div>
      {unscheduled.length === 0 ? (
        <p className={styles.quiet}>Students who can’t be placed would wait here.</p>
      ) : null}

      <ul className={styles.list}>
        {unscheduled.map((item) => {
          const student = students.get(item.student_id);
          const showFacts = Boolean(openFacts[item.student_id]);
          const factEntries = Object.entries(item.facts);
          const isNearMiss = nearMissStudentId === item.student_id;
          const isPlacing = placingStudentId === item.student_id;

          return (
            <li
              key={item.student_id}
              data-active={isPlacing || isNearMiss ? '' : undefined}
              data-block={item.student_id}
              data-place="waiting"
            >
              <p className={styles.person}>
                {student?.name ?? 'Unknown student'}
                <span>{student?.code ?? `#${item.student_id}`}</span>
              </p>
              {student?.subject ? <p className={styles.subject}>{student.subject}</p> : null}
              <p className={styles.reason}>{item.message}</p>
              <div className={styles.actions}>
                {isDraft ? (
                  <Button
                    size="compact"
                    busy={isPlacing && placingLoading}
                    aria-pressed={isPlacing}
                    onClick={() => onPlaceByHand(item.student_id)}
                  >
                    Place by hand
                  </Button>
                ) : null}
                {extractNearMissSlotIds(item).size > 0 ? (
                  <Button
                    size="compact"
                    aria-pressed={isNearMiss}
                    onClick={() => onToggleNearMiss(item)}
                  >
                    {isNearMiss ? 'Hide closest times' : 'Show closest times'}
                  </Button>
                ) : null}
                {factEntries.length > 0 ? (
                  <Button
                    variant={isDraft ? 'quiet' : 'secondary'}
                    size="compact"
                    aria-expanded={showFacts}
                    onClick={() =>
                      setOpenFacts((prev) => ({ ...prev, [item.student_id]: !showFacts }))
                    }
                  >
                    Details
                  </Button>
                ) : null}
              </div>
              {showFacts ? (
                <dl className={styles.facts}>
                  <dt>Reason code</dt>
                  <dd>{item.code}</dd>
                  {factEntries.map(([key, value]) => (
                    <div key={key}>
                      <dt>{key.replaceAll('_', ' ')}</dt>
                      <dd>{formatFactValue(value)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          );
        })}
      </ul>
      {unscheduled.length > 0 && !isDraft ? (
        <p className={styles.quiet}>
          To place someone by hand, make a new timetable first. This one is already published.
        </p>
      ) : null}
    </aside>
  );
}
