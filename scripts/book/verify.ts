import { availableParallelism } from "node:os";
import { canonicalize, OpeningBook } from "../../src/ai/book.ts";
import { BOOK_DATA } from "../../src/ai/book-data.ts";
import { newGame, play } from "../../src/game/game.ts";
import type { VerifyResult } from "./verify-worker.ts";

/**
 * Checks that the first player wins 4x4x4 against every possible reply. It
 * plays with the same code as the game, which treats symmetric positions
 * alike, so one opening move and one of each set of symmetric replies cover
 * every game.
 */

const FIRST_MOVE = 21;
const book = new OpeningBook(BOOK_DATA);
// Splits the work by the second player's first two moves.
const openings = distinctReplies([FIRST_MOVE], []).flatMap((reply) => {
  const state = [FIRST_MOVE, reply].reduce(play, newGame({ dimensions: 3, size: 4 }));
  const move = book.lookUp(state.cells);
  if (move === null) throw new Error(`The book has no answer to ${reply}`);
  return distinctReplies([FIRST_MOVE, move], [reply]).map((answer) => [
    FIRST_MOVE,
    reply,
    move,
    answer,
  ]);
});

let positions = 0;
let finished = 0;
const total = openings.length;
const failures: (readonly number[])[] = [];

await Promise.all(
  Array.from({ length: Math.max(1, availableParallelism() - 4) }, async () => {
    const worker = new Worker(new URL("./verify-worker.ts", import.meta.url).href);
    for (let opening = openings.pop(); opening; opening = openings.pop()) {
      const task = opening;
      const result = await new Promise<VerifyResult>((resolve, reject) => {
        worker.onmessage = ({ data }) => resolve(data);
        worker.onerror = (event) => reject(new Error(event.message));
        worker.postMessage(task);
      });
      positions += result.positions;
      if (++finished % 100 === 0) console.log(`${finished} of ${total} openings checked`);
      if (result.failure) failures.push(result.failure);
    }
    worker.terminate();
  }),
);

console.log(`Checked ${finished} of ${total} openings and ${positions} positions.`);
for (const moves of failures.slice(0, 20)) console.log(`Not won: ${moves.join(" ")}`);
if (failures.length > 0) process.exit(1);
console.log("The first player wins against every reply.");

/** The second player's possible replies, leaving out symmetric duplicates. */
function distinctReplies(first: number[], second: number[]): number[] {
  const byKey = new Map<number, number>();
  for (let cell = 0; cell < 64; cell++) {
    if (first.includes(cell) || second.includes(cell)) continue;
    const { key } = canonicalize(first, [...second, cell]);
    if (!byKey.has(key)) byKey.set(key, cell);
  }
  return [...byKey.values()];
}
