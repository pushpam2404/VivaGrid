import { LAB, mix, onStage, ROOM_301 } from './story';
import type { Frame, Point } from './story';

const WHOLE = ['whole-morning', 'whole-afternoon', 'whole-evening'] as const;
/** The part of the frame that is also rendered close up: Lab 5 and Room 301. */
const CLOSE = { left: 0.52, top: 0.07, right: 0.975, bottom: 0.64 };
/** Half the size of a picture of the report, which has the report's middle at its own middle. */
const REPORT_HALF: Point = [0.012, 0.02];

/** The first screen needs these two; the rest can follow. */
const FIRST = ['whole-morning', 'close-before'] as const;
const REST = [
  'report-blue-morning',
  'report-blue-morning-shadow',
  'report-yellow-morning',
  'report-yellow-morning-shadow',
  'close-after',
  'whole-afternoon',
  'whole-evening',
  'report-yellow-evening',
  'report-yellow-evening-shadow',
] as const;
type PictureName = (typeof FIRST | typeof REST)[number];

async function load(name: PictureName, size: 'small' | 'large') {
  const folder = name.startsWith('report') ? 'report' : size;
  const response = await fetch(`/department/${folder}/${name}.avif`);
  return createImageBitmap(await response.blob());
}

function contextOf(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('This browser has no 2D canvas.');
  }
  return context;
}

/** Resolves once the first words are on screen, so getting ready for the scroll never holds them up. */
function firstPaint() {
  return new Promise<void>((resolve) => {
    new PerformanceObserver((_, observer) => {
      observer.disconnect();
      resolve();
    }).observe({ type: 'paint', buffered: true });
  });
}

/**
 * Draws every picture once, and every way the story draws them: shrunk or enlarged, with an edge in view or
 * not, solid or fading. The graphics card prepares each of these on first use, which would otherwise freeze
 * the scroll for 100 ms or more at a time.
 */
function rehearse(pictures: Iterable<ImageBitmap>, stage: CanvasRenderingContext2D) {
  const side = 512;
  const backstage = document.createElement('canvas');
  backstage.width = side;
  backstage.height = side;
  const context = contextOf(backstage);
  context.imageSmoothingQuality = 'high';
  for (const picture of pictures) {
    context.drawImage(picture, 0, 0, side / 2, side / 2);
    for (const zoom of [0.9, 1.5]) {
      for (const start of [-1.5, side / 2 + 0.5]) {
        for (const blend of ['source-over', 'lighter'] as const) {
          for (const alpha of [1, 0.5]) {
            context.globalCompositeOperation = blend;
            context.globalAlpha = alpha;
            context.drawImage(picture, start, start, picture.width * zoom, picture.height * zoom);
          }
        }
      }
    }
  }
  // A browser skips drawing what nobody uses, so one invisible pixel of it goes on the real canvas.
  stage.globalAlpha = 0.004;
  stage.drawImage(backstage, 0, 0, 1, 1, 0, 0, 1, 1);
}

/** Draws the department on a canvas. Calls `onLoad` for each picture that is ready, and `onReady` after the last. */
export function createPainter(canvas: HTMLCanvasElement, onLoad: () => void, onReady: () => void) {
  const context = contextOf(canvas);
  const pictures = new Map<PictureName, ImageBitmap>();
  let stopped = false;

  async function loadAll() {
    const size = window.innerWidth * window.devicePixelRatio > 1700 ? 'large' : 'small';
    const add = async (name: PictureName) => {
      const picture = await load(name, size);
      if (stopped) {
        picture.close();
        return;
      }
      pictures.set(name, picture);
      onLoad();
    };
    await Promise.all(FIRST.map(add));
    await Promise.all(REST.map(add));
    await firstPaint();
    if (!stopped) {
      rehearse(pictures.values(), context);
      onReady();
    }
  }
  void loadAll();

  function paint(frame: Frame, w: number, h: number) {
    const { camera, hour, left, changed, travel, page } = frame;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const [width, height] = [Math.round(w * ratio), Math.round(h * ratio)];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const place = (point: Point) => {
      const [x, y] = onStage(camera, point, w, h);
      return [x * ratio, y * ratio] as const;
    };

    function draw(name: PictureName, from: Point, to: Point, alpha: number) {
      const picture = pictures.get(name);
      if (!picture || alpha <= 0) {
        return;
      }
      const [x, y] = place(from);
      const [right, bottom] = place(to);
      context.globalAlpha = alpha;
      context.drawImage(picture, x, y, right - x, bottom - y);
    }

    /** Adding the two halves of a fade up keeps solid things solid; laying one over the other would not. */
    function fade(a: PictureName, b: PictureName, from: Point, to: Point, k: number) {
      draw(a, from, to, 1 - k);
      context.globalCompositeOperation = 'lighter';
      draw(b, from, to, k);
      context.globalCompositeOperation = 'source-over';
    }

    context.imageSmoothingQuality = 'high';
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    const early = Math.min(1, Math.floor(hour));
    fade(WHOLE[early], WHOLE[early + 1], [0, 0], [1, 1], hour - early);

    // The whole pictures already show Lab 5 after Nair has left.
    const ready = pictures.has('whole-morning') && pictures.has('close-before');
    if (hour === 0 && ready && (left < 1 || pictures.has('close-after'))) {
      const [from, to]: [Point, Point] = [
        [CLOSE.left, CLOSE.top],
        [CLOSE.right, CLOSE.bottom],
      ];
      const [x, y] = place(from).map(Math.ceil);
      const [right, bottom] = place(to).map(Math.floor);
      context.save();
      context.beginPath();
      context.rect(x, y, right - x, bottom - y);
      context.clip();
      context.clearRect(x, y, right - x, bottom - y);
      fade('close-before', 'close-after', from, to, left);
      context.restore();
    }

    if (page > 0) {
      return;
    }
    const lift = Math.sin(Math.PI * travel) ** 0.8;
    const ground: Point = [mix(LAB[0], ROOM_301[0], travel), mix(LAB[1], ROOM_301[1], travel)];
    const dark = hour / 2;
    drawReport('-shadow', [ground[0] + lift * 0.02, ground[1] + lift * 0.035], 1 + lift, 1 - lift * 0.7);
    drawReport('', [ground[0], ground[1] - lift * 0.11], 1 + lift * 2.6, 1);

    function drawReport(kind: '' | '-shadow', middle: Point, size: number, alpha: number) {
      const half = [REPORT_HALF[0] * size, REPORT_HALF[1] * size];
      const from: Point = [middle[0] - half[0], middle[1] - half[1]];
      const to: Point = [middle[0] + half[0], middle[1] + half[1]];
      draw(`report-blue-morning${kind}`, from, to, (1 - changed) * alpha);
      draw(`report-yellow-morning${kind}`, from, to, changed * (kind ? (1 - dark) * alpha : 1));
      draw(`report-yellow-evening${kind}`, from, to, dark * alpha);
    }
  }

  function stop() {
    stopped = true;
    for (const picture of pictures.values()) {
      picture.close();
    }
  }

  return { paint, stop };
}
