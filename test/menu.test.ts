import { expect, test } from "bun:test";
import { openApp } from "./ui-helpers.ts";

test("starts a 3x3 game against Medium with the player first by default", () => {
  const app = openApp();
  app.press("Start game");
  expect(app.view().spec).toEqual({ dimensions: 2, size: 3 });
  expect(app.text(".status")).toBe("Your turn");
  app.view().select(4);
  expect(app.worker().requests[0]).toMatchObject({ level: "medium", moves: [4] });
});

test("starts the chosen cube", () => {
  const app = openApp();
  app.choose("dimensions", "3");
  app.choose("size", "4");
  app.press("Start game");
  expect(app.view().spec).toEqual({ dimensions: 3, size: 4 });
});

test("shows sizes that match the kind of board", () => {
  const app = openApp();
  expect(app.labels("size")).toEqual(["3×3", "4×4", "5×5"]);
  app.choose("dimensions", "3");
  expect(app.labels("size")).toEqual(["3×3×3", "4×4×4", "5×5×5"]);
});

test("hides the AI options for two players, and brings them back", () => {
  const app = openApp();
  app.choose("level", "hard");
  app.choose("opponent", "person");
  expect(app.labels("level")).toEqual([]);
  expect(app.labels("first")).toEqual([]);
  app.choose("opponent", "ai");
  expect(app.chosen("level")).toBe("hard");
});

test("lets the AI move first", () => {
  const app = openApp();
  app.choose("first", "ai");
  app.press("Start game");
  expect(app.text(".status")).toBe("Computer is thinking…");
  expect(app.worker().requests[0].moves).toEqual([]);
});

test("Perfect becomes Expert on 5x5x5, with an honest note", () => {
  const app = openApp();
  app.choose("dimensions", "3");
  app.choose("level", "perfect");
  expect(app.labels("level")).toEqual(["Easy", "Medium", "Hard", "Perfect"]);
  expect(app.text(".note")).toContain("Whoever moves first can always win");
  app.choose("size", "5");
  expect(app.labels("level")).toEqual(["Easy", "Medium", "Hard", "Expert"]);
  expect(app.chosen("level")).toBe("perfect");
  expect(app.text(".note")).toContain("very strong, but not proven perfect");
});

test("keeps keyboard focus on the choice just made", () => {
  const app = openApp();
  const input = app.root.querySelector<HTMLInputElement>('[name="size"][value="4"]');
  input?.focus();
  input?.click();
  const focused = document.activeElement as HTMLInputElement;
  expect([focused.name, focused.value]).toEqual(["size", "4"]);
});
