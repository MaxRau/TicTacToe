import type { Cell } from "../game/game.ts";
import { hashNumbers } from "./position.ts";
import { CUBE4_SYMMETRIES } from "./symmetry.ts";

/**
 * The 4x4x4 opening book for the player who moves first. Positions that are
 * the same up to symmetry share one entry.
 *
 * Each entry is 8 bytes: a 53-bit key in 7 bytes, then the move, given for the
 * canonical orientation of the position.
 */
const ENTRY_BYTES = 8;

const [randomLow, randomHigh] = hashNumbers(128);

export interface CanonicalPosition {
  readonly key: number;
  /** Maps cells of the position to cells of its canonical orientation. */
  readonly symmetry: Uint8Array;
}

/** Finds the key shared by all symmetric versions of a 4x4x4 position. */
export function canonicalize(
  first: readonly number[],
  second: readonly number[],
): CanonicalPosition {
  let best: CanonicalPosition = { key: Infinity, symmetry: CUBE4_SYMMETRIES[0] };
  for (const symmetry of CUBE4_SYMMETRIES) {
    let low = 0;
    let high = 0;
    for (let i = 0; i < first.length; i++) {
      low ^= randomLow[symmetry[first[i]] * 2];
      high ^= randomHigh[symmetry[first[i]] * 2];
    }
    for (let i = 0; i < second.length; i++) {
      low ^= randomLow[symmetry[second[i]] * 2 + 1];
      high ^= randomHigh[symmetry[second[i]] * 2 + 1];
    }
    const key = (high >>> 11) * 2 ** 32 + (low >>> 0);
    if (key < best.key) best = { key, symmetry };
  }
  return best;
}

export function canonicalizeCells(cells: readonly Cell[]): CanonicalPosition {
  const stones = (player: Cell) => cells.flatMap((cell, i) => (cell === player ? [i] : []));
  return canonicalize(stones(0), stones(1));
}

export class OpeningBook {
  private readonly moves = new Map<number, number>();

  constructor(encoded: string) {
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    for (let at = 0; at < bytes.length; at += ENTRY_BYTES) {
      let key = 0;
      for (let i = 0; i < ENTRY_BYTES - 1; i++) key = key * 256 + bytes[at + i];
      this.moves.set(key, bytes[at + ENTRY_BYTES - 1]);
    }
  }

  get size(): number {
    return this.moves.size;
  }

  /** The stored move for the first player, or null if the position is not in the book. */
  lookUp(cells: readonly Cell[]): number | null {
    const { key, symmetry } = canonicalizeCells(cells);
    const move = this.moves.get(key);
    return move === undefined ? null : symmetry.indexOf(move);
  }
}

export function encodeBook(entries: ReadonlyMap<number, number>): string {
  const bytes = new Uint8Array(entries.size * ENTRY_BYTES);
  let at = 0;
  for (const [key, move] of [...entries].sort(([a], [b]) => a - b)) {
    let rest = key;
    for (let i = ENTRY_BYTES - 2; i >= 0; i--) {
      bytes[at + i] = rest % 256;
      rest = Math.floor(rest / 256);
    }
    bytes[at + ENTRY_BYTES - 1] = move;
    at += ENTRY_BYTES;
  }
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}
