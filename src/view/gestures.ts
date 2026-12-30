/** How far a pointer may move, in pixels, and still count as a click. */
const CLICK_TOLERANCE = 6;

export interface GestureHandlers {
  onClick(x: number, y: number): void;
  /** A pointer moves without being pressed. Null when it leaves. */
  onHover(point: { x: number; y: number } | null): void;
  onDrag(dx: number, dy: number): void;
  /** Above 1 zooms in, below 1 zooms out. */
  onZoom(factor: number): void;
}

interface Pointer {
  x: number;
  y: number;
}

/** Turns pointer events into clicks, drags and zooms. A drag never ends in a click. */
export class Gestures {
  private readonly element: HTMLElement;
  private readonly handlers: GestureHandlers;
  private readonly pressed = new Map<number, Pointer>();
  private start: Pointer = { x: 0, y: 0 };
  private isDragging = false;
  private readonly abort = new AbortController();

  constructor(element: HTMLElement, handlers: GestureHandlers) {
    this.element = element;
    this.handlers = handlers;
    const { signal } = this.abort;
    element.addEventListener("pointerdown", (event) => this.down(event), { signal });
    element.addEventListener("pointermove", (event) => this.move(event), { signal });
    element.addEventListener("pointerup", (event) => this.up(event), { signal });
    element.addEventListener("pointercancel", (event) => this.cancel(event), { signal });
    element.addEventListener("pointerleave", () => handlers.onHover(null), { signal });
    element.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        handlers.onZoom(Math.exp(-event.deltaY * 0.001));
      },
      { signal, passive: false },
    );
  }

  dispose(): void {
    this.abort.abort();
  }

  private down(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.element.setPointerCapture?.(event.pointerId);
    this.pressed.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pressed.size === 1) {
      this.start = { x: event.clientX, y: event.clientY };
      this.isDragging = false;
    } else {
      // A second finger means zooming, so this can no longer be a click.
      this.isDragging = true;
    }
  }

  private move(event: PointerEvent): void {
    const point = { x: event.clientX, y: event.clientY };
    const previous = this.pressed.get(event.pointerId);
    if (!previous) {
      if (event.pointerType === "mouse") this.handlers.onHover(point);
      return;
    }
    if (!this.isDragging && distance(this.start, point) <= CLICK_TOLERANCE) return;
    if (!this.isDragging) {
      this.isDragging = true;
      this.handlers.onHover(null);
    }
    const other = [...this.pressed].find(([id]) => id !== event.pointerId)?.[1];
    this.pressed.set(event.pointerId, point);
    if (other) {
      this.handlers.onZoom(distance(other, point) / Math.max(1, distance(other, previous)));
    } else {
      this.handlers.onDrag(point.x - previous.x, point.y - previous.y);
    }
  }

  private up(event: PointerEvent): void {
    if (!this.pressed.delete(event.pointerId)) return;
    if (this.pressed.size === 0 && !this.isDragging) {
      this.handlers.onClick(event.clientX, event.clientY);
    }
  }

  private cancel(event: PointerEvent): void {
    this.pressed.delete(event.pointerId);
    this.isDragging = true;
  }
}

function distance(a: Pointer, b: Pointer): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
