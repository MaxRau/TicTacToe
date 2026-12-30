import type { Geometry } from "../game/board.ts";
import type { Cell, Player } from "../game/game.ts";

const EMPTY = -1;

/**
 * A board that search code changes in place. Each line keeps one number:
 * player 0's stones plus 8 times player 1's stones. A line that holds stones of
 * both players can never be won.
 */
export class Position {
  readonly geometry: Geometry;
  readonly size: number;
  readonly cells: Int8Array;
  readonly lineState: Uint8Array;
  /** Line cells laid out end to end, for speed. */
  readonly lineCells: Uint8Array;
  empty: number;
  hashLow = 0;
  hashHigh = 0;
  /** Heuristic balance from player 0's point of view. */
  balance = 0;
  private readonly randomLow: Int32Array;
  private readonly randomHigh: Int32Array;
  private readonly lineValue: Int32Array;

  constructor(geometry: Geometry, cells: readonly Cell[] = []) {
    this.geometry = geometry;
    this.size = geometry.spec.size;
    this.cells = new Int8Array(geometry.cellCount).fill(EMPTY);
    this.lineState = new Uint8Array(geometry.lines.length);
    this.lineCells = Uint8Array.from(geometry.lines.flat());
    this.empty = geometry.cellCount;
    [this.randomLow, this.randomHigh] = hashNumbers(geometry.cellCount * 2);
    this.lineValue = new Int32Array(64);
    for (let count = 1; count <= this.size; count++) {
      this.lineValue[count] = 4 ** (count - 1);
      this.lineValue[count * 8] = -(4 ** (count - 1));
    }
    cells.forEach((cell, index) => {
      if (cell !== null) this.play(index, cell);
    });
  }

  isEmpty(cell: number): boolean {
    return this.cells[cell] === EMPTY;
  }

  play(cell: number, player: Player): void {
    this.cells[cell] = player;
    this.empty--;
    this.update(cell, player, player === 0 ? 1 : 8);
  }

  undo(cell: number, player: Player): void {
    this.cells[cell] = EMPTY;
    this.empty++;
    this.update(cell, player, player === 0 ? -1 : -8);
  }

  private update(cell: number, player: Player, change: number): void {
    const { lineState, lineValue } = this;
    const lines = this.geometry.linesByCell[cell];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      this.balance -= lineValue[lineState[line]];
      lineState[line] += change;
      this.balance += lineValue[lineState[line]];
    }
    const key = cell * 2 + player;
    this.hashLow ^= this.randomLow[key];
    this.hashHigh ^= this.randomHigh[key];
  }

  /** The first empty cell of a line. */
  emptyCellOf(line: number): number {
    let at = line * this.size;
    while (this.cells[this.lineCells[at]] !== EMPTY) at++;
    return this.lineCells[at];
  }

  /** The cells that would complete a line for the player right now. */
  winningCells(player: Player): number[] {
    const target = (this.size - 1) * (player === 0 ? 1 : 8);
    const cells: number[] = [];
    for (let line = 0; line < this.lineState.length; line++) {
      if (this.lineState[line] !== target) continue;
      const cell = this.emptyCellOf(line);
      if (!cells.includes(cell)) cells.push(cell);
    }
    return cells;
  }

  emptyCells(): number[] {
    const cells: number[] = [];
    for (let cell = 0; cell < this.cells.length; cell++) {
      if (this.cells[cell] === EMPTY) cells.push(cell);
    }
    return cells;
  }

  /** How useful an empty cell looks to either player, from the lines through it. */
  cellValue(cell: number): number {
    let value = 0;
    for (const line of this.geometry.linesByCell[cell]) {
      const state = this.lineState[line];
      if (state === 0) value += 1;
      else value += 4 * Math.abs(this.lineValue[state]);
    }
    return value;
  }

  /** The heuristic balance from the given player's point of view. */
  balanceFor(player: Player): number {
    return player === 0 ? this.balance : -this.balance;
  }
}

/** Fixed pseudo-random numbers, so that search is repeatable. */
export function hashNumbers(count: number): [Int32Array, Int32Array] {
  let state = 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return t ^ (t >>> 14);
  };
  const low = new Int32Array(count).map(next);
  const high = new Int32Array(count).map(next);
  return [low, high];
}

export function opponentOf(player: Player): Player {
  return player === 0 ? 1 : 0;
}
