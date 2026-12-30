import { expect, test } from "bun:test";

test("fails on purpose, to check that CI reports it", () => {
  expect(true).toBe(false);
});
