import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { StatusBand } from '@/components/app/StatusBand';
import { BesideBoard } from '@/components/board/BesideBoard';
import { Button, ButtonLink } from '@/components/ui';
import type { Goal } from '@/lib/api/types';
import { GoalChoice } from './GoalChoice';
import styles from './timetable.module.css';

export interface MissingPeopleProps {
  roundId: string;
  students: number;
  examiners: number;
  rooms: number;
}

/** What a timetable is made from, and which of it the round still lacks. */
export function MissingPeople({ roundId, students, examiners, rooms }: MissingPeopleProps) {
  const parts = [
    { label: 'Examiners', count: examiners, need: 'Each viva needs two of them.' },
    { label: 'Rooms', count: rooms, need: 'One is enough to start.' },
    { label: 'Students', count: students, need: 'Each needs a subject, and an examiner as their guide.' },
  ];
  return (
    <>
      <StatusBand
        title="Start with the people and rooms."
        detail="Drop in your CSV files all at once, or add them by hand."
        actions={
          <>
            <Link href={`/rounds/${roundId}/people`}>Add by hand</Link>
            <ButtonLink href={`/rounds/${roundId}/people?import=1`}>Import CSV files</ButtonLink>
          </>
        }
      />
      <BesideBoard>
        <ul className={styles.needs}>
          {parts.map(({ label, count, need }) => (
            <li key={label} data-done={count > 0 || undefined}>
              <strong>
                {count > 0 ? <Check size={20} aria-hidden="true" /> : null}
                {label}
              </strong>
              {count > 0 ? `${count} added` : `None yet. ${need}`}
            </li>
          ))}
        </ul>
      </BesideBoard>
    </>
  );
}

export interface FirstTimetableProps {
  goal: Goal;
  solving: boolean;
  onGoalChange: (goal: Goal) => void;
  onMake: () => void;
  /** Anything that went wrong with the last try. */
  children: ReactNode;
}

export function FirstTimetable({
  goal,
  solving,
  onGoalChange,
  onMake,
  children,
}: FirstTimetableProps) {
  return (
    <>
      <StatusBand
        title="Ready to make the timetable."
        detail="Every student gets a time, a room and two examiners."
      />
      {children}
      <BesideBoard>
        <div className={styles.first}>
          <GoalChoice value={goal} onChange={onGoalChange} />
          <Button variant="primary" size="large" busy={solving} onClick={onMake}>
            {solving ? 'Making it, up to 10 seconds' : 'Make a timetable'}
          </Button>
          <p className={styles.dialogMuted}>
            Nobody sees it until you publish, and you can make another.
          </p>
        </div>
      </BesideBoard>
    </>
  );
}
