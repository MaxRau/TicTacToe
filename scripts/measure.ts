import { chromium } from "@playwright/test";
import { LEVELS, levelName } from "../src/ai/levels.ts";
import type { MoveReply } from "../src/ai/messages.ts";
import { ALL_BOARDS, boardName } from "../src/game/board.ts";

/**
 * Measures the slowest AI move for each board and level, in the built worker in
 * a real browser. Needs a build, and the server from "bun run serve".
 */

const GAMES = 3;
const browser = await chromium.launch();
const table: string[][] = [];

// One board at a time, so that the measurements do not compete for the processor.
for (const spec of ALL_BOARDS) {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173/TicTacToe/");
  const row = [boardName(spec)];
  for (const level of LEVELS) {
    let slowest = 0;
    for (let game = 0; game < GAMES; game++) {
      slowest = Math.max(slowest, await slowestMove({ spec, level, aiSide: game % 2 }));
    }
    row.push(`${(slowest / 1000).toFixed(slowest < 100 ? 2 : 1)} s`);
    console.log(`${row[0]} ${levelName(level, spec)}: ${row.at(-1)}`);
  }
  table.push(row);
  await page.close();

  /** Plays 6 AI moves against random replies, which covers the slow early game. */
  function slowestMove(game: { spec: typeof spec; level: string; aiSide: number }) {
    return page.evaluate(async ({ spec, level, aiSide }) => {
      const worker = new Worker("ai-worker.js", { type: "module" });
      const cellCount = spec.size ** spec.dimensions;
      const moves: number[] = [];
      let slowest = 0;
      while (moves.length < Math.min(12, cellCount - spec.size)) {
        if (moves.length % 2 === aiSide) {
          const started = performance.now();
          const cell = await new Promise<number | null>((resolve) => {
            worker.onmessage = ({ data }: MessageEvent<MoveReply>) => resolve(data.cell);
            // The game has ended.
            worker.onerror = () => resolve(null);
            worker.postMessage({ id: 1, spec, moves, level });
          });
          if (cell === null || moves.includes(cell)) break;
          slowest = Math.max(slowest, performance.now() - started);
          moves.push(cell);
        } else {
          const free = Array.from({ length: cellCount }, (_, i) => i).filter(
            (i) => !moves.includes(i),
          );
          moves.push(free[Math.floor(Math.random() * free.length)]);
        }
      }
      worker.terminate();
      return slowest;
    }, game);
  }
}
await browser.close();

console.log(
  "\n| Board | Easy | Medium | Hard | Perfect / Expert |\n| --- | --- | --- | --- | --- |",
);
for (const row of table) console.log(`| ${row.join(" | ")} |`);
