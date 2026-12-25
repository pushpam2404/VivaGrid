'use client';

import { useId } from 'react';
import type { Goal } from '@/lib/api/types';
import { GOAL_OPTIONS } from './helpers';
import styles from './timetable.module.css';

export interface GoalChoiceProps {
  value: Goal;
  onChange: (goal: Goal) => void;
}

export function GoalChoice({ value, onChange }: GoalChoiceProps) {
  const name = useId();
  return (
    <fieldset className={styles.goals}>
      <legend>If there is more than one way to do it, prefer</legend>
      {GOAL_OPTIONS.map((option) => (
        <label key={option.value} className={styles.goal}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            <strong>{option.label}</strong>
            {option.description}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
