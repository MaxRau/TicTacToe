import { canonicalize, OpeningBook } from "../../src/ai/book.ts";
import { BOOK_DATA } from "../../src/ai/book-data.ts";
import { chooseMove } from "../../src/ai/choose-move.ts";
import { Position } from "../../src/ai/position.ts";
import { type GameState, newGame, play } from "../../src/game/game.ts";

declare const self: Worker;

export interface VerifyResult {
  /** Distinct positions in which the first player had to find a move. */
  readonly positions: number;
  /** A game that the first player did not win, if there is one. */
  readonly failure: readonly number[] | null;
}

/** Far less than the browser manages in the time it has for one move. */
const LIMITS = { nodes: 40_000 };
const book = new OpeningBook(BOOK_DATA);

self.onmessage = ({ data: opening }: MessageEvent<number[]>) => {
  const seen = new Set<number>();
  const start = opening.reduce(play, newGame({ dimensions: 3, size: 4 }));
  const failure = findFailure(start, seen);
  self.postMessage({ positions: seen.size, failure } satisfies VerifyResult);
};

/** Plays the game's own moves for the first player against every possible reply. */
function findFailure(state: GameState, seen: Set<number>): readonly number[] | null {
  const stones = (player: 0 | 1) => state.moves.filter((_, i) => i % 2 === player);
  const { key } = canonicalize(stones(0), stones(1));
  if (seen.has(key)) return null;
  seen.add(key);

  const move = chooseMove(state, "perfect", { random: () => 0, limits: LIMITS, book });
  const after = play(state, move);
  if (after === state) return state.moves;
  if (after.result.kind === "win") return null;
  if (after.result.kind === "draw") return after.moves;

  const position = new Position(after.geometry, after.cells);
  const wins = position.winningCells(0);
  for (const reply of position.emptyCells()) {
    const next = play(after, reply);
    if (next.result.kind !== "playing") return next.moves;
    // When a threat is not blocked, the first player simply completes the line.
    if (wins.some((cell) => cell !== reply)) continue;
    const failure = findFailure(next, seen);
    if (failure) return failure;
  }
  return null;
}
