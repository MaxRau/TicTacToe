import { expect, test } from "bun:test";
import { chooseMove } from "../src/ai/choose-move.ts";
import { seededRandom } from "../src/ai/random.ts";
import { type GameState, newGame, play } from "../src/game/game.ts";
import { cube, emptyCells, options, randomPositions, winningCells } from "./helpers.ts";

const random = seededRandom(17);
const perfect = (state: GameState) => play(state, chooseMove(state, "perfect", options(random)));

test("wins on 3x3x3 against every reply when it starts", () => {
  let games = 0;
  const explore = (state: GameState): void => {
    if (state.result.kind !== "playing") {
      games++;
      expect(state.result).toMatchObject({ kind: "win", winner: 0 });
      return;
    }
    if (state.turn === 0) explore(perfect(state));
    else for (const cell of emptyCells(state)) explore(play(state, cell));
  };
  explore(newGame(cube(3)));
  expect(games).toBeGreaterThan(100);
}, 60_000);

/** Whether the player to move can force a win within this many moves, by plain search. */
function winsWithin(state: GameState, moves: number): boolean {
  if (moves <= 0) return false;
  const wins = winningCells(state, state.turn);
  if (wins.length > 0) return true;
  return moves >= 3 && replies(state).some((cell) => losesWithin(play(state, cell), moves - 1));
}

function losesWithin(state: GameState, moves: number): boolean {
  if (state.result.kind !== "playing") return false;
  if (winningCells(state, state.turn).length > 0) return false;
  return replies(state).every((cell) => winsWithin(play(state, cell), moves - 1));
}

/** Every other move loses at once when there is a threat to answer. */
function replies(state: GameState): number[] {
  const threats = winningCells(state, state.turn === 0 ? 1 : 0);
  return threats.length > 0 ? threats : emptyCells(state);
}

test("delays a lost 3x3x3 game as long as possible, and wins as fast as possible", () => {
  let lost = 0;
  let won = 0;
  for (const state of randomPositions(cube(3), 400, 18)) {
    if (emptyCells(state).length < 12) continue;
    const after = perfect(state);
    for (let moves = 2; moves <= 5; moves++) {
      if (losesWithin(state, moves)) {
        lost++;
        // The opponent may not win any sooner than the position requires.
        if (moves > 2) expect(winsWithin(after, moves - 2)).toBe(false);
        break;
      }
      if (winsWithin(state, moves)) {
        won++;
        expect(after.result.kind === "win" || losesWithin(after, moves - 1)).toBe(true);
        break;
      }
    }
  }
  expect(lost).toBeGreaterThan(10);
  expect(won).toBeGreaterThan(20);
}, 60_000);
