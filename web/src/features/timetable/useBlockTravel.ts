'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';
import type { Timetable } from '@/lib/api/types';
import { pictureBoard, travel } from './travel';
import type { BoardPicture } from './travel';
import { prefersReducedMotion } from '@/lib/motion';

interface Pending {
  timetable: Timetable;
  picture: BoardPicture;
  focusStudentId: number | null;
}

/**
 * Call `expectChange` just before new bookings are stored. When they reach the
 * screen, only the blocks whose place changed travel there.
 */
export function useBlockTravel(timetable: Timetable | undefined) {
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
    landAllRef.current = travel(layer, pending.picture, pictureBoard(area));
  }, [timetable]);

  useLayoutEffect(() => () => landAllRef.current?.(), []);

  return { areaRef, layerRef, expectChange };
}
