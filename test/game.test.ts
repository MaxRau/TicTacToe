import { describe, expect, test } from "bun:test";
import { ALL_BOARDS, type BoardSpec, toCell } from "../src/game/board.ts";
import { type GameState, newGame, play } from "../src/game/game.ts";

const FLAT_3: BoardSpec = { dimensions: 2, size: 3 };
const FLAT_4: BoardSpec = { dimensions: 2, size: 4 };
const CUBE_3: BoardSpec = { dimensions: 3, size: 3 };
const CUBE_4: BoardSpec = { dimensions: 3, size: 4 };

const playAll = (spec: BoardSpec, moves: number[]): GameState => moves.reduce(play, newGame(spec));

/** Gives the first player these cells, with harmless moves by the second in between. */
function fillLine(spec: BoardSpec, line: readonly number[]): GameState {
  let state = newGame(spec);
  const others = state.cells.flatMap((_, cell) => (line.includes(cell) ? [] : [cell]));
  line.forEach((cell, i) => {
    state = play(state, cell);
    // Spread out, so that the second player never completes a line.
    if (i < line.length - 1) state = play(state, others[i * 2 + (i > 1 ? 1 : 0)]);
  });
  return state;
}

describe("moves", () => {
  test("every board starts empty and in progress", () => {
    for (const spec of ALL_BOARDS) {
      const state = newGame(spec);
      expect(state.cells).toHaveLength(spec.size ** spec.dimensions);
      expect(state.cells.every((cell) => cell === null)).toBe(true);
      expect(state.turn).toBe(0);
      expect(state.result.kind).toBe("playing");
    }
  });

  test("players take turns", () => {
    const state = playAll(FLAT_3, [4, 0]);
    expect(state.cells[4]).toBe(0);
    expect(state.cells[0]).toBe(1);
    expect(state.turn).toBe(0);
  });

  test("an occupied cell is rejected and changes nothing", () => {
    const state = playAll(FLAT_3, [4]);
    expect(play(state, 4)).toBe(state);
  });

  test("cells outside the board are rejected", () => {
    const state = newGame(FLAT_3);
    expect(play(state, 9)).toBe(state);
    expect(play(state, -1)).toBe(state);
  });

  test("a finished game accepts no moves", () => {
    const state = playAll(FLAT_3, [0, 3, 1, 4, 2]);
    expect(state.result.kind).toBe("win");
    expect(play(state, 8)).toBe(state);
  });

  test("the centre of a cube is playable", () => {
    const centre = toCell(CUBE_3, { column: 1, row: 1, layer: 1 });
    expect(play(newGame(CUBE_3), centre).cells[centre]).toBe(0);
  });
});

describe("results", () => {
  test("filling any winning line on any board wins and reports it", () => {
    for (const spec of ALL_BOARDS) {
      for (const line of newGame(spec).geometry.lines) {
        const { result } = fillLine(spec, line);
        expect(result.kind).toBe("win");
        if (result.kind !== "win") continue;
        expect(result.winner).toBe(0);
        expect(result.lines).toContainEqual([...line]);
      }
    }
  });

  test("a corner-to-corner diagonal wins on 4x4x4", () => {
    const diagonal = [0, 1, 2, 3].map((i) => toCell(CUBE_4, { column: i, row: i, layer: i }));
    expect(fillLine(CUBE_4, diagonal).result).toMatchObject({ kind: "win", winner: 0 });
  });

  test("three in a row does not win on 4x4", () => {
    expect(playAll(FLAT_4, [0, 3, 1, 8, 2]).result.kind).toBe("playing");
  });

  test("the second player can win", () => {
    expect(playAll(FLAT_3, [0, 3, 1, 4, 8, 5]).result).toMatchObject({ kind: "win", winner: 1 });
  });

  test("one move can complete a row and a diagonal", () => {
    const { result } = playAll(FLAT_3, [1, 3, 2, 5, 4, 7, 8, 6, 0]);
    expect(result).toEqual({
      kind: "win",
      winner: 0,
      lines: expect.arrayContaining([
        [0, 1, 2],
        [0, 4, 8],
      ]),
    });
  });

  test("a full board without a line is a draw", () => {
    expect(playAll(FLAT_3, [0, 1, 2, 4, 3, 5, 7, 6, 8]).result).toEqual({ kind: "draw" });
  });

  test("a win on the last cell is a win, not a draw", () => {
    const state = playAll(FLAT_3, [1, 3, 2, 5, 4, 7, 8, 6]);
    expect(state.result.kind).toBe("playing");
    expect(play(state, 0).result.kind).toBe("win");
  });
});
