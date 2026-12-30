import type { BoardSpec } from "../game/board.ts";
import type { GameState } from "../game/game.ts";

/** What the game needs from whatever draws the board. */
export interface BoardView {
  /** Draws the state. Cells can be picked only while `isInteractive`. */
  update(state: GameState, isInteractive: boolean): void;
  /** Limits a cube to one layer, or shows every layer when null. */
  isolateLayer(layer: number | null): void;
  /** Points out a cell, for keyboard players. */
  highlight(cell: number | null): void;
  resetView(): void;
  dispose(): void;
}

export type CreateBoardView = (
  container: HTMLElement,
  spec: BoardSpec,
  onSelect: (cell: number) => void,
) => BoardView;

/** Thrown when the browser cannot show 3D graphics. */
export class GraphicsUnavailable extends Error {}
