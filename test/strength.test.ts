import { describe, expect, test } from "bun:test";
import { chooseMove } from "../src/ai/choose-move.ts";
import { seededRandom } from "../src/ai/random.ts";
import { ALL_BOARDS, boardName } from "../src/game/board.ts";
import { type GameState, newGame, play } from "../src/game/game.ts";
import { emptyCells, flat, options, playSeries } from "./helpers.ts";

describe("hard beats medium", () => {
  for (const spec of ALL_BOARDS) {
    const games = spec.dimensions === 2 ? 40 : 10;
    test(`on ${boardName(spec)}`, () => {
      const { wins, losses } = playSeries(spec, "hard", "medium", games);
      expect(wins).toBeGreaterThan(losses);
    }, 60_000);
  }
});

test("a person can beat hard on 3x3", () => {
  // Looks for any line of play that wins against Hard's replies.
  const random = seededRandom(9);
  const canWin = (state: GameState): boolean => {
    if (state.result.kind !== "playing") {
      return state.result.kind === "win" && state.result.winner === 0;
    }
    if (state.turn === 1) return canWin(play(state, chooseMove(state, "hard", options(random))));
    return emptyCells(state).some((cell) => canWin(play(state, cell)));
  };
  expect(canWin(newGame(flat(3)))).toBe(true);
});
