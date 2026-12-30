import { type BoardSpec, type Geometry, geometryOf } from "./board.ts";

/** Player 0 moves first. */
export type Player = 0 | 1;
export type Cell = Player | null;

export type Result =
  | { readonly kind: "playing" }
  | { readonly kind: "draw" }
  | {
      readonly kind: "win";
      readonly winner: Player;
      /** Every line completed by the winning move. */
      readonly lines: readonly (readonly number[])[];
    };

export interface GameState {
  readonly geometry: Geometry;
  readonly cells: readonly Cell[];
  readonly turn: Player;
  readonly moves: readonly number[];
  readonly result: Result;
}

export function newGame(spec: BoardSpec): GameState {
  const geometry = geometryOf(spec);
  return {
    geometry,
    cells: Array(geometry.cellCount).fill(null),
    turn: 0,
    moves: [],
    result: { kind: "playing" },
  };
}

export function isLegal(state: GameState, cell: number): boolean {
  return state.result.kind === "playing" && state.cells[cell] === null;
}

/** Returns the state after the move, or the same state if the move is illegal. */
export function play(state: GameState, cell: number): GameState {
  if (!isLegal(state, cell)) return state;
  const cells = state.cells.with(cell, state.turn);
  const moves = [...state.moves, cell];
  return {
    geometry: state.geometry,
    cells,
    turn: state.turn === 0 ? 1 : 0,
    moves,
    result: resultAfter(state.geometry, cells, cell, state.turn, moves.length),
  };
}

function resultAfter(
  geometry: Geometry,
  cells: readonly Cell[],
  last: number,
  player: Player,
  moveCount: number,
): Result {
  const lines = geometry.linesByCell[last]
    .map((index) => geometry.lines[index])
    .filter((line) => line.every((cell) => cells[cell] === player));
  if (lines.length > 0) return { kind: "win", winner: player, lines };
  return { kind: moveCount === geometry.cellCount ? "draw" : "playing" };
}
