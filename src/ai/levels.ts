import type { BoardSpec } from "../game/board.ts";

export type Level = "easy" | "medium" | "hard" | "perfect";

export const LEVELS: readonly Level[] = ["easy", "medium", "hard", "perfect"];

/** Perfect play is not proven on 5x5x5, so the top level has another name there. */
export function isProvenPerfect({ dimensions, size }: BoardSpec): boolean {
  return dimensions === 2 || size < 5;
}

export function levelName(level: Level, spec: BoardSpec): string {
  if (level === "perfect" && !isProvenPerfect(spec)) return "Expert";
  return level[0].toUpperCase() + level.slice(1);
}
