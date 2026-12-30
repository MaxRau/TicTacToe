import type { Player } from "../game/game.ts";
import type { Budget } from "./budget.ts";
import { opponentOf, type Position } from "./position.ts";
import { pick, type Random } from "./random.ts";

/**
 * Rates moves by finishing the game many times with simple play: win, else
 * block, else a random cell. On the larger flat boards most games are drawn,
 * and this finds the moves that give an imperfect opponent chances to go wrong.
 */
export function bestByPlayouts(
  position: Position,
  player: Player,
  candidates: readonly number[],
  roundsPerMove: number,
  budget: Budget,
  random: Random,
): number {
  const totals = candidates.map(() => 0);
  // Every candidate gets one game per round, so stopping early stays fair.
  for (let round = 0; round < roundsPerMove; round++) {
    const results = budget.run(() => candidates.map((cell) => playOut(cell)));
    if (!results) break;
    results.forEach((result, i) => {
      totals[i] += result;
    });
  }
  return candidates[totals.indexOf(Math.max(...totals))];

  /** Returns 1 if the player wins, -1 if the opponent does, and 0 for a draw. */
  function playOut(first: number): number {
    budget.spend();
    const played: number[] = [];
    let mover = player;
    let result = 0;
    for (let cell = first; ; cell = simpleMove(position, mover, random)) {
      const isWin = position.winningCells(mover).includes(cell);
      position.play(cell, mover);
      played.push(cell);
      if (isWin) result = mover === player ? 1 : -1;
      if (isWin || position.empty === 0) break;
      mover = opponentOf(mover);
    }
    while (played.length > 0) {
      position.undo(played.pop() as number, mover);
      mover = opponentOf(mover);
    }
    return result;
  }
}

function simpleMove(position: Position, player: Player, random: Random): number {
  const wins = position.winningCells(player);
  if (wins.length > 0) return wins[0];
  const blocks = position.winningCells(opponentOf(player));
  return blocks.length > 0 ? blocks[0] : pick(position.emptyCells(), random);
}
