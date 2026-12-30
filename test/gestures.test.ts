import "./dom.ts";
import { beforeEach, expect, test } from "bun:test";
import { Gestures } from "../src/view/gestures.ts";

let log: string[];
let target: HTMLElement;

beforeEach(() => {
  log = [];
  target = document.createElement("div");
  new Gestures(target, {
    onClick: (x, y) => log.push(`click ${x},${y}`),
    onHover: (point) => log.push(point ? `hover ${point.x},${point.y}` : "leave"),
    onDrag: (dx, dy) => log.push(`drag ${dx},${dy}`),
    onZoom: (factor) => log.push(`zoom ${factor.toFixed(2)}`),
  });
});

function send(
  type: string,
  clientX: number,
  clientY: number,
  pointerId = 1,
  pointerType = "mouse",
) {
  target.dispatchEvent(
    new PointerEvent(type, { clientX, clientY, pointerId, pointerType, button: 0 }),
  );
}

test("a press without movement is a click", () => {
  send("pointerdown", 10, 10);
  send("pointerup", 10, 10);
  expect(log).toEqual(["click 10,10"]);
});

test("a slightly shaky press is still a click", () => {
  send("pointerdown", 10, 10);
  send("pointermove", 13, 12);
  send("pointerup", 13, 12);
  expect(log).toEqual(["click 13,12"]);
});

test("a drag rotates and never clicks, even if it returns to its start", () => {
  send("pointerdown", 10, 10);
  send("pointermove", 40, 10);
  send("pointermove", 10, 10);
  send("pointerup", 10, 10);
  expect(log).toEqual(["leave", "drag 30,0", "drag -30,0"]);
});

test("two fingers zoom and never click", () => {
  send("pointerdown", 0, 0, 1, "touch");
  send("pointerdown", 100, 0, 2, "touch");
  send("pointermove", 200, 0, 2, "touch");
  send("pointerup", 200, 0, 2, "touch");
  send("pointerup", 0, 0, 1, "touch");
  expect(log).toEqual(["zoom 2.00"]);
});

test("only a mouse hovers", () => {
  send("pointermove", 5, 5, 1, "touch");
  expect(log).toEqual([]);
  send("pointermove", 5, 5);
  expect(log).toEqual(["hover 5,5"]);
});
