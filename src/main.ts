import type { WorkerLike } from "./ai/player.ts";
import { App } from "./ui/app.ts";
import { ThreeBoardView } from "./view/three-board-view.ts";

new App(document.getElementById("app") as HTMLElement, {
  createView: (container, spec, onSelect) => new ThreeBoardView(container, spec, onSelect),
  // The build puts the worker next to the page under this name.
  createWorker: () =>
    new Worker(new URL("ai-worker.js", document.baseURI), { type: "module" }) as WorkerLike,
});
