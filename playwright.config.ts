import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 60_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 6,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173/TicTacToe/",
    trace: "retain-on-failure",
    // Software WebGL, so the tests also run on machines without a GPU.
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "bun scripts/serve.ts",
    url: "http://127.0.0.1:4173/TicTacToe/",
    reuseExistingServer: !process.env.CI,
  },
});
