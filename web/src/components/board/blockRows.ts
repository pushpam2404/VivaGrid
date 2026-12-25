/** One made-up day, for the pages that have no round of their own to draw. */
export const EXAMPLE_DAY = ['#..##', '#.###', '.##.#', '#..#.', '##.*.', '..##.', '#.#.#'];

/** Lays marks out as board rows, filling each column downwards. */
export function blockRows(marks: ReadonlyArray<string>, height = 4): Array<string> {
  return Array.from({ length: height }, (_, row) =>
    marks.filter((_mark, index) => index % height === row).join(''),
  );
}
