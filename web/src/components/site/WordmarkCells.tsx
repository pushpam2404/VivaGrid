import { BoardField } from '@/components/board/BoardField';
import styles from './site.module.css';

const GLYPHS: Record<string, Array<string>> = {
  V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  i: ['1', '0', '1', '1', '1', '1', '1'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  a: ['0000', '0000', '0110', '0001', '0111', '1001', '0111'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  r: ['000', '000', '101', '110', '100', '100', '100'],
  d: ['0001', '0001', '0111', '1001', '1001', '1001', '0111'],
};

const WORD = ['V', 'i', 'v', 'a', 'G', 'r', 'i', 'd'];
/** The dot of the second "i" is the one booking that moved. */
const MOVED = { row: 0, letter: 6 };

const ROWS = Array.from({ length: 7 }, (_, row) =>
  WORD.map((char, letter) => {
    const on = row === MOVED.row && letter === MOVED.letter ? '*' : '#';
    return GLYPHS[char][row].replaceAll('1', on).replaceAll('0', '.');
  }).join('.'),
);

export function WordmarkCells() {
  return (
    <div className={styles.wordmarkBoard}>
      <span className="sr-only">VivaGrid</span>
      <BoardField rows={ROWS} />
    </div>
  );
}
