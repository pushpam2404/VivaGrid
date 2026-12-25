/** Moves copies of blocks over the board while the real ones wait in their new place. */

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface SeenBlock {
  node: HTMLElement;
  box: Box;
  /** Slot, room and examiners, or "waiting" beside the board. */
  place: string;
}

export interface BoardPicture {
  blocks: Map<string, SeenBlock>;
  tabs: Map<string, Box>;
}

const LIFT_MS = 180;
const TRAVEL_MS = 520;
const SETTLE_MS = 200;
const TOTAL_MS = LIFT_MS + TRAVEL_MS + SETTLE_MS;
const STAGGER_MS = 70;
const MAX_STAGGER_MS = 420;
const LIFT_PX = 14;

export function pictureBoard(area: HTMLElement): BoardPicture {
  const origin = area.getBoundingClientRect();
  function boxOf(node: HTMLElement): Box {
    const rect = node.getBoundingClientRect();
    return {
      left: rect.left - origin.left,
      top: rect.top - origin.top,
      width: rect.width,
      height: rect.height,
    };
  }

  const blocks = new Map<string, SeenBlock>();
  for (const node of area.querySelectorAll<HTMLElement>('[data-block]')) {
    const box = boxOf(node);
    if (box.width > 0) {
      blocks.set(node.dataset.block ?? '', { node, box, place: node.dataset.place ?? '' });
    }
  }
  const tabs = new Map<string, Box>();
  for (const node of area.querySelectorAll<HTMLElement>('[data-tab]')) {
    tabs.set(node.dataset.tab ?? '', boxOf(node));
  }
  return { blocks, tabs };
}

interface Flight {
  source: SeenBlock;
  from: Box;
  to: Box;
  /** The real block to hide until the copy lands. Missing when it leaves this board. */
  landing?: HTMLElement;
  fade?: 'in' | 'out';
}

function planFlights(
  before: BoardPicture,
  after: BoardPicture,
  dayBefore: ReadonlyMap<string, string>,
  dayAfter: ReadonlyMap<string, string>,
): Array<Flight> {
  const flights: Array<Flight> = [];
  for (const [id, now] of after.blocks) {
    const was = before.blocks.get(id);
    const waitedOutOfSight = !was && now.place === 'waiting' && !dayBefore.has(id);
    if (was?.place === now.place || waitedOutOfSight) {
      continue;
    }
    const cameFrom = was?.box ?? before.tabs.get(dayBefore.get(id) ?? '');
    flights.push({
      source: now,
      from: cameFrom ?? now.box,
      to: now.box,
      landing: now.node,
      fade: was ? undefined : 'in',
    });
  }
  for (const [id, was] of before.blocks) {
    if (!after.blocks.has(id)) {
      const goesTo = after.tabs.get(dayAfter.get(id) ?? '');
      flights.push({ source: was, from: was.box, to: goesTo ?? was.box, fade: 'out' });
    }
  }
  return flights.sort((a, b) => a.from.top - b.from.top);
}

function fly({ source, from, to, landing, fade }: Flight, layer: HTMLElement, delay: number) {
  const copy = document.createElement('div');
  copy.append(source.node.cloneNode(true));
  const { width, height } = source.box;
  copy.inert = true;
  Object.assign(copy.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: `${width}px`,
    height: `${height}px`,
  });
  layer.append(copy);
  if (landing) {
    landing.dataset.travelling = '';
  }

  const start = `translate(${from.left}px, ${from.top}px)`;
  const end = `translate(${to.left}px, ${to.top}px)`;
  const lifted = LIFT_MS / TOTAL_MS;
  const arrived = (LIFT_MS + TRAVEL_MS) / TOTAL_MS;
  const timing: KeyframeAnimationOptions = { duration: TOTAL_MS, delay, fill: 'both' };

  const animations = [
    copy.animate(
      [
        { transform: start, opacity: fade === 'in' ? 0 : 1 },
        { transform: start, opacity: 1, offset: lifted, easing: 'cubic-bezier(0.65, 0, 0.2, 1)' },
        { transform: end, opacity: fade === 'out' ? 0 : 1, offset: arrived },
        { transform: end, opacity: fade === 'out' ? 0 : 1 },
      ],
      timing,
    ),
  ];
  const body = copy.querySelector('[data-block-body]');
  if (body) {
    const up = `translate(-${LIFT_PX}px, -${LIFT_PX}px)`;
    animations.push(
      body.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          { transform: up, offset: lifted },
          { transform: up, offset: arrived, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
          { transform: 'none' },
        ],
        timing,
      ),
    );
  }

  function land() {
    for (const animation of animations) {
      animation.cancel();
    }
    copy.remove();
    delete landing?.dataset.travelling;
  }
  animations[0].addEventListener('finish', land);
  return land;
}

/** People still waiting close up, or make room, when someone leaves or joins them. */
function slideQueue(before: BoardPicture, after: BoardPicture): Array<() => void> {
  return [...after.blocks].flatMap(([id, now]) => {
    const was = before.blocks.get(id);
    const item = now.node.closest('li');
    if (!item || was?.place !== 'waiting' || now.place !== 'waiting') {
      return [];
    }
    const distance = was.box.top - now.box.top;
    if (Math.abs(distance) < 1) {
      return [];
    }
    const slide = item.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: 'none' }],
      {
        duration: TRAVEL_MS,
        delay: LIFT_MS,
        easing: 'cubic-bezier(0.65, 0, 0.2, 1)',
        fill: 'backwards',
      },
    );
    return [() => slide.cancel()];
  });
}

/** Starts every flight and returns a function that ends them all at once. */
export function travel(
  layer: HTMLElement,
  before: BoardPicture,
  after: BoardPicture,
  dayBefore: ReadonlyMap<string, string>,
  dayAfter: ReadonlyMap<string, string>,
): () => void {
  const landings = planFlights(before, after, dayBefore, dayAfter).map((flight, index) =>
    fly(flight, layer, Math.min(index * STAGGER_MS, MAX_STAGGER_MS)),
  );
  landings.push(...slideQueue(before, after));
  return () => {
    for (const land of landings) {
      land();
    }
  };
}
