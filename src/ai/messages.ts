import type { BoardSpec } from "../game/board.ts";
import type { Level } from "./levels.ts";

/** Sent to the AI worker. The worker replays the moves to rebuild the game. */
export interface MoveRequest {
  readonly id: number;
  readonly spec: BoardSpec;
  readonly moves: readonly number[];
  readonly level: Level;
}

/** Sent back by the AI worker. The id says which request it answers. */
export interface MoveReply {
  readonly id: number;
  readonly cell: number;
}
