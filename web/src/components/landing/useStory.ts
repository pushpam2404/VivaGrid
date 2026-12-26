'use client';

import { useScroll } from 'motion/react';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { createPainter } from './departmentPainter';
import { frameAt, mix, onStage, REPORT_CORNERS } from './story';
import type { Frame, Point } from './story';

/** The page behind the model at each time of day: --desk, a hazy afternoon, --night. */
const SKIES = [
  [244, 241, 234],
  [226, 215, 224],
  [23, 29, 79],
];

function skyAt(hour: number) {
  const early = Math.min(1, Math.floor(hour));
  const channels = SKIES[early].map((from, i) =>
    Math.round(mix(from, SKIES[early + 1][i], hour - early)),
  );
  return `rgb(${channels.join(' ')})`;
}

const TAG_MARGIN = 56;

/** Puts anything marked `data-place="u v"` over that place in the picture, unless the window would cut it off. */
function placeTags(stage: HTMLElement, frame: Frame, w: number, h: number) {
  for (const tag of stage.querySelectorAll<HTMLElement>('[data-place]')) {
    const [u, v] = (tag.dataset.place ?? '').split(' ').map(Number);
    const [x, y] = onStage(frame.camera, [u, v], w, h);
    tag.style.transform = `translate(${x}px, ${y}px)`;
    tag.style.visibility = x > TAG_MARGIN && x < w - TAG_MARGIN ? 'visible' : 'hidden';
  }
}

function boxOf(page: HTMLElement) {
  return {
    left: page.offsetLeft,
    top: page.offsetTop,
    width: page.offsetWidth,
    height: page.offsetHeight,
  };
}
type Box = ReturnType<typeof boxOf>;

/** Lays the student's page exactly over the report on the table, then opens it out to full size. */
function openPage(page: HTMLElement, box: Box, frame: Frame, w: number, h: number) {
  const k = frame.page;
  page.style.opacity = k > 0 ? '1' : '';
  const [topLeft, topRight, bottomLeft] = REPORT_CORNERS.map((corner) =>
    onStage(frame.camera, corner, w, h),
  );
  const across = (to: Point, axis: 0 | 1) => (to[axis] - topLeft[axis]) / box.width;
  const down = (to: Point, axis: 0 | 1) => (to[axis] - topLeft[axis]) / box.height;
  const matrix = [
    mix(across(topRight, 0), 1, k),
    mix(across(topRight, 1), 0, k),
    mix(down(bottomLeft, 0), 0, k),
    mix(down(bottomLeft, 1), 1, k),
    mix(topLeft[0] - box.left, 0, k),
    mix(topLeft[1] - box.top, 0, k),
  ];
  page.style.transform = `matrix(${matrix.join(',')})`;
  page.style.setProperty('--open', String(Math.max(0, (k - 0.45) / 0.55)));
}

/** Draws the day on the canvas as the reader scrolls through `track`. */
export function useStory() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 64px', 'end end'] });

  useEffect(() => {
    const trackNode = track.current;
    const [stageNode, canvasNode, pageNode] = [stage.current, canvas.current, page.current];
    if (!trackNode || !stageNode || !canvasNode || !pageNode) {
      return;
    }
    const still = prefersReducedMotion();
    let waiting = 0;

    const show = () => {
      waiting = 0;
      const { clientWidth: w, clientHeight: h } = stageNode;
      const box = boxOf(pageNode);
      const frame = frameAt(scrollYProgress.get(), w, h, still);
      stageNode.dataset.step = String(frame.step);
      stageNode.dataset.gone = String(frame.left > 0.4);
      stageNode.dataset.arrived = String(frame.travel > 0.97);
      stageNode.dataset.dark = String(frame.hour > 1.4);
      // On the track, so the strip a phone uncovers when its address bar hides has the same sky.
      trackNode.style.backgroundColor = skyAt(frame.hour);
      canvasNode.style.opacity = String(1 - 0.72 * frame.page);
      painter.paint(frame, w, h);
      placeTags(stageNode, frame, w, h);
      openPage(pageNode, box, frame, w, h);
    };
    const showSoon = () => {
      waiting ||= requestAnimationFrame(show);
    };

    const painter = createPainter(canvasNode, showSoon, () =>
      stageNode.style.setProperty('--resting', '0.001'),
    );
    const resized = new ResizeObserver(showSoon);
    resized.observe(stageNode);
    // Motion reports a scroll inside the frame it happened in, so drawing now keeps up with the finger.
    const unsubscribe = scrollYProgress.on('change', show);
    return () => {
      cancelAnimationFrame(waiting);
      unsubscribe();
      resized.disconnect();
      painter.stop();
    };
  }, [scrollYProgress]);

  return { track, stage, canvas, page };
}
