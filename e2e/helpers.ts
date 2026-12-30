import { expect, type Locator, type Page } from "@playwright/test";

export interface GameChoices {
  board?: "2D square" | "3D cube";
  size?: string;
  opponent?: "Computer" | "Two players";
  level?: string;
  aiFirst?: boolean;
}

export async function startGame(page: Page, choices: GameChoices = {}): Promise<void> {
  await page.goto("./");
  const pick = (group: string, name: string) =>
    page.getByRole("group", { name: group }).getByRole("radio", { name, exact: true }).check();
  if (choices.board) await pick("Board", choices.board);
  if (choices.size) await pick("Size", choices.size);
  if (choices.opponent) await pick("Opponent", choices.opponent);
  if (choices.level) await pick("Difficulty", choices.level);
  if (choices.aiFirst) await pick("First move", "Computer");
  await page.getByRole("button", { name: "Start game" }).click();
}

export const status = (page: Page): Locator => page.getByRole("status");
export const cells = (page: Page): Locator => page.locator(".cell-grid button");
export const canvas = (page: Page): Locator => page.locator(".board canvas");

export async function playWithKeyboard(page: Page, cell: number): Promise<void> {
  await cells(page).nth(cell).focus();
  await page.keyboard.press("Enter");
}

/** Clicks a point on the canvas, measured from its centre in pixels. */
export async function clickCanvas(page: Page, dx = 0, dy = 0): Promise<void> {
  const box = await canvas(page).boundingBox();
  if (!box) throw new Error("The board is not visible");
  await page.mouse.click(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy);
}

export async function stoneCount(page: Page): Promise<number> {
  return page
    .locator(".cell-grid")
    .evaluate((grid) => [...grid.querySelectorAll("button")].filter((b) => b.textContent).length);
}

/** Plays the first empty cell each turn until the game ends. */
export async function playToTheEnd(page: Page): Promise<string> {
  for (;;) {
    // Either it is our turn, or the game is over. An AI move may take 5 seconds.
    await expect(status(page)).toHaveText(/Your turn|win|draw/, { timeout: 10_000 });
    const text = (await status(page).textContent()) ?? "";
    if (text !== "Your turn") return text;
    const cell = await page
      .locator(".cell-grid")
      .evaluate((grid) =>
        [...grid.querySelectorAll("button")].findIndex((button) => !button.textContent),
      );
    const before = await stoneCount(page);
    await playWithKeyboard(page, cell);
    await expect.poll(() => stoneCount(page)).toBeGreaterThan(before);
  }
}
