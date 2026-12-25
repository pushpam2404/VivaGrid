'use client';

import { useState } from 'react';
import { Button, Select } from '@/components/ui';
import { formatIstTime } from '@/lib/time';
import type { Examiner, RepairChange, Room, Student } from '@/lib/api/types';
import type { DayGroup } from './helpers';
import styles from './status.module.css';

export interface AwayFormProps {
  examiners: ReadonlyArray<Examiner>;
  students: ReadonlyArray<Student>;
  rooms: ReadonlyArray<Room>;
  days: ReadonlyArray<DayGroup>;
  dayKey: string;
  /** Filled in for a first try in the demo, such as "examiner:3". */
  suggested: string;
  busy: boolean;
  /** The board follows the day being asked about, so the change is seen where it happens. */
  onDayChange: (dayKey: string) => void;
  onSubmit: (change: RepairChange) => void;
  onCancel: () => void;
}

/** One sentence to fill in: who can't make it, and when. */
export function AwayForm({
  examiners,
  students,
  rooms,
  days,
  dayKey,
  suggested,
  busy,
  onDayChange,
  onSubmit,
  onCancel,
}: AwayFormProps) {
  const [target, setTarget] = useState(suggested);
  const [withdrawn, setWithdrawn] = useState(false);
  const [fromSlotId, setFromSlotId] = useState(0);
  const [toSlotId, setToSlotId] = useState(0);

  const [kind, rawId] = target.split(':');
  const id = Number(rawId);
  const isStudent = kind === 'student';
  const hasLeft = isStudent && withdrawn;

  const daySlots = days.find((day) => day.key === dayKey)?.slots ?? [];
  const from = Math.max(0, daySlots.findIndex((slot) => slot.id === fromSlotId));
  const chosenTo = daySlots.findIndex((slot) => slot.id === toSlotId);
  const to = chosenTo === -1 ? daySlots.length - 1 : Math.max(from, chosenTo);

  function submit() {
    if (hasLeft) {
      onSubmit({ type: 'withdrawn', student_id: id });
      return;
    }
    if (kind === 'examiner' || kind === 'student' || kind === 'room') {
      onSubmit({
        type: 'unavailable',
        kind,
        id,
        slot_ids: daySlots.slice(from, to + 1).map((slot) => slot.id),
      });
    }
  }

  return (
    <form
      className={styles.form}
      aria-label="Who can't make it"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onCancel();
        }
      }}
    >
      <Select
        aria-label="Person or room"
        autoFocus
        value={target}
        onChange={(event) => setTarget(event.target.value)}
      >
        <option value="">Choose a person or room</option>
        <optgroup label="Examiners">
          {examiners.map((examiner) => (
            <option key={examiner.id} value={`examiner:${examiner.id}`}>
              {examiner.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Students">
          {students.map((student) => (
            <option key={student.id} value={`student:${student.id}`}>
              {student.name}, {student.code}
            </option>
          ))}
        </optgroup>
        <optgroup label="Rooms">
          {rooms.map((room) => (
            <option key={room.id} value={`room:${room.id}`}>
              {room.code} {room.name}
            </option>
          ))}
        </optgroup>
      </Select>

      {isStudent ? (
        <Select
          aria-label="What happened"
          value={withdrawn ? 'withdrawn' : 'away'}
          onChange={(event) => setWithdrawn(event.target.value === 'withdrawn')}
        >
          <option value="away">can&apos;t make it</option>
          <option value="withdrawn">has withdrawn</option>
        </Select>
      ) : null}

      {hasLeft ? null : (
        <>
          <span>on</span>
          <Select
            aria-label="Day"
            value={dayKey}
            onChange={(event) => onDayChange(event.target.value)}
          >
            {days.map((day) => (
              <option key={day.key} value={day.key}>
                {day.label}
              </option>
            ))}
          </Select>
          <span>from</span>
          <Select
            aria-label="Start time"
            value={String(daySlots[from]?.id ?? 0)}
            onChange={(event) => setFromSlotId(Number(event.target.value))}
          >
            {daySlots.map((slot) => (
              <option key={slot.id} value={String(slot.id)}>
                {formatIstTime(slot.start_at)}
              </option>
            ))}
          </Select>
          <span>to</span>
          <Select
            aria-label="End time"
            value={String(daySlots[to]?.id ?? 0)}
            onChange={(event) => setToSlotId(Number(event.target.value))}
          >
            {daySlots.slice(from).map((slot) => (
              <option key={slot.id} value={String(slot.id)}>
                {formatIstTime(slot.end_at)}
              </option>
            ))}
          </Select>
        </>
      )}

      <Button
        type="submit"
        variant="primary"
        busy={busy}
        disabled={!target || (!hasLeft && daySlots.length === 0)}
      >
        See what moves
      </Button>
    </form>
  );
}
