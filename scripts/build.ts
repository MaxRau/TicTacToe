import { rm } from "node:fs/promises";

// The page and the AI worker are separate bundles. The worker keeps a fixed
// name because the page loads it by URL. Every URL is relative, so the site
// works under any path.
await rm("dist", { recursive: true, force: true });
const shared = { outdir: "dist", target: "browser", minify: true } as const;
await Bun.build({ ...shared, entrypoints: ["src/index.html"], publicPath: "./" });
await Bun.build({ ...shared, entrypoints: ["src/ai/worker.ts"], naming: "ai-worker.js" });
console.log("Built dist/");
