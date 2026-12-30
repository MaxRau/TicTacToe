import type { OpeningBook } from "../src/ai/book.ts";
import { chooseMove } from "../src/ai/choose-move.ts";
import type { Level } from "../src/ai/levels.ts";
import { Position } from "../src/ai/position.ts";
import { pick, type Random, seededRandom } from "../src/ai/random.ts";
import type { BoardSpec } from "../src/game/board.ts";
import { type GameState, isLegal, newGame, type Player, play } from "../src/game/game.ts";

export const flat = (size: 3 | 4 | 5): BoardSpec => ({ dimensions: 2, size });
export const cube = (size: 3 | 4 | 5): BoardSpec => ({ dimensions: 3, size });

/** Search limits counted in positions, so tests do not depend on machine speed. */
export const LIMITS = { nodes: 20_000 };

export interface MatchOptions {
  readonly seed: number;
  readonly book?: OpeningBook;
  readonly limits?: { nodes: number };
}

/** Plays one game and fails if any move is illegal. */
export function playMatch(spec: BoardSpec, levels: [Level, Level], options: MatchOptions) {
  const random = seededRandom(options.seed);
  const { book, limits = LIMITS } = options;
  let state = newGame(spec);
  while (state.result.kind === "playing") {
    const cell = chooseMove(state, levels[state.turn], { random, limits, book });
    if (!isLegal(state, cell)) throw new Error(`Illegal move ${cell} by ${levels[state.turn]}`);
    state = play(state, cell);
  }
  return state;
}

/** Plays a series, taking turns to start. Returns the results for `level`. */
export function playSeries(spec: BoardSpec, level: Level, opponent: Level, games: number) {
  const score = { wins: 0, draws: 0, losses: 0 };
  for (let game = 0; game < games; game++) {
    const side: Player = game % 2 === 0 ? 0 : 1;
    const { result } = playMatch(spec, side === 0 ? [level, opponent] : [opponent, level], {
      seed: 1000 + game,
    });
    if (result.kind === "win") score[result.winner === side ? "wins" : "losses"]++;
    else score.draws++;
  }
  return score;
}

/** Random unfinished positions, for checking rules that every position must meet. */
export function* randomPositions(spec: BoardSpec, count: number, seed: number) {
  const random = seededRandom(seed);
  while (count > 0) {
    let state = newGame(spec);
    const length = Math.floor(random() * state.geometry.cellCount);
    for (let i = 0; i < length && state.result.kind === "playing"; i++) {
      state = play(state, pick(emptyCells(state), random));
    }
    if (state.result.kind !== "playing") continue;
    count--;
    yield state;
  }
}

export function emptyCells(state: GameState): number[] {
  return state.cells.flatMap((cell, i) => (cell === null ? [i] : []));
}

export function winningCells(state: GameState, player: Player): number[] {
  return new Position(state.geometry, state.cells).winningCells(player);
}

export function options(random: Random) {
  return { random, limits: LIMITS };
}
