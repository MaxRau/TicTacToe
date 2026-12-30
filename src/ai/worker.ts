import { newGame, play } from "../game/game.ts";
import { OpeningBook } from "./book.ts";
import { BOOK_DATA } from "./book-data.ts";
import { chooseMove } from "./choose-move.ts";
import type { MoveReply, MoveRequest } from "./messages.ts";

/** Leaves room below the 5 seconds a move may take. */
const MILLISECONDS = 3500;

let book: OpeningBook | undefined;

self.onmessage = ({ data }: MessageEvent<MoveRequest>) => {
  const state = data.moves.reduce(play, newGame(data.spec));
  if (data.level === "perfect" && state.geometry.cellCount === 64) {
    book ??= new OpeningBook(BOOK_DATA);
  }
  const cell = chooseMove(state, data.level, {
    random: Math.random,
    limits: { milliseconds: MILLISECONDS },
    book,
  });
  self.postMessage({ id: data.id, cell } satisfies MoveReply);
};
