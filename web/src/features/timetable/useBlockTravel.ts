'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';
import type { Slot, Timetable } from '@/lib/api/types';
import { formatIstDayKey } from '@/lib/time';
import { pictureBoard, travel } from './travel';
import type { BoardPicture } from './travel';
import { prefersReducedMotion } from '@/lib/motion';

function dayByStudent(timetable: Timetable, slots: ReadonlyMap<number, Slot>) {
  const days = new Map<string, string>();
  for (const booking of timetable.bookings) {
    const slot = slots.get(booking.slot_id);
    if (slot) {
      days.set(String(booking.student_id), formatIstDayKey(slot.start_at));
    }
  }
  return days;
}

interface Pending {
  timetable: Timetable;
  picture: BoardPicture;
  focusStudentId: number | null;
}

/**
 * Call `expectChange` just before new bookings are stored. When they reach the
 * screen, only the blocks whose place changed travel there.
 */
export function useBlockTravel(
  timetable: Timetable | undefined,
  slots: ReadonlyMap<number, Slot>,
) {
  const areaRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<Pending | null>(null);
  const landAllRef = useRef<(() => void) | null>(null);

  const expectChange = useCallback(
    (focusStudentId: number | null = null) => {
      landAllRef.current?.();
      landAllRef.current = null;
      if (areaRef.current && timetable) {
        pendingRef.current = {
          timetable,
          picture: pictureBoard(areaRef.current),
          focusStudentId,
        };
      }
    },
    [timetable],
  );

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    const area = areaRef.current;
    const layer = layerRef.current;
    if (!pending || !timetable || !area || !layer || pending.timetable === timetable) {
      return;
    }
    pendingRef.current = null;

    if (pending.focusStudentId !== null) {
      const selector = `[data-block="${pending.focusStudentId}"]`;
      requestAnimationFrame(() => {
        area.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
      });
    }
    if (prefersReducedMotion()) {
      return;
    }
    landAllRef.current = travel(
      layer,
      pending.picture,
      pictureBoard(area),
      dayByStudent(pending.timetable, slots),
      dayByStudent(timetable, slots),
    );
  }, [timetable, slots]);

  useLayoutEffect(() => () => landAllRef.current?.(), []);

  return { areaRef, layerRef, expectChange };
}
