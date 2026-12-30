import { expect, test } from "bun:test";
import { Budget } from "../src/ai/budget.ts";
import { Position } from "../src/ai/position.ts";
import { ThreatSearch } from "../src/ai/threats.ts";
import { type GameState, play } from "../src/game/game.ts";
import { cube, emptyCells, flat, randomPositions, winningCells } from "./helpers.ts";

const threats = new ThreatSearch();

function find(state: GameState): number | null {
  const position = new Position(state.geometry, state.cells);
  return threats.find(position, state.turn, new Budget({ nodes: 500_000 }));
}

/** Follows the found moves against every reply, using only the game rules. */
function alwaysWins(state: GameState): boolean {
  const move = find(state);
  if (move === null) return false;
  const after = play(state, move);
  if (after.result.kind === "win") return true;
  // A reply that ignores the threat loses at once, so only blocks matter.
  const wins = winningCells(after, state.turn);
  if (wins.length === 0) return false;
  if (winningCells(after, after.turn).length > 0) return false;
  return wins.every((block) => {
    const reply = play(after, block);
    return winningCells(reply, state.turn).length > 0 || alwaysWins(reply);
  });
}

test("every sequence found wins against all replies", () => {
  let long = 0;
  for (const spec of [flat(4), flat(5), cube(3), cube(4), cube(5)]) {
    for (const state of randomPositions(spec, 150, 31)) {
      if (find(state) === null) continue;
      if (winningCells(state, state.turn).length === 0) long++;
      expect(alwaysWins(state)).toBe(true);
    }
  }
  expect(long).toBeGreaterThan(40);
});

test("finds a win whenever threats alone can force one", () => {
  // Checks against a direct search that has no cache or depth limit.
  const canForce = (state: GameState): boolean => {
    if (winningCells(state, state.turn).length > 0) return true;
    const dangers = winningCells(state, state.turn === 0 ? 1 : 0);
    if (dangers.length > 1) return false;
    return (dangers.length === 1 ? dangers : emptyCells(state)).some((cell) => {
      const after = play(state, cell);
      const wins = winningCells(after, state.turn);
      return wins.length > 1 || (wins.length === 1 && canForce(play(after, wins[0])));
    });
  };
  let without = 0;
  for (const spec of [flat(4), cube(3)]) {
    for (const state of randomPositions(spec, 150, 32)) {
      const expected = canForce(state);
      expect(find(state) !== null).toBe(expected);
      if (!expected) without++;
    }
  }
  expect(without).toBeGreaterThan(20);
});
