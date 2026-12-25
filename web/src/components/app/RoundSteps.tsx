'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { useExaminers, useRooms, useStudents, useTimetables } from '@/lib/api/hooks';
import styles from './RoundSteps.module.css';

/** Where a round is on its way to its first published timetable. */
export function RoundSteps({ roundId }: { roundId: string }) {
  const { data: students } = useStudents(roundId);
  const { data: examiners } = useExaminers(roundId);
  const { data: rooms } = useRooms(roundId);
  const { data: timetables } = useTimetables(roundId);

  if (!students || !examiners || !rooms || !timetables) {
    return <div className={styles.steps} aria-hidden="true" />;
  }

  const hasPeople = [students, examiners, rooms].every((list) =>
    list.some((item) => item.active),
  );
  const draft = timetables[0];
  const home = `/rounds/${roundId}`;
  const steps = [
    { label: 'Add people and rooms', href: `${home}/people`, done: hasPeople },
    { label: 'Make a timetable', href: home, done: Boolean(draft) },
    { label: 'Fix what is left', href: home, done: draft?.metrics.unscheduled === 0 },
    { label: 'Publish and tell people', href: home, done: false },
  ];
  const currentIndex = steps.findIndex((step) => !step.done);

  return (
    <nav aria-label="Steps to a published timetable">
      <ol className={styles.steps}>
        {steps.map((step, index) => (
          <li
            key={step.label}
            className={`${styles.step} ${step.done ? styles.done : ''} ${index === currentIndex ? styles.current : ''}`}
          >
            <Link href={step.href} aria-current={index === currentIndex ? 'step' : undefined}>
              {step.done ? <Check size={16} strokeWidth={2.5} aria-label="Done:" /> : null}
              {step.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
