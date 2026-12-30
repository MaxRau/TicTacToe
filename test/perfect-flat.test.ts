import { describe, expect, test } from "bun:test";
import { chooseMove, PAIRS_5X5 } from "../src/ai/choose-move.ts";
import { LEVELS } from "../src/ai/levels.ts";
import { seededRandom } from "../src/ai/random.ts";
import { geometryOf } from "../src/game/board.ts";
import { type GameState, newGame, type Player, play } from "../src/game/game.ts";
import { emptyCells, flat, options, playMatch, randomPositions } from "./helpers.ts";

const random = seededRandom(13);
const perfect = (state: GameState) => play(state, chooseMove(state, "perfect", options(random)));

/** The winner with best play from here: the player, or null for a draw. */
const solved = new Map<string, Player | null>();
function bestResult(state: GameState): Player | null {
  if (state.result.kind !== "playing") {
    return state.result.kind === "win" ? state.result.winner : null;
  }
  const key = state.cells.map((cell) => cell ?? "-").join("");
  let best = solved.get(key);
  if (best !== undefined) return best;
  const results = emptyCells(state).map((cell) => bestResult(play(state, cell)));
  const other: Player = state.turn === 0 ? 1 : 0;
  best = results.includes(state.turn) ? state.turn : results.includes(null) ? null : other;
  solved.set(key, best);
  return best;
}

test("never loses on 3x3, whatever the opponent plays", () => {
  let games = 0;
  const explore = (state: GameState, side: Player): void => {
    if (state.result.kind !== "playing") {
      games++;
      if (state.result.kind === "win") expect(state.result.winner).toBe(side);
      return;
    }
    if (state.turn === side) explore(perfect(state), side);
    else for (const cell of emptyCells(state)) explore(play(state, cell), side);
  };
  explore(newGame(flat(3)), 0);
  explore(newGame(flat(3)), 1);
  expect(games).toBeGreaterThan(300);
});

test("keeps the best possible result from any position on 3x3 and 4x4", () => {
  const forcedWins = { 3: 0, 4: 0 };
  for (const size of [3, 4] as const) {
    for (const state of randomPositions(flat(size), 400, 14)) {
      // Plain search is only quick enough once some cells are filled.
      if (emptyCells(state).length > 11) continue;
      const best = bestResult(state);
      expect(bestResult(perfect(state))).toBe(best);
      if (best === state.turn) forcedWins[size]++;
    }
  }
  expect(forcedWins[3]).toBeGreaterThan(20);
  expect(forcedWins[4]).toBeGreaterThan(20);
}, 60_000);

test("every 5x5 line contains both cells of its own pair", () => {
  const { lines } = geometryOf(flat(5));
  const owned = lines.map((line) => {
    const pairs = line.map((cell) => PAIRS_5X5[cell]).filter((pair) => pair !== 0);
    return pairs.find((pair, i) => pairs.indexOf(pair) !== i);
  });
  expect(new Set(owned).size).toBe(12);
  expect(owned).not.toContain(undefined);
  // Pairs do not overlap, so answering one never gives up another.
  for (let pair = 1; pair <= 12; pair++) {
    expect(PAIRS_5X5.filter((value) => value === pair)).toHaveLength(2);
  }
});

describe("never loses to any level", () => {
  for (const size of [4, 5] as const) {
    for (const opponent of LEVELS) {
      test(`${opponent} on ${size}x${size}`, () => {
        const games = size === 4 ? 6 : 20;
        for (let seed = 0; seed < games; seed++) {
          const side: Player = seed % 2 === 0 ? 0 : 1;
          const { result } = playMatch(
            flat(size),
            side === 0 ? ["perfect", opponent] : [opponent, "perfect"],
            { seed, limits: { nodes: 5000 } },
          );
          if (result.kind === "win") expect(result.winner).toBe(side);
        }
      }, 60_000);
    }
  }
});

test("answers an empty 4x4 board within 5 seconds", () => {
  const started = performance.now();
  perfect(newGame(flat(4)));
  expect(performance.now() - started).toBeLessThan(5000);
});
