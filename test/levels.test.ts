import { describe, expect, test } from "bun:test";
import { chooseMove } from "../src/ai/choose-move.ts";
import { LEVELS, levelName } from "../src/ai/levels.ts";
import { seededRandom } from "../src/ai/random.ts";
import { ALL_BOARDS, boardName } from "../src/game/board.ts";
import { type GameState, newGame, type Player, play } from "../src/game/game.ts";
import {
  cube,
  emptyCells,
  flat,
  options,
  playMatch,
  randomPositions,
  winningCells,
} from "./helpers.ts";

const opponent = (state: GameState): Player => (state.turn === 0 ? 1 : 0);

test("the top level is Perfect, except on 5x5x5", () => {
  const names = ALL_BOARDS.map((spec) => LEVELS.map((level) => levelName(level, spec)));
  for (const list of names.slice(0, 5)) expect(list).toEqual(["Easy", "Medium", "Hard", "Perfect"]);
  expect(names[5]).toEqual(["Easy", "Medium", "Hard", "Expert"]);
});

describe("every level plays legal games", () => {
  for (const spec of ALL_BOARDS) {
    for (const level of LEVELS) {
      test(`${level} on ${boardName(spec)}`, () => {
        // Small limits: this checks legality, not strength.
        const limits = { nodes: 2000 };
        expect(playMatch(spec, [level, "easy"], { seed: 1, limits }).result.kind).not.toBe(
          "playing",
        );
        expect(playMatch(spec, ["easy", level], { seed: 2, limits }).result.kind).not.toBe(
          "playing",
        );
      });
    }
  }
});

describe("easy", () => {
  const choices = (seed: number) => {
    const random = seededRandom(seed);
    return Array.from({ length: 50 }, () => chooseMove(newGame(flat(3)), "easy", options(random)));
  };

  test("varies its moves", () => expect(new Set(choices(1)).size).toBe(9));
  test("is repeatable with the same seed", () => expect(choices(7)).toEqual(choices(7)));
});

describe("medium, hard and the top level", () => {
  for (const spec of ALL_BOARDS) {
    for (const level of ["medium", "hard", "perfect"] as const) {
      test(`${level} wins or blocks on ${boardName(spec)}`, () => {
        const random = seededRandom(3);
        let wins = 0;
        let blocks = 0;
        for (const state of tacticalPositions(spec)) {
          const own = winningCells(state, state.turn);
          const threats = winningCells(state, opponent(state));
          const cell = chooseMove(state, level, options(random));
          if (own.length > 0) {
            expect(own).toContain(cell);
            wins++;
          } else {
            expect(threats).toEqual([cell]);
            blocks++;
          }
        }
        expect(wins).toBeGreaterThan(5);
        expect(blocks).toBeGreaterThan(5);
      });
    }
  }
});

/** Positions with an immediate win, or with exactly one immediate threat to answer. */
function tacticalPositions(spec: (typeof ALL_BOARDS)[number]): GameState[] {
  const found: GameState[] = [];
  let wins = 0;
  let blocks = 0;
  for (const state of nearlyWonPositions(spec)) {
    const canWin = winningCells(state, state.turn).length > 0;
    if (canWin && wins < 20) wins++;
    else if (!canWin && blocks < 20 && winningCells(state, opponent(state)).length === 1) blocks++;
    else continue;
    found.push(state);
    if (wins === 20 && blocks === 20) break;
  }
  return found;
}

/** Random positions after giving one side all but one cell of a line. */
function* nearlyWonPositions(spec: (typeof ALL_BOARDS)[number]) {
  const random = seededRandom(11);
  for (let attempt = 0; attempt < 5000; attempt++) {
    let state = newGame(spec);
    const { lines } = state.geometry;
    const line = lines[Math.floor(random() * lines.length)];
    const builder: Player = random() < 0.5 ? 0 : 1;
    let placed = 0;
    const extraTurn = random() < 0.5 ? 1 : 0;
    while (state.result.kind === "playing" && placed < line.length - 1) {
      const others = emptyCells(state).filter((cell) => !line.includes(cell));
      if (others.length === 0) break;
      const cell =
        state.turn === builder ? line[placed++] : others[Math.floor(random() * others.length)];
      state = play(state, cell);
    }
    // Sometimes let the other side move elsewhere, so that the builder is to move.
    if (extraTurn && state.turn !== builder) {
      const others = emptyCells(state).filter((cell) => !line.includes(cell));
      if (others.length > 0) state = play(state, others[Math.floor(random() * others.length)]);
    }
    if (state.result.kind === "playing") yield state;
  }
}

test("hard creates a double threat when one move can", () => {
  const random = seededRandom(5);
  for (const spec of [flat(3), flat(4), cube(3), cube(4)]) {
    let found = 0;
    for (const state of randomPositions(spec, 1500, 21)) {
      if (winningCells(state, 0).length + winningCells(state, 1).length > 0) continue;
      const threatsAfter = (cell: number) => winningCells(play(state, cell), state.turn).length;
      if (!emptyCells(state).some((cell) => threatsAfter(cell) >= 2)) continue;
      found++;
      expect(threatsAfter(chooseMove(state, "hard", options(random)))).toBeGreaterThanOrEqual(2);
      if (found === 25) break;
    }
    expect(found).toBeGreaterThan(5);
  }
});
