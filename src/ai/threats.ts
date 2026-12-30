import type { Player } from "../game/game.ts";
import type { Budget } from "./budget.ts";
import { opponentOf, type Position } from "./position.ts";

const TABLE_SIZE = 1 << 16;

/**
 * Looks for a win made only of immediate threats: every move threatens to
 * complete a line, so every reply is forced, until two threats exist at once.
 * Such a win cannot be escaped.
 *
 * Shorter wins are tried first. This keeps the search cheap, and means that
 * after the first move of a sequence, a shorter one is found next time.
 */
export class ThreatSearch {
  // Positions already known to fail, with the depth they failed at.
  private readonly low = new Int32Array(TABLE_SIZE);
  private readonly high = new Int32Array(TABLE_SIZE);
  private readonly failedDepth = new Int8Array(TABLE_SIZE);
  private readonly searchId = new Int32Array(TABLE_SIZE);
  private currentSearch = 0;
  private reachedDepthLimit = false;

  /**
   * Returns the first move of a forced win, or null if there is none.
   * Throws OutOfBudget if the budget runs out first. The position is always
   * left as it was found.
   */
  find(position: Position, attacker: Player, budget: Budget): number | null {
    const [win] = position.winningCells(attacker);
    if (win !== undefined) return win;
    this.currentSearch++;
    for (let depth = 1; ; depth++) {
      this.reachedDepthLimit = false;
      const move = this.search(position, attacker, depth, budget);
      if (move >= 0) return move;
      if (!this.reachedDepthLimit) return null;
    }
  }

  private search(position: Position, attacker: Player, depth: number, budget: Budget): number {
    budget.spend();
    const defender = opponentOf(attacker);
    const { size, lineState, lineCells, cells } = position;
    const unit = attacker === 0 ? 1 : 8;
    const almostReady = (size - 2) * unit;
    const defenderWins = (size - 1) * (attacker === 0 ? 8 : 1);

    // A threat by the defender must be answered at once.
    let forced = -1;
    for (let line = 0; line < lineState.length; line++) {
      if (lineState[line] !== defenderWins) continue;
      const cell = position.emptyCellOf(line);
      if (forced >= 0 && forced !== cell) return -1;
      forced = cell;
    }

    // Each entry is a move and the reply it forces.
    const moves: number[] = [];
    const replies: number[] = [];
    for (let line = 0; line < lineState.length; line++) {
      if (lineState[line] !== almostReady) continue;
      let first = -1;
      let second = -1;
      for (let at = line * size; second < 0; at++) {
        const cell = lineCells[at];
        if (cells[cell] >= 0) continue;
        if (first < 0) first = cell;
        else second = cell;
      }
      for (let swap = 0; swap < 2; swap++) {
        const move = swap ? second : first;
        const reply = swap ? first : second;
        if (forced >= 0 && move !== forced) continue;
        const known = moves.indexOf(move);
        // Two different threats at once: the defender can stop only one.
        if (known >= 0 && replies[known] !== reply) return move;
        if (known < 0) {
          moves.push(move);
          replies.push(reply);
        }
      }
    }
    if (moves.length === 0) return -1;
    if (depth <= 1) {
      this.reachedDepthLimit = true;
      return -1;
    }

    const slot = position.hashLow & (TABLE_SIZE - 1);
    const { hashLow, hashHigh } = position;
    if (
      this.searchId[slot] === this.currentSearch &&
      this.low[slot] === hashLow &&
      this.high[slot] === hashHigh &&
      this.failedDepth[slot] >= depth
    ) {
      // 127 marks positions that fail at any depth.
      if (this.failedDepth[slot] < 127) this.reachedDepthLimit = true;
      return -1;
    }

    const limitedBefore = this.reachedDepthLimit;
    this.reachedDepthLimit = false;
    for (let i = 0; i < moves.length; i++) {
      position.play(moves[i], attacker);
      position.play(replies[i], defender);
      let found = -1;
      try {
        found = this.search(position, attacker, depth - 1, budget);
      } finally {
        position.undo(replies[i], defender);
        position.undo(moves[i], attacker);
      }
      if (found >= 0) return moves[i];
    }
    this.searchId[slot] = this.currentSearch;
    this.low[slot] = hashLow;
    this.high[slot] = hashHigh;
    this.failedDepth[slot] = this.reachedDepthLimit ? depth : 127;
    this.reachedDepthLimit ||= limitedBefore;
    return -1;
  }
}
