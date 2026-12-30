import type { AiPlayer } from "../ai/player.ts";
import { type GameState, isLegal, newGame, type Player, play } from "../game/game.ts";
import { type BoardView, type CreateBoardView, GraphicsUnavailable } from "../view/board-view.ts";
import { CellGrid } from "./cell-grid.ts";
import { button, choice, element } from "./dom.ts";
import type { Setup } from "./setup.ts";

/** Runs one game, and any restarts with the same setup. */
export class GameScreen {
  readonly root = element("section", { class: "game", "aria-label": "Game" });
  private readonly setup: Setup;
  private readonly ai: AiPlayer;
  private readonly createView: CreateBoardView;
  private readonly status = element("p", { class: "status", role: "status" });
  private readonly boardArea = element("div", { class: "board" });
  private readonly grid: CellGrid;
  private view: BoardView | null = null;
  private layer: number | null = null;
  private state: GameState;
  private aiFailed = false;

  constructor(setup: Setup, ai: AiPlayer, createView: CreateBoardView, onMenu: () => void) {
    this.setup = setup;
    this.ai = ai;
    this.createView = createView;
    this.state = newGame(setup.spec);
    this.grid = new CellGrid(setup.spec, {
      onSelect: (cell) => this.select(cell),
      onFocus: (cell) => this.view?.highlight(cell),
    });

    const names = this.names();
    this.root.append(
      element(
        "header",
        {},
        this.status,
        element(
          "p",
          { class: "players" },
          element("span", { class: "first" }, names[0]),
          element("span", { class: "second" }, names[1]),
        ),
      ),
      this.boardArea,
      this.grid.root,
      element(
        "footer",
        {},
        ...(setup.spec.dimensions === 3 ? [this.layerControl(), this.resetButton()] : []),
        button("Restart", () => this.restart()),
        button("Menu", onMenu),
      ),
    );
  }

  /** Call once the screen is on the page, so that the board can measure its space. */
  start(): void {
    if (this.openView()) this.continue();
  }

  dispose(): void {
    this.ai.cancel();
    this.view?.dispose();
    this.view = null;
  }

  private openView(): boolean {
    try {
      this.view = this.createView(this.boardArea, this.setup.spec, (cell) => this.select(cell));
      this.view.isolateLayer(this.layer);
      return true;
    } catch (error) {
      if (!(error instanceof GraphicsUnavailable)) throw error;
      this.status.textContent = "This game cannot be shown";
      this.grid.root.remove();
      this.boardArea.append(
        element(
          "p",
          { class: "problem", role: "alert" },
          "Your browser or its settings do not support the 3D graphics (WebGL) that this game needs. Try turning on hardware acceleration, or use another browser.",
        ),
      );
      return false;
    }
  }

  private restart(): void {
    if (!this.view) return;
    this.ai.cancel();
    this.view.dispose();
    this.state = newGame(this.setup.spec);
    this.aiFailed = false;
    if (this.openView()) this.continue();
  }

  private select(cell: number): void {
    if (this.isAiTurn() || !isLegal(this.state, cell)) return;
    this.state = play(this.state, cell);
    this.continue();
  }

  /** Shows the current state, and asks the AI for a move if it is its turn. */
  private continue(): void {
    this.show();
    if (!this.isAiTurn()) return;
    this.ai.requestMove(
      this.state,
      this.setup.level,
      (cell) => {
        this.state = play(this.state, cell);
        this.continue();
      },
      () => {
        this.aiFailed = true;
        this.show();
      },
    );
  }

  private show(): void {
    const isInteractive = this.state.result.kind === "playing" && !this.isAiTurn();
    this.view?.update(this.state, isInteractive);
    this.grid.update(this.state, this.names(), isInteractive);
    this.status.textContent = this.statusText();
    this.root.dataset.result = this.state.result.kind;
  }

  private isAiTurn(): boolean {
    const { opponent, aiSide } = this.setup;
    return opponent === "ai" && this.state.result.kind === "playing" && this.state.turn === aiSide;
  }

  private names(): Record<Player, string> {
    const { opponent, aiSide } = this.setup;
    if (opponent === "person") return { 0: "Player 1", 1: "Player 2" };
    return aiSide === 0 ? { 0: "Computer", 1: "You" } : { 0: "You", 1: "Computer" };
  }

  private statusText(): string {
    const { result, turn } = this.state;
    if (this.aiFailed) return "The computer could not move. Restart to try again.";
    if (result.kind === "draw") return "It’s a draw";
    const name = this.names()[result.kind === "win" ? result.winner : turn];
    if (result.kind === "win") return name === "You" ? "You win!" : `${name} wins`;
    if (this.isAiTurn()) return "Computer is thinking…";
    return name === "You" ? "Your turn" : `${name}’s turn`;
  }

  private layerControl(): HTMLElement {
    const layers = Array.from({ length: this.setup.spec.size }, (_, i) => ({
      value: String(i),
      label: String(i + 1),
    }));
    return choice("Layer", "layer", [{ value: "all", label: "All" }, ...layers], "all", (value) => {
      this.layer = value === "all" ? null : Number(value);
      this.view?.isolateLayer(this.layer);
    });
  }

  private resetButton(): HTMLElement {
    return button("Reset view", () => this.view?.resetView());
  }
}
