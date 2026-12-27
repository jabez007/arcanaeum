/** Stones 1 to 15 from left to right and top to bottom. The gap is 0. */
export type Board = readonly number[];

const solved: Board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
/** The last two stones are exchanged, which no number of slides can undo. */
export const start: Board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0];

/**
 * Slides a stone into the gap beside it, or returns undefined when the stone is boxed in.
 *
 * Every slide exchanges the gap with one stone and moves the gap one square. The gap needs an
 * even number of slides to return to its corner, so it leaves an even number of exchanges
 * behind. Putting 14 and 15 right takes one exchange, which is odd.
 */
export function slide(board: Board, stone: number): Board | undefined {
  const from = board.indexOf(stone);
  const gap = board.indexOf(0);
  const rows = Math.abs(Math.floor(from / 4) - Math.floor(gap / 4));
  const columns = Math.abs((from % 4) - (gap % 4));
  if (rows + columns !== 1) return undefined;
  const next = [...board];
  next[gap] = stone;
  next[from] = 0;
  return next;
}

export function misplaced(board: Board) {
  return solved.filter((stone, square) => stone && board[square] !== stone).length;
}

/** Reads a saved board. Visitors edit this text by hand, so anything may turn up. */
export function parseBoard(text: string): Board | undefined {
  try {
    const saved: unknown = JSON.parse(text);
    const complete =
      Array.isArray(saved) &&
      saved.length === solved.length &&
      solved.every((stone) => saved.includes(stone));
    return complete ? saved : undefined;
  } catch {
    return undefined;
  }
}
