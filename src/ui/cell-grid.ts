import { type BoardSpec, geometryOf, toCell, toCoordinates } from "../game/board.ts";
import type { GameState, Player } from "../game/game.ts";
import { element } from "./dom.ts";

export interface CellGridHandlers {
  onSelect(cell: number): void;
  onFocus(cell: number | null): void;
}

/**
 * The board as buttons, for keyboard and screen reader players. It is hidden
 * from view until one of its buttons has focus.
 */
export class CellGrid {
  readonly root: HTMLElement;
  private readonly spec: BoardSpec;
  private readonly buttons: HTMLButtonElement[] = [];

  constructor(spec: BoardSpec, handlers: CellGridHandlers) {
    this.spec = spec;
    const isCube = spec.dimensions === 3;
    this.root = element("div", {
      class: "cell-grid",
      role: "group",
      "aria-label": isCube
        ? "Board. Use the arrow keys to move, and Page Up and Page Down to change layer."
        : "Board. Use the arrow keys to move.",
    });
    const layers = Array.from({ length: isCube ? spec.size : 1 }, () =>
      element("div", { class: "cell-layer", style: `--size: ${spec.size}` }),
    );
    for (let cell = 0; cell < geometryOf(spec).cellCount; cell++) {
      // Only one button takes part in tabbing. The arrow keys reach the others.
      const button = element("button", { type: "button", tabindex: cell === 0 ? "0" : "-1" });
      button.addEventListener("click", () => handlers.onSelect(cell));
      button.addEventListener("focus", () => {
        for (const other of this.buttons) other.tabIndex = other === button ? 0 : -1;
        handlers.onFocus(cell);
      });
      button.addEventListener("blur", () => handlers.onFocus(null));
      button.addEventListener("keydown", (event) => this.moveFocus(event, cell));
      this.buttons.push(button);
      layers[toCoordinates(spec, cell).layer].append(button);
    }
    this.root.append(...layers);
  }

  update(state: GameState, names: Readonly<Record<Player, string>>, isInteractive: boolean): void {
    this.buttons.forEach((button, cell) => {
      const player = state.cells[cell];
      const { column, row, layer } = toCoordinates(this.spec, cell);
      const place = `row ${row + 1}, column ${column + 1}`;
      const position = this.spec.dimensions === 3 ? `Layer ${layer + 1}, ${place}` : place;
      const contents = player === null ? "empty" : names[player];
      const isLast = state.moves.at(-1) === cell;
      const label = `${position}, ${contents}${isLast ? ", latest move" : ""}`;
      button.setAttribute("aria-label", label[0].toUpperCase() + label.slice(1));
      button.setAttribute("aria-disabled", String(!isInteractive || player !== null));
      button.textContent = player === null ? "" : player === 0 ? "✕" : "◯";
    });
  }

  private moveFocus(event: KeyboardEvent, cell: number): void {
    const at = toCoordinates(this.spec, cell);
    const last = this.spec.size - 1;
    const step = (value: number, change: number) => Math.min(last, Math.max(0, value + change));
    const isCube = this.spec.dimensions === 3;
    const targets: Record<string, typeof at> = {
      ArrowLeft: { ...at, column: step(at.column, -1) },
      ArrowRight: { ...at, column: step(at.column, 1) },
      ArrowUp: { ...at, row: step(at.row, -1) },
      ArrowDown: { ...at, row: step(at.row, 1) },
      ...(isCube && {
        PageUp: { ...at, layer: step(at.layer, -1) },
        PageDown: { ...at, layer: step(at.layer, 1) },
      }),
    };
    const target = targets[event.key];
    if (!target) return;
    event.preventDefault();
    this.buttons[toCell(this.spec, target)].focus();
  }
}
