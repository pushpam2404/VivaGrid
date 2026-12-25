'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { StatusTone } from '@/components/app/StatusBand';
import { pictureBoard, travel } from '@/features/timetable/travel';
import type { BoardPicture } from '@/features/timetable/travel';
import { changedBetween, moveByHand, repair, ROOMS, START, TIMES } from './exampleBoard';
import type { ExampleBoard } from './exampleBoard';

interface Status {
  tone: StatusTone;
  title: string;
  detail: string;
}

interface Day {
  board: ExampleBoard;
  /** The board one step ago: what differs from it is shown as changed. */
  before: ExampleBoard;
  away: string | null;
  status: Status;
}

interface Pending {
  picture: BoardPicture;
  /** A dragged block is already in the air, so it only has to settle. */
  carried: string | null;
  focusControls: boolean;
}

const FIRST_DAY: Day = {
  board: START,
  before: START,
  away: null,
  status: {
    tone: 'calm',
    title: `This example day has ${START.length} bookings.`,
    detail: "Say an examiner can't make it.",
  },
};

const NO_TABS = new Map<string, string>();

function firstName(student: string) {
  return student.split(' ')[0];
}

function countOf(count: number) {
  return count === 1 ? '1 booking changes.' : `${count} bookings change.`;
}

export function useExampleBoard() {
  const [day, setDay] = useState(FIRST_DAY);
  const boardRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<Pending | null>(null);
  const landAllRef = useRef<(() => void) | null>(null);

  function show(next: Day, carried: string | null = null, focusControls = false) {
    landAllRef.current?.();
    landAllRef.current = null;
    if (boardRef.current) {
      pendingRef.current = { picture: pictureBoard(boardRef.current), carried, focusControls };
    }
    setDay(next);
  }

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    const board = boardRef.current;
    const layer = layerRef.current;
    pendingRef.current = null;
    if (!pending || !board || !layer) {
      return;
    }
    if (pending.focusControls) {
      controlsRef.current?.querySelector('button')?.focus({ preventScroll: true });
    }
    const now = pictureBoard(board);
    const { picture, carried } = pending;
    const held = carried ? picture.blocks.get(carried) : undefined;
    const landed = carried ? now.blocks.get(carried) : undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (carried && held && landed) {
      picture.blocks.delete(carried);
      now.blocks.delete(carried);
      const x = held.box.left - landed.box.left;
      const y = held.box.top - landed.box.top;
      landed.node.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], {
        duration: 220,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      });
    }
    landAllRef.current = travel(layer, picture, now, NO_TABS, NO_TABS);
  }, [day]);

  useLayoutEffect(() => () => landAllRef.current?.(), []);

  function markAway(examiner: string) {
    const board = repair(day.board, examiner);
    if (!board) {
      show({
        ...day,
        status: {
          tone: 'broken',
          title: `This small day has no room left without ${examiner}.`,
          detail: 'Put everything back and try again.',
        },
      });
      return;
    }
    const changes = changedBetween(day.board, board).length;
    const status: Status = {
      tone: 'changes',
      title: `${countOf(changes)} ${board.length - changes} stay put.`,
      detail: `${examiner} can't make it.`,
    };
    show({ board, before: day.board, away: examiner, status }, null, true);
  }

  function putBack() {
    show(FIRST_DAY, null, true);
  }

  function drop(id: string, time: number, room: number, carried: boolean) {
    const carriedId = carried ? id : null;
    const moved = day.board.find((booking) => booking.id === id);
    if (!moved || (moved.time === time && moved.room === room)) {
      show({ ...day }, carriedId);
      return;
    }
    const name = firstName(moved.student);
    const result = moveByHand(day.board, id, time, room);
    if ('clash' in result) {
      const status: Status = {
        tone: 'broken',
        title: `${result.clash} can't be in two rooms at ${TIMES[result.time]}.`,
        detail: `${name} went back.`,
      };
      show({ ...day, status }, carriedId);
      return;
    }
    const changes = changedBetween(day.board, result.board).length;
    const status: Status = {
      tone: 'changes',
      title: `${countOf(changes)} ${day.board.length - changes} stay put.`,
      detail: `You moved ${name} to ${TIMES[time]}, ${ROOMS[room]}.`,
    };
    show({ ...day, board: result.board, before: day.board, status }, carriedId);
  }

  return {
    ...day,
    changedFromStart: changedBetween(START, day.board).length > 0,
    boardRef,
    layerRef,
    controlsRef,
    markAway,
    putBack,
    drop,
  };
}
