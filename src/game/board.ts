/** Board geometry: cells, coordinates and winning lines, for squares and cubes. */

export type Dimensions = 2 | 3;
export type Size = 3 | 4 | 5;

export interface BoardSpec {
  readonly dimensions: Dimensions;
  readonly size: Size;
}

export interface Coordinates {
  readonly column: number;
  readonly row: number;
  readonly layer: number;
}

export interface Geometry {
  readonly spec: BoardSpec;
  readonly cellCount: number;
  /** Every winning line, as the cells it covers. */
  readonly lines: readonly (readonly number[])[];
  /** For each cell, the indexes of the lines through it. */
  readonly linesByCell: readonly (readonly number[])[];
}

export const ALL_BOARDS: readonly BoardSpec[] = ([2, 3] as const).flatMap((dimensions) =>
  ([3, 4, 5] as const).map((size) => ({ dimensions, size })),
);

export function boardName({ dimensions, size }: BoardSpec): string {
  return Array(dimensions).fill(size).join("×");
}

export function toCell(spec: BoardSpec, { column, row, layer }: Coordinates): number {
  return column + row * spec.size + layer * spec.size ** 2;
}

export function toCoordinates({ size }: BoardSpec, cell: number): Coordinates {
  return {
    column: cell % size,
    row: Math.floor(cell / size) % size,
    layer: Math.floor(cell / size ** 2),
  };
}

const cache = new Map<string, Geometry>();

export function geometryOf(spec: BoardSpec): Geometry {
  const key = boardName(spec);
  let geometry = cache.get(key);
  if (!geometry) {
    geometry = buildGeometry(spec);
    cache.set(key, geometry);
  }
  return geometry;
}

function buildGeometry(spec: BoardSpec): Geometry {
  const cellCount = spec.size ** spec.dimensions;
  const lines = winningLines(spec, cellCount);
  const linesByCell: number[][] = Array.from({ length: cellCount }, () => []);
  lines.forEach((line, index) => {
    for (const cell of line) linesByCell[cell].push(index);
  });
  return { spec, cellCount, lines, linesByCell };
}

function winningLines(spec: BoardSpec, cellCount: number): number[][] {
  const lines: number[][] = [];
  const inside = (value: number) => value >= 0 && value < spec.size;
  for (let start = 0; start < cellCount; start++) {
    const from = toCoordinates(spec, start);
    for (const step of directions(spec.dimensions)) {
      const at = (distance: number): Coordinates => ({
        column: from.column + step.column * distance,
        row: from.row + step.row * distance,
        layer: from.layer + step.layer * distance,
      });
      const isInside = (c: Coordinates) => inside(c.column) && inside(c.row) && inside(c.layer);
      // Only lines that span the whole board count.
      if (!isInside(at(spec.size - 1))) continue;
      lines.push(Array.from({ length: spec.size }, (_, i) => toCell(spec, at(i))));
    }
  }
  return lines;
}

/** One of each pair of opposite directions, so that no line is listed twice. */
function directions(dimensions: Dimensions): Coordinates[] {
  const steps = [-1, 0, 1];
  const result: Coordinates[] = [];
  for (const layer of dimensions === 3 ? steps : [0]) {
    for (const row of steps) {
      for (const column of steps) {
        const firstNonZero = [layer, row, column].find((step) => step !== 0);
        if (firstNonZero === 1) result.push({ column, row, layer });
      }
    }
  }
  return result;
}
