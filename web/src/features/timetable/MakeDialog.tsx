'use client';

import { useState } from 'react';
import { Button, Dialog } from '@/components/ui';
import type { Goal } from '@/lib/api/types';
import { GoalChoice } from './GoalChoice';
import styles from './timetable.module.css';

export interface MakeDialogProps {
  open: boolean;
  goal: Goal;
  onClose: () => void;
  onMake: (goal: Goal) => void;
}

export function MakeDialog({ open, goal: initialGoal, onClose, onMake }: MakeDialogProps) {
  const [goal, setGoal] = useState(initialGoal);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Make a new timetable"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onMake(goal)}>
            Make a timetable
          </Button>
        </>
      }
    >
      <div className={styles.dialogBodyStack}>
        <p>
          This starts again and may move anyone who isn&apos;t pinned. If only one person
          can&apos;t make it, use &ldquo;Someone can&apos;t make it&rdquo; instead.
        </p>
        <GoalChoice value={goal} onChange={setGoal} />
      </div>
    </Dialog>
  );
}
