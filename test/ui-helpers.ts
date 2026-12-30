import "./dom.ts";
import type { MoveReply, MoveRequest } from "../src/ai/messages.ts";
import type { WorkerLike } from "../src/ai/player.ts";
import type { BoardSpec } from "../src/game/board.ts";
import type { GameState } from "../src/game/game.ts";
import { App } from "../src/ui/app.ts";
import { type BoardView, GraphicsUnavailable } from "../src/view/board-view.ts";

/** Records what it is asked to draw. */
export class StubView implements BoardView {
  state: GameState | null = null;
  isInteractive = false;
  layer: number | null = null;
  highlighted: number | null = null;
  resets = 0;
  isDisposed = false;
  readonly spec: BoardSpec;
  readonly select: (cell: number) => void;

  constructor(spec: BoardSpec, select: (cell: number) => void) {
    this.spec = spec;
    this.select = select;
  }
  update(state: GameState, isInteractive: boolean) {
    this.state = state;
    this.isInteractive = isInteractive;
  }
  isolateLayer(layer: number | null) {
    this.layer = layer;
  }
  highlight(cell: number | null) {
    this.highlighted = cell;
  }
  resetView() {
    this.resets++;
  }
  dispose() {
    this.isDisposed = true;
  }
}

/** Lets a test decide when, and what, the AI replies. */
export class StubWorker implements WorkerLike {
  onmessage: WorkerLike["onmessage"] = null;
  onerror: WorkerLike["onerror"] = null;
  requests: MoveRequest[] = [];
  terminated = false;
  postMessage(message: MoveRequest) {
    this.requests.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  reply(cell: number) {
    const { id } = this.requests.at(-1) as MoveRequest;
    this.onmessage?.({ data: { id, cell } } as MessageEvent<MoveReply>);
  }
}

export function openApp({ hasGraphics = true } = {}) {
  const views: StubView[] = [];
  const workers: StubWorker[] = [];
  document.body.innerHTML = '<main id="app"></main>';
  const root = document.getElementById("app") as HTMLElement;
  new App(root, {
    createView: (_, spec, select) => {
      if (!hasGraphics) throw new GraphicsUnavailable();
      const view = new StubView(spec, select);
      views.push(view);
      return view;
    },
    createWorker: () => {
      const worker = new StubWorker();
      workers.push(worker);
      return worker;
    },
  });
  return {
    root,
    views,
    workers,
    view: () => views.at(-1) as StubView,
    worker: () => workers.at(-1) as StubWorker,
    text: (selector: string) => root.querySelector(selector)?.textContent ?? null,
    choose: (name: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`);
      if (!input) throw new Error(`No choice ${name}=${value}`);
      input.click();
    },
    chosen: (name: string) =>
      root.querySelector<HTMLInputElement>(`[name="${name}"]:checked`)?.value ?? null,
    labels: (name: string) =>
      [...root.querySelectorAll(`[name="${name}"]`)].map(
        (input) => input.parentElement?.textContent,
      ),
    press: (label: string) => {
      const button = [...root.querySelectorAll("button")].find((b) => b.textContent === label);
      if (!button) throw new Error(`No button ${label}`);
      button.click();
    },
    cells: () => [...root.querySelectorAll<HTMLButtonElement>(".cell-grid button")],
  };
}
