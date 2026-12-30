import { expect, test } from "bun:test";
import { Budget } from "../src/ai/budget.ts";
import { Position } from "../src/ai/position.ts";
import { Search, WIN } from "../src/ai/search.ts";
import { type GameState, newGame, play } from "../src/game/game.ts";
import { cube, emptyCells, flat, randomPositions } from "./helpers.ts";

/** Plain minimax using only the game rules: 0 for a draw, WIN - n for a win in n moves. */
function minimax(state: GameState): number {
  if (state.result.kind === "win") return -WIN;
  if (state.result.kind === "draw") return 0;
  let best = -Infinity;
  for (const cell of emptyCells(state)) {
    const score = 0 - minimax(play(state, cell));
    best = Math.max(best, score > 0 ? score - 1 : score < 0 ? score + 1 : 0);
  }
  return best;
}

test("agrees with plain minimax on late positions", () => {
  const seen = { win: 0, draw: 0, loss: 0 };
  for (const spec of [flat(3), flat(4), flat(5), cube(3)]) {
    for (const state of randomPositions(spec, 300, 4)) {
      const empty = emptyCells(state).length;
      if (empty > 7) continue;
      const position = new Position(state.geometry, state.cells);
      // Adding 0 turns -0 into 0.
      const score = new Search(position, new Budget(), false).score(state.turn, empty) + 0;
      expect(score).toBe(minimax(state));
      seen[score > 0 ? "win" : score < 0 ? "loss" : "draw"]++;
    }
  }
  expect(seen.win).toBeGreaterThan(20);
  expect(seen.draw).toBeGreaterThan(20);
  expect(seen.loss).toBeGreaterThan(20);
});

test("agrees at every depth limit, reusing one cache", () => {
  for (const state of randomPositions(cube(3), 60, 8)) {
    const position = new Position(state.geometry, state.cells);
    const shared = new Search(position, new Budget(), false);
    for (let depth = 1; depth <= 4; depth++) {
      const fresh = new Search(position, new Budget(), false);
      expect(shared.score(state.turn, depth)).toBe(fresh.score(state.turn, depth));
    }
  }
});

test("leaves the position unchanged when the budget runs out", () => {
  const state = [21, 0, 22, 5].reduce(play, newGame(cube(4)));
  const position = new Position(state.geometry, state.cells);
  const before = [...position.cells];
  const budget = new Budget({ nodes: 500 });
  const search = new Search(position, budget, true);
  expect(budget.run(() => search.score(state.turn, 20))).toBeNull();
  expect([...position.cells]).toEqual(before);
  expect(position.lineState).toEqual(new Position(state.geometry, state.cells).lineState);
});
