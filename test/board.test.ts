import { expect, test } from "bun:test";
import { ALL_BOARDS, boardName, geometryOf, toCell, toCoordinates } from "../src/game/board.ts";

test("every board has the expected cells and winning lines", () => {
  const counts = ALL_BOARDS.map((spec) => {
    const { cellCount, lines } = geometryOf(spec);
    return [boardName(spec), cellCount, lines.length];
  });
  expect(counts).toEqual([
    ["3×3", 9, 8],
    ["4×4", 16, 10],
    ["5×5", 25, 12],
    ["3×3×3", 27, 49],
    ["4×4×4", 64, 76],
    ["5×5×5", 125, 109],
  ]);
});

test("lines are distinct, full length and without repeated cells", () => {
  for (const spec of ALL_BOARDS) {
    const { lines } = geometryOf(spec);
    expect(new Set(lines.map((line) => line.toSorted((a, b) => a - b).join())).size).toBe(
      lines.length,
    );
    for (const line of lines) expect(new Set(line).size).toBe(spec.size);
  }
});

test("coordinates and cells convert both ways", () => {
  for (const spec of ALL_BOARDS) {
    for (let cell = 0; cell < geometryOf(spec).cellCount; cell++) {
      expect(toCell(spec, toCoordinates(spec, cell))).toBe(cell);
    }
  }
});
