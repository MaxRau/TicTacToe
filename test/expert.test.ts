import { expect, test } from "bun:test";
import { cube, playSeries } from "./helpers.ts";

test("expert does not lose more than it wins against hard on 5x5x5", () => {
  const { wins, losses } = playSeries(cube(5), "perfect", "hard", 10);
  expect(wins).toBeGreaterThanOrEqual(losses);
}, 120_000);
