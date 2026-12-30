import { expect, type Page, test } from "@playwright/test";
import {
  canvas,
  cells,
  clickCanvas,
  playWithKeyboard,
  startGame,
  status,
  stoneCount,
} from "./helpers.ts";

const twoPlayers = { opponent: "Two players" } as const;
const cube3 = { ...twoPlayers, board: "3D cube", size: "3×3×3" } as const;

async function drag(page: Page, dx: number, dy: number): Promise<void> {
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error("The board is not visible");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

const picture = async (page: Page) => (await canvas(page).screenshot()).toString("base64");

test("clicking the board places a stone, and clicking it again does nothing", async ({ page }) => {
  await startGame(page, twoPlayers);
  await clickCanvas(page);
  await expect(cells(page).nth(4)).toHaveAccessibleName(/Player 1/);
  await clickCanvas(page);
  await expect(status(page)).toHaveText("Player 2’s turn");
  expect(await stoneCount(page)).toBe(1);
});

test("the cell under the mouse is highlighted", async ({ page }) => {
  await startGame(page, twoPlayers);
  await page.mouse.move(1, 1);
  const before = await picture(page);
  await canvas(page).hover();
  await expect(canvas(page)).toHaveCSS("cursor", "pointer");
  await expect.poll(() => picture(page)).not.toBe(before);
});

test("isolating a layer lets a click reach the centre of the cube", async ({ page }) => {
  await startGame(page, cube3);
  await page.getByRole("radio", { name: "2", exact: true }).check();
  await clickCanvas(page);
  await expect(cells(page).nth(13)).toHaveAccessibleName(
    "Layer 2, row 2, column 2, Player 1, latest move",
  );
});

test("dragging rotates the cube without placing a stone, and the view resets", async ({ page }) => {
  await startGame(page, cube3);
  await page.mouse.move(1, 1);
  const start = await picture(page);
  await drag(page, 120, 60);
  await page.mouse.move(1, 1);
  await expect.poll(() => picture(page)).not.toBe(start);
  expect(await stoneCount(page)).toBe(0);
  await canvas(page).hover();
  await page.mouse.wheel(0, -300);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect.poll(() => picture(page)).toBe(start);
});

test("two players finish a game, then restart", async ({ page }) => {
  await startGame(page, twoPlayers);
  for (const cell of [0, 3, 1, 4, 2]) await playWithKeyboard(page, cell);
  await expect(status(page)).toHaveText("Player 1 wins");
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(status(page)).toHaveText("Player 1’s turn");
  expect(await stoneCount(page)).toBe(0);
});

test("the cube turns smoothly while the AI is thinking", async ({ page }) => {
  await startGame(page, { board: "3D cube", size: "5×5×5", level: "Expert", aiFirst: true });
  // The opening move is instant, so the second one is the first that takes time.
  await expect(status(page)).toHaveText("Your turn");
  const free = (await cells(page).nth(0).textContent()) ? 1 : 0;
  await playWithKeyboard(page, free);
  await expect(status(page)).toHaveText("Computer is thinking…");
  const before = await picture(page);
  // Counts the longest pause between frames while dragging.
  const longestPause = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        let last = start;
        let longest = 0;
        const tick = () => {
          const now = performance.now();
          longest = Math.max(longest, now - last);
          last = now;
          if (now - start > 1000) resolve(longest);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  await drag(page, 100, 40);
  expect(await longestPause).toBeLessThan(500);
  await expect(status(page)).toHaveText("Computer is thinking…");
  expect(await picture(page)).not.toBe(before);
  expect(await stoneCount(page)).toBe(2);
  await expect(status(page)).toHaveText("Your turn", { timeout: 10_000 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  const fits = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  for (const size of ["3×3×3", "5×5×5"]) {
    test(`the menu and a ${size} game fit, and touch works`, async ({ page }) => {
      await page.goto("./");
      expect(await fits(page)).toBe(true);
      await startGame(page, { ...cube3, size });
      await page.getByRole("radio", { name: size === "3×3×3" ? "2" : "3", exact: true }).check();
      expect(await fits(page)).toBe(true);
      const box = await canvas(page).boundingBox();
      if (!box) throw new Error("The board is not visible");
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(status(page)).toHaveText("Player 2’s turn");
      await cells(page).nth(0).focus();
      expect(await fits(page)).toBe(true);
    });
  }
});

test("explains when 3D graphics are not available", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await startGame(page);
  await expect(page.getByRole("alert")).toContainText("do not support the 3D graphics");
});
