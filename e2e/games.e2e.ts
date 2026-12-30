import { expect, test } from "@playwright/test";
import { playToTheEnd, startGame, status } from "./helpers.ts";

const games = [
  { board: "2D square", size: "3×3", level: "Easy" },
  { board: "2D square", size: "3×3", level: "Perfect", aiFirst: true },
  { board: "2D square", size: "4×4", level: "Medium" },
  { board: "2D square", size: "4×4", level: "Perfect" },
  { board: "2D square", size: "5×5", level: "Hard" },
  { board: "2D square", size: "5×5", level: "Perfect" },
  { board: "3D cube", size: "3×3×3", level: "Medium" },
  { board: "3D cube", size: "3×3×3", level: "Perfect", aiFirst: true },
  { board: "3D cube", size: "4×4×4", level: "Hard" },
  { board: "3D cube", size: "4×4×4", level: "Perfect", aiFirst: true },
  { board: "3D cube", size: "5×5×5", level: "Easy" },
  { board: "3D cube", size: "5×5×5", level: "Expert" },
] as const;

for (const game of games) {
  const starts = "aiFirst" in game ? "AI first" : "player first";
  test(`${game.size} against ${game.level}, ${starts}`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("response", (response) => {
      if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
    });
    await startGame(page, game);
    const result = await playToTheEnd(page);
    expect(result).toMatch(/^(You win!|Computer wins|It’s a draw)$/);
    if (game.level === "Perfect" && game.board === "2D square") expect(result).not.toBe("You win!");
    if (game.level === "Perfect" && game.board === "3D cube") expect(result).toBe("Computer wins");
    await expect(status(page)).toHaveText(result);
    expect(problems).toEqual([]);
  });
}
