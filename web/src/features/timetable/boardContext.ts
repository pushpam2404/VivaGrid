import { createContext, useContext } from 'react';

interface Board {
  /** The timetable on the board. */
  number: number;
  /** "everyone", or one person or room such as "examiner:3". */
  highlight: string;
  onHighlight: (value: string) => void;
}

/** What the panel beside the board may read and point at. Null when there is no board. */
export const BoardContext = createContext<Board | null>(null);

export const useBoard = () => useContext(BoardContext);
