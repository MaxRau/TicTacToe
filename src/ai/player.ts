import type { GameState } from "../game/game.ts";
import type { Level } from "./levels.ts";
import type { MoveReply, MoveRequest } from "./messages.ts";

/** The part of Worker that is used here, so that tests can replace it. */
export interface WorkerLike {
  onmessage: ((event: MessageEvent<MoveReply>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: MoveRequest): void;
  terminate(): void;
}

/** Asks the AI worker for moves, one at a time. */
export class AiPlayer {
  private readonly createWorker: () => WorkerLike;
  private worker: WorkerLike | null = null;
  private lastId = 0;
  private isThinking = false;

  constructor(createWorker: () => WorkerLike) {
    this.createWorker = createWorker;
  }

  /** Requests a move. A newer request or a cancellation makes this one void. */
  requestMove(
    state: GameState,
    level: Level,
    onMove: (cell: number) => void,
    onError: () => void = () => {},
  ): void {
    this.cancel();
    this.worker ??= this.createWorker();
    const id = ++this.lastId;
    this.isThinking = true;
    this.worker.onmessage = ({ data }) => {
      if (data.id !== this.lastId || !this.isThinking) return;
      this.isThinking = false;
      onMove(data.cell);
    };
    this.worker.onerror = () => {
      if (id !== this.lastId || !this.isThinking) return;
      this.cancel();
      onError();
    };
    this.worker.postMessage({ id, spec: state.geometry.spec, moves: state.moves, level });
  }

  /** Stops the current search, if any. A search cannot be interrupted, so its worker is ended. */
  cancel(): void {
    if (!this.isThinking) return;
    this.isThinking = false;
    this.worker?.terminate();
    this.worker = null;
  }
}
