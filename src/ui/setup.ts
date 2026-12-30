import type { Level } from "../ai/levels.ts";
import type { BoardSpec } from "../game/board.ts";
import type { Player } from "../game/game.ts";

export type Opponent = "ai" | "person";

export interface Setup {
  readonly spec: BoardSpec;
  readonly opponent: Opponent;
  readonly level: Level;
  /** The side the AI plays. Player 0 moves first. */
  readonly aiSide: Player;
}

export const DEFAULT_SETUP: Setup = {
  spec: { dimensions: 2, size: 3 },
  opponent: "ai",
  level: "medium",
  aiSide: 1,
};
