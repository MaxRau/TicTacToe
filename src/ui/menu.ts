import { isProvenPerfect, LEVELS, type Level, levelName } from "../ai/levels.ts";
import { type BoardSpec, boardName, type Dimensions, type Size } from "../game/board.ts";
import { choice, element } from "./dom.ts";
import type { Opponent, Setup } from "./setup.ts";

/** The screen for choosing a game. */
export class Menu {
  readonly root = element("form", { class: "menu", "aria-label": "New game" });
  private setup: Setup;

  constructor(setup: Setup, onStart: (setup: Setup) => void) {
    this.setup = setup;
    this.root.addEventListener("submit", (event) => {
      event.preventDefault();
      onStart(this.setup);
    });
    this.render();
  }

  private change(change: Partial<Setup>): void {
    this.setup = { ...this.setup, ...change };
    const focused = document.activeElement as HTMLInputElement | null;
    const { name, value } = focused ?? {};
    this.render();
    // The controls are new, so return keyboard focus to the same choice.
    if (name) {
      this.root.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)?.focus();
    }
  }

  private render(): void {
    const { spec, opponent, level, aiSide } = this.setup;
    const sizes = ([3, 4, 5] as const).map((size) => ({
      value: String(size),
      label: boardName({ ...spec, size }),
    }));
    this.root.replaceChildren(
      element("h1", {}, "Tic-tac-toe"),
      choice(
        "Board",
        "dimensions",
        [
          { value: "2", label: "2D square" },
          { value: "3", label: "3D cube" },
        ],
        String(spec.dimensions),
        (value) => this.change({ spec: { ...spec, dimensions: Number(value) as Dimensions } }),
      ),
      choice("Size", "size", sizes, String(spec.size), (value) =>
        this.change({ spec: { ...spec, size: Number(value) as Size } }),
      ),
      choice<Opponent>(
        "Opponent",
        "opponent",
        [
          { value: "ai", label: "Computer" },
          { value: "person", label: "Two players" },
        ],
        opponent,
        (value) => this.change({ opponent: value }),
      ),
    );
    if (opponent === "ai") {
      this.root.append(
        choice<Level>(
          "Difficulty",
          "level",
          LEVELS.map((value) => ({ value, label: levelName(value, spec) })),
          level,
          (value) => this.change({ level: value }),
        ),
        choice(
          "First move",
          "first",
          [
            { value: "you", label: "You" },
            { value: "ai", label: "Computer" },
          ],
          aiSide === 0 ? "ai" : "you",
          (value) => this.change({ aiSide: value === "ai" ? 0 : 1 }),
        ),
      );
    }
    this.root.append(
      element("p", { class: "note" }, this.note()),
      element("button", { type: "submit", class: "primary" }, "Start game"),
    );
  }

  private note(): string {
    const { spec, opponent, level } = this.setup;
    const goal = `Fill a straight line of ${spec.size} to win.`;
    if (opponent !== "ai" || level !== "perfect") return goal;
    return `${goal} ${topLevelNote(spec)}`;
  }
}

function topLevelNote(spec: BoardSpec): string {
  if (!isProvenPerfect(spec)) return "Expert is very strong, but not proven perfect.";
  if (spec.dimensions === 3) {
    return "Whoever moves first can always win on this board, so Perfect cannot be beaten if it starts.";
  }
  return "Perfect never loses on this board. A draw is the best you can do.";
}
