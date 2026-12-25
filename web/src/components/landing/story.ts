/** The day on the front page, as one function of how far the reader has scrolled (0 to 1). */

/** A place in the picture, 0 to 1 across and down the whole frame. */
export type Point = readonly [number, number];

/** Which point of the picture sits where on screen (fractions of the stage), and how wide the whole frame is in pixels. */
export interface Camera {
  at: Point;
  screen: Point;
  width: number;
}

export interface Frame {
  step: number;
  camera: Camera;
  /** 0 while Nair is in Lab 5, 1 once the chair is empty. */
  left: number;
  /** The report goes from blue to yellow. */
  changed: number;
  /** The report on its way from Lab 5 (0) to Room 301 (1). */
  travel: number;
  /** 0 morning, 1 afternoon, 2 evening. */
  hour: number;
  /** The report turning into the student's page. */
  page: number;
}

export const LAB: Point = [0.63459, 0.38023];
export const ROOM_301: Point = [0.81282, 0.32788];
/** Top left, top right and bottom left corners of the report in Room 301. */
export const REPORT_CORNERS: readonly [Point, Point, Point] = [
  [0.80793, 0.32061],
  [0.81588, 0.31989],
  [0.80975, 0.3359],
];

export const STEP = { start: 0, viva: 1, away: 2, move: 3, evening: 4, page: 5 } as const;
const STEP_STARTS = [0, 0.09, 0.28, 0.46, 0.75, 0.89];
/** One still for each step, for readers who asked for less motion. */
const STILLS = [0, 0.25, 0.42, 0.66, 0.88, 1];
/** Where the first button takes you: Nair has just left. */
export const NAIR_LEAVES = 0.4;

type Shot = 'whole' | 'lab' | 'move' | 'dusk' | 'page';

function shots(w: number, h: number): Record<Shot, Camera> {
  if (w < 800) {
    const dusk = { at: [0.27, 0.5], screen: [0.5, 0.62], width: w * 1.9 } as const;
    return {
      whole: { at: [0.745, 0.46], screen: [0.5, 0.62], width: w * 1.9 },
      lab: { at: [0.634, 0.375], screen: [0.5, 0.4], width: Math.min(w * 5.2, h * 3) },
      move: { at: [0.735, 0.36], screen: [0.5, 0.4], width: w * 2.3 },
      dusk,
      page: dusk,
    };
  }
  const width = Math.min(w, h * 1.73);
  const whole = { at: [0.5, 0.87], screen: [1 - width / w / 2, 1 - 44 / h], width } as const;
  return {
    whole,
    lab: { at: [0.632, 0.385], screen: [0.6, 0.52], width: Math.min(w * 2.7, h * 4.6) },
    move: { at: [0.725, 0.36], screen: [0.56, 0.46], width: Math.min(w * 1.9, h * 3.3) },
    dusk: whole,
    page: whole,
  };
}

const CAMERA_MOVES: ReadonlyArray<{ from: number; to: number; shot: Shot }> = [
  { from: 0.05, to: 0.24, shot: 'lab' },
  { from: 0.4, to: 0.5, shot: 'move' },
  { from: 0.68, to: 0.77, shot: 'dusk' },
  { from: 0.89, to: 0.98, shot: 'page' },
];

export function mix(a: number, b: number, k: number) {
  return a + (b - a) * k;
}

function mixPoint(a: Point, b: Point, k: number): Point {
  return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
}

/** How far `p` is from `from` to `to`, starting and stopping gently. */
function ease(p: number, from: number, to: number) {
  const k = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return k * k * (3 - 2 * k);
}

function cameraAt(p: number, w: number, h: number): Camera {
  const all = shots(w, h);
  let camera = all.whole;
  for (const { from, to, shot } of CAMERA_MOVES) {
    const k = ease(p, from, to);
    const next = all[shot];
    camera = {
      at: mixPoint(camera.at, next.at, k),
      screen: mixPoint(camera.screen, next.screen, k),
      width: camera.width * (next.width / camera.width) ** k,
    };
  }
  return camera;
}

function stepAt(p: number) {
  return STEP_STARTS.findLastIndex((start) => p >= start);
}

export function frameAt(scrolled: number, w: number, h: number, still: boolean): Frame {
  const step = stepAt(scrolled);
  const p = still ? STILLS[step] : scrolled;
  return {
    step,
    camera: cameraAt(p, w, h),
    left: ease(p, 0.28, 0.33),
    changed: ease(p, 0.31, 0.36),
    travel: ease(p, 0.48, 0.64),
    hour: ease(p, 0.72, 0.8) + ease(p, 0.79, 0.88),
    page: ease(p, 0.89, 0.98),
  };
}

/** A place in the picture, in pixels on the stage. */
export function onStage({ at, screen, width }: Camera, [u, v]: Point, w: number, h: number): Point {
  return [screen[0] * w + (u - at[0]) * width, screen[1] * h + (v - at[1]) * width * (9 / 16)];
}
