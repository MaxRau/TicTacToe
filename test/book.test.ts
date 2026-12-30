import { describe, expect, test } from "bun:test";
import { canonicalize, encodeBook, OpeningBook } from "../src/ai/book.ts";
import { BOOK_DATA } from "../src/ai/book-data.ts";
import { Budget } from "../src/ai/budget.ts";
import { chooseMove } from "../src/ai/choose-move.ts";
import { LEVELS } from "../src/ai/levels.ts";
import { Position } from "../src/ai/position.ts";
import { seededRandom } from "../src/ai/random.ts";
import { CUBE4_SYMMETRIES } from "../src/ai/symmetry.ts";
import { ThreatSearch } from "../src/ai/threats.ts";
import { geometryOf } from "../src/game/board.ts";
import { type GameState, newGame, play } from "../src/game/game.ts";
import { cube, playMatch, randomPositions, winningCells } from "./helpers.ts";

const book = new OpeningBook(BOOK_DATA);

test("all 192 symmetries are distinct and keep every winning line", () => {
  const name = (line: readonly number[]) => line.toSorted((a, b) => a - b).join();
  const { lines } = geometryOf(cube(4));
  const names = new Set(lines.map(name));
  expect(new Set(CUBE4_SYMMETRIES.map((symmetry) => symmetry.join())).size).toBe(192);
  for (const symmetry of CUBE4_SYMMETRIES) {
    for (const line of lines) expect(names).toContain(name(line.map((cell) => symmetry[cell])));
  }
});

test("a stored move is found again from every symmetric position", () => {
  const { key, symmetry } = canonicalize([21, 4], [0, 3]);
  const small = new OpeningBook(encodeBook(new Map([[key, symmetry[42]]])));
  expect(small.size).toBe(1);
  for (const turn of CUBE4_SYMMETRIES) {
    const cells = Array(64).fill(null);
    for (const cell of [21, 4]) cells[turn[cell]] = 0;
    for (const cell of [0, 3]) cells[turn[cell]] = 1;
    // This position has no symmetry of its own, so only one move matches.
    expect(small.lookUp(cells)).toBe(turn[42]);
  }
  expect(small.lookUp(Array(64).fill(null))).toBeNull();
});

test("the book has an answer to every reply to every opening move", () => {
  for (const first of CUBE4_SYMMETRIES.map((symmetry) => symmetry[21])) {
    for (let reply = 0; reply < 64; reply++) {
      if (reply === first) continue;
      const state = play(play(newGame(cube(4)), first), reply);
      expect(book.lookUp(state.cells)).not.toBeNull();
    }
  }
});

describe("perfect wins 4x4x4 when it starts", () => {
  for (const opponent of LEVELS) {
    test(`against ${opponent}`, () => {
      const games = opponent === "perfect" ? 4 : 10;
      for (let seed = 0; seed < games; seed++) {
        const { result } = playMatch(cube(4), ["perfect", opponent], { seed, book });
        expect(result).toMatchObject({ kind: "win", winner: 0 });
      }
    });
  }
});

test("perfect wins 4x4x4 as second player once threats can force it", () => {
  const random = seededRandom(23);
  const threats = new ThreatSearch();
  const move = (state: GameState) =>
    play(state, chooseMove(state, "perfect", { random, limits: { nodes: 100_000 }, book }));
  let converted = 0;
  for (const start of randomPositions(cube(4), 800, 24)) {
    if (start.turn !== 1 || winningCells(start, 1).length > 0) continue;
    const position = new Position(start.geometry, start.cells);
    const budget = new Budget({ nodes: 50_000 });
    if (budget.run(() => threats.find(position, 1, budget)) === null) continue;
    converted++;
    let state = move(start);
    while (state.result.kind === "playing") {
      // Always block, since anything else loses at once.
      const [block] = winningCells(state, 1);
      expect(block).toBeDefined();
      state = move(play(state, block));
    }
    expect(state.result).toMatchObject({ kind: "win", winner: 1 });
  }
  expect(converted).toBeGreaterThan(20);
});
