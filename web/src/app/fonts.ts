import { Besley, Sofia_Sans_Semi_Condensed } from 'next/font/google';

/** Headlines, times and room codes: a Clarendon, like the headings on a printed timetable. */
export const slabFont = Besley({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-slab',
  display: 'swap',
});

/** Names and controls: drawn for a city's signs, narrow enough for a dense grid. */
export const signFont = Sofia_Sans_Semi_Condensed({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sign',
  display: 'swap',
});
