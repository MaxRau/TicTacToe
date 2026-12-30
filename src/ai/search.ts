import type { Player } from "../game/game.ts";
import type { Budget } from "./budget.ts";
import { opponentOf, type Position } from "./position.ts";

/** A win in n moves scores WIN - n. Anything beyond DECIDED is a proven win. */
export const WIN = 1_000_000;
export const DECIDED = WIN - 1000;

const EXACT = 0;
const AT_LEAST = 1;
const AT_MOST = 2;

interface Entry {
  depth: number;
  score: number;
  bound: number;
}

/**
 * Alpha-beta search with cached positions. Scores are from the point of view
 * of the player to move.
 *
 * With `heuristic` on, positions at the depth limit are scored by how promising
 * they look. With it off they count as undecided (0), so any other score is a
 * proven result.
 */
export class Search {
  private readonly table = new Map<number, Entry>();
  private readonly position: Position;
  private readonly budget: Budget;
  private readonly heuristic: boolean;

  constructor(position: Position, budget: Budget, heuristic: boolean) {
    this.position = position;
    this.budget = budget;
    this.heuristic = heuristic;
  }

  /** The score of playing a cell, for the player who plays it. */
  scoreMove(cell: number, player: Player, depth: number, alpha = -WIN, beta = WIN): number {
    const { position } = this;
    if (position.winningCells(player).includes(cell)) return WIN - 1;
    position.play(cell, player);
    try {
      return oneMoveLater(
        -this.score(opponentOf(player), depth - 1, -oneMoveSooner(beta), -oneMoveSooner(alpha)),
      );
    } finally {
      position.undo(cell, player);
    }
  }

  score(player: Player, depth: number, alpha = -WIN, beta = WIN): number {
    this.budget.spend();
    const { position } = this;
    if (position.empty === 0) return 0;
    if (depth <= 0) return this.heuristic ? position.balanceFor(player) : 0;
    if (position.winningCells(player).length > 0) return WIN - 1;

    const threats = position.winningCells(opponentOf(player));
    if (threats.length > 1) return depth >= 2 ? -(WIN - 2) : 0;
    if (threats.length === 0 && !this.anyLineOpen()) return 0;

    const key = (position.hashHigh >>> 11) * 2 ** 32 + (position.hashLow >>> 0);
    const known = this.table.get(key);
    if (known && (known.depth === depth || Math.abs(known.score) > DECIDED)) {
      const usable =
        known.bound === EXACT ||
        (known.bound === AT_LEAST && known.score >= beta) ||
        (known.bound === AT_MOST && known.score <= alpha);
      // A win found with more depth may be too far away for this search.
      if (usable && (known.depth <= depth || WIN - Math.abs(known.score) <= depth)) {
        return known.score;
      }
    }

    const moves = threats.length === 1 ? threats : orderedMoves(position);
    let best = -WIN;
    let lower = alpha;
    for (const move of moves) {
      const score = this.scoreMove(move, player, depth, lower, beta);
      if (score > best) best = score;
      if (score > lower) lower = score;
      if (lower >= beta) break;
    }
    const bound = best >= beta ? AT_LEAST : best <= alpha ? AT_MOST : EXACT;
    this.table.set(key, { depth, score: best, bound });
    return best;
  }

  private anyLineOpen(): boolean {
    return this.position.lineState.some((state) => (state & 7) === 0 || state < 8);
  }
}

export function orderedMoves(position: Position): number[] {
  return position
    .emptyCells()
    .map((cell) => ({ cell, value: position.cellValue(cell) }))
    .sort((a, b) => b.value - a.value)
    .map(({ cell }) => cell);
}

/** Moves a decided score one move further away, so that quick wins score higher. */
function oneMoveLater(score: number): number {
  if (score > DECIDED) return score - 1;
  if (score < -DECIDED) return score + 1;
  return score;
}

function oneMoveSooner(score: number): number {
  if (score > DECIDED && score < WIN) return score + 1;
  if (score < -DECIDED && score > -WIN) return score - 1;
  return score;
}
