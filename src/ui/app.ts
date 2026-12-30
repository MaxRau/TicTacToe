import { AiPlayer, type WorkerLike } from "../ai/player.ts";
import type { CreateBoardView } from "../view/board-view.ts";
import { GameScreen } from "./game-screen.ts";
import { Menu } from "./menu.ts";
import { DEFAULT_SETUP, type Setup } from "./setup.ts";

/** The browser features the game needs, passed in so that tests can replace them. */
export interface AppServices {
  readonly createView: CreateBoardView;
  readonly createWorker: () => WorkerLike;
}

/** Switches between the menu and a game. */
export class App {
  private readonly root: HTMLElement;
  private readonly services: AppServices;
  private readonly ai: AiPlayer;
  private setup = DEFAULT_SETUP;
  private game: GameScreen | null = null;

  constructor(root: HTMLElement, services: AppServices) {
    this.root = root;
    this.services = services;
    this.ai = new AiPlayer(services.createWorker);
    this.showMenu();
  }

  private showMenu(): void {
    this.game?.dispose();
    this.game = null;
    const menu = new Menu(this.setup, (setup) => this.startGame(setup));
    this.root.replaceChildren(menu.root);
  }

  private startGame(setup: Setup): void {
    this.setup = setup;
    this.game = new GameScreen(setup, this.ai, this.services.createView, () => this.showMenu());
    this.root.replaceChildren(this.game.root);
    this.game.start();
  }
}
