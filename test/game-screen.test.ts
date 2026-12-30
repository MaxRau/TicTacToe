import { describe, expect, test } from "bun:test";
import { openApp } from "./ui-helpers.ts";

function startGame(choices: Record<string, string> = {}, options = {}) {
  const app = openApp(options);
  for (const [name, value] of Object.entries(choices)) app.choose(name, value);
  app.press("Start game");
  return app;
}

const moves = (app: ReturnType<typeof openApp>) => app.view().state?.moves ?? [];

describe("against the AI", () => {
  test("the AI replies after each move", () => {
    const app = startGame();
    app.view().select(4);
    app.worker().reply(0);
    expect(moves(app)).toEqual([4, 0]);
    expect(app.text(".status")).toBe("Your turn");
  });

  test("the AI can open the game", () => {
    const app = startGame({ first: "ai" });
    app.worker().reply(8);
    expect(moves(app)).toEqual([8]);
    expect(app.text(".status")).toBe("Your turn");
  });

  test("nothing can be placed while the AI is thinking", () => {
    const app = startGame();
    app.view().select(4);
    expect(app.view().isInteractive).toBe(false);
    app.view().select(0);
    app.cells()[1].click();
    expect(moves(app)).toEqual([4]);
  });

  test("announces who won", () => {
    const app = startGame();
    for (const [mine, reply] of [
      [0, 3],
      [1, 4],
    ]) {
      app.view().select(mine);
      app.worker().reply(reply);
    }
    app.view().select(2);
    expect(app.text(".status")).toBe("You win!");
    expect(app.view().state?.result).toMatchObject({ kind: "win", lines: [[0, 1, 2]] });
  });

  test("says when the AI wins", () => {
    const app = startGame({ first: "ai" });
    app.worker().reply(0);
    app.view().select(3);
    app.worker().reply(1);
    app.view().select(4);
    app.worker().reply(2);
    expect(app.text(".status")).toBe("Computer wins");
    expect(app.view().isInteractive).toBe(false);
  });

  test("a failed AI is reported and restarting recovers", () => {
    const app = startGame();
    app.view().select(4);
    app.worker().onerror?.({} as ErrorEvent);
    expect(app.text(".status")).toContain("Restart to try again");
    app.press("Restart");
    app.view().select(4);
    app.worker().reply(0);
    expect(moves(app)).toEqual([4, 0]);
  });
});

describe("two players", () => {
  test("take turns on one screen, without the AI", () => {
    const app = startGame({ opponent: "person" });
    expect(app.text(".status")).toBe("Player 1’s turn");
    app.view().select(4);
    expect(app.text(".status")).toBe("Player 2’s turn");
    app.view().select(0);
    expect(app.view().state?.cells.slice(0, 5)).toEqual([1, null, null, null, 0]);
    expect(app.workers).toHaveLength(0);
  });

  test("a draw is announced without a winning line", () => {
    const app = startGame({ opponent: "person" });
    for (const cell of [0, 1, 2, 4, 3, 5, 7, 6, 8]) app.view().select(cell);
    expect(app.text(".status")).toBe("It’s a draw");
    expect(app.view().state?.result).toEqual({ kind: "draw" });
  });
});

describe("restarting and leaving", () => {
  test("restart keeps the setup and clears the board", () => {
    const app = startGame({ dimensions: "3", level: "hard", first: "ai" });
    app.worker().reply(13);
    app.press("Restart");
    expect(moves(app)).toEqual([]);
    expect(app.view().spec).toEqual({ dimensions: 3, size: 3 });
    expect(app.worker().requests.at(-1)).toMatchObject({ level: "hard", moves: [] });
    expect(app.views[0].isDisposed).toBe(true);
  });

  test("leaving while the AI is thinking drops its move", () => {
    const app = startGame();
    app.view().select(4);
    const oldWorker = app.worker();
    app.press("Menu");
    expect(oldWorker.terminated).toBe(true);
    app.press("Start game");
    oldWorker.reply(0);
    expect(moves(app)).toEqual([]);
  });

  test("the menu remembers the last setup", () => {
    const app = startGame({ dimensions: "3", size: "5" });
    app.press("Menu");
    expect([app.chosen("dimensions"), app.chosen("size")]).toEqual(["3", "5"]);
  });
});

describe("board controls", () => {
  test("cubes offer layers and a view reset; flat boards do not", () => {
    const app = startGame({ dimensions: "3" });
    expect(app.labels("layer")).toEqual(["All", "1", "2", "3"]);
    app.choose("layer", "1");
    expect(app.view().layer).toBe(1);
    app.choose("layer", "all");
    expect(app.view().layer).toBeNull();
    app.press("Reset view");
    expect(app.view().resets).toBe(1);
    expect(startGame().labels("layer")).toEqual([]);
  });

  test("a restart keeps the isolated layer that the control shows", () => {
    const app = startGame({ dimensions: "3" });
    app.choose("layer", "2");
    app.press("Restart");
    expect(app.chosen("layer")).toBe("2");
    expect(app.view().layer).toBe(2);
  });

  test("explains missing graphics in plain words", () => {
    const app = startGame({}, { hasGraphics: false });
    expect(app.text("[role=alert]")).toContain("do not support the 3D graphics");
    app.press("Restart");
    app.press("Menu");
    expect(app.text("h1")).toBe("Tic-tac-toe");
  });
});

describe("cell buttons", () => {
  const press = (key: string) =>
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

  test("describe position and contents", () => {
    const app = startGame({ dimensions: "3", opponent: "person" });
    expect(app.cells()[13].getAttribute("aria-label")).toBe("Layer 2, row 2, column 2, empty");
    app.view().select(13);
    expect(app.cells()[13].getAttribute("aria-label")).toBe(
      "Layer 2, row 2, column 2, Player 1, latest move",
    );
    app.view().select(0);
    expect(app.cells()[13].getAttribute("aria-label")).toBe("Layer 2, row 2, column 2, Player 1");
  });

  test("the keyboard reaches every cell of a cube", () => {
    const app = startGame({ dimensions: "3", opponent: "person" });
    const reached = new Set<Element | null>();
    app.cells()[0].focus();
    for (let layer = 0; layer < 3; layer++) {
      for (let row = 0; row < 3; row++) {
        for (let column = 0; column < 3; column++) {
          reached.add(document.activeElement);
          press("ArrowRight");
        }
        press("ArrowLeft");
        press("ArrowLeft");
        press("ArrowDown");
      }
      press("ArrowUp");
      press("ArrowUp");
      press("PageDown");
    }
    expect(reached.size).toBe(27);
    expect(app.cells().filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
  });

  test("a full game can be played with the buttons alone", () => {
    const app = startGame({ opponent: "person" });
    for (const cell of [0, 3, 1, 4, 2]) {
      app.cells()[cell].focus();
      app.cells()[cell].click();
    }
    expect(app.text(".status")).toBe("Player 1 wins");
    expect(app.root.querySelector(".status")?.getAttribute("role")).toBe("status");
  });

  test("the focused cell is pointed out on the board", () => {
    const app = startGame();
    app.cells()[5].focus();
    expect(app.view().highlighted).toBe(5);
    app.cells()[5].blur();
    expect(app.view().highlighted).toBeNull();
  });
});
