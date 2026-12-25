'use client';

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, RefObject } from 'react';
import { ROOMS, TIMES } from './exampleBoard';
import type { ExampleBooking } from './exampleBoard';

export interface Cell {
  time: number;
  room: number;
}

interface Drag {
  id: string;
  node: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  holdTimer: number;
  active: boolean;
  over: Cell | null;
}

const DRAG_AFTER_PX = 5;
const TOUCH_HOLD_MS = 250;
const TOUCH_SLOP_PX = 8;
const TIMES_GO_DOWN = '(max-width: 767px)';

type Drop = (id: string, time: number, room: number, carried: boolean) => void;

function cellAt(x: number, y: number): Cell | null {
  for (const node of document.elementsFromPoint(x, y)) {
    if (node.matches('[data-cell]')) {
      const [time, room] = (node.getAttribute('data-cell') ?? '').split('-').map(Number);
      return { time, room };
    }
  }
  return null;
}

/** Moving one block by mouse, by touch (hold first) or by keyboard. */
export function useBlockMove(boardRef: RefObject<HTMLDivElement | null>, drop: Drop) {
  const [heldId, setHeldId] = useState<string | null>(null);
  const [target, setTarget] = useState<Cell | null>(null);
  const [byKeyboard, setByKeyboard] = useState(false);
  const dragRef = useRef<Drag | null>(null);

  useEffect(() => {
    const board = boardRef.current;
    function holdPage(event: TouchEvent) {
      if (dragRef.current?.active) {
        event.preventDefault();
      }
    }
    board?.addEventListener('touchmove', holdPage, { passive: false });
    return () => board?.removeEventListener('touchmove', holdPage);
  }, [boardRef]);

  function letGo() {
    window.clearTimeout(dragRef.current?.holdTimer);
    dragRef.current = null;
    setHeldId(null);
    setTarget(null);
    setByKeyboard(false);
  }

  function pickUp(drag: Drag) {
    drag.active = true;
    drag.node.setPointerCapture(drag.pointerId);
    setHeldId(drag.id);
  }

  function endDrag(cell: Cell | null, booking: ExampleBooking) {
    const drag = dragRef.current;
    letGo();
    if (!drag?.active) {
      return;
    }
    const place = cell ?? booking;
    drop(drag.id, place.time, place.room, true);
    drag.node.style.translate = '';
  }

  function onPointerDown(booking: ExampleBooking, event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || heldId) {
      return;
    }
    const drag: Drag = {
      id: booking.id,
      node: event.currentTarget,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      holdTimer: 0,
      active: false,
      over: null,
    };
    dragRef.current = drag;
    if (event.pointerType === 'touch') {
      drag.holdTimer = window.setTimeout(() => pickUp(drag), TOUCH_HOLD_MS);
    }
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const x = event.clientX - drag.startX;
    const y = event.clientY - drag.startY;
    const distance = Math.hypot(x, y);
    if (!drag.active) {
      if (event.pointerType === 'touch') {
        if (distance > TOUCH_SLOP_PX) {
          letGo();
        }
        return;
      }
      if (distance < DRAG_AFTER_PX) {
        return;
      }
      pickUp(drag);
    }
    drag.node.style.translate = `${x}px ${y}px`;
    const over = cellAt(event.clientX, event.clientY);
    if (over?.time !== drag.over?.time || over?.room !== drag.over?.room) {
      drag.over = over;
      setTarget(over);
    }
  }

  function onKeyDown(booking: ExampleBooking, event: KeyboardEvent<HTMLButtonElement>) {
    const confirms = event.key === 'Enter' || event.key === ' ';
    if (heldId !== booking.id) {
      if (confirms && !heldId) {
        event.preventDefault();
        setHeldId(booking.id);
        setTarget({ time: booking.time, room: booking.room });
        setByKeyboard(true);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (dragRef.current) {
        endDrag(null, booking);
      } else {
        letGo();
      }
      return;
    }
    if (!target || !byKeyboard) {
      return;
    }
    if (confirms) {
      event.preventDefault();
      letGo();
      drop(booking.id, target.time, target.room, false);
      return;
    }
    const steps: Record<string, [across: number, down: number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const step = steps[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const [across, down] = step;
    const timesGoDown = window.matchMedia(TIMES_GO_DOWN).matches;
    const time = target.time + (timesGoDown ? down : across);
    const room = target.room + (timesGoDown ? across : down);
    if (TIMES[time] && ROOMS[room]) {
      setTarget({ time, room });
    }
  }

  return {
    heldId,
    target,
    byKeyboard,
    propsFor: (booking: ExampleBooking) => ({
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => onPointerDown(booking, event),
      onPointerMove,
      onPointerUp: () => endDrag(dragRef.current?.over ?? null, booking),
      onPointerCancel: () => endDrag(null, booking),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => onKeyDown(booking, event),
      onBlur: () => {
        if (byKeyboard) {
          letGo();
        }
      },
    }),
  };
}
