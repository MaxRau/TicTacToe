import { join, normalize, sep } from "node:path";

// Serves dist/ under the same path that GitHub Pages uses.
const BASE = "/TicTacToe/";
const root = join(import.meta.dir, "..", "dist");

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT ?? 4173),
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    if (!path.startsWith(BASE)) return new Response("Not found", { status: 404 });
    const file = normalize(join(root, path.slice(BASE.length) || "index.html"));
    if (!file.startsWith(root + sep)) return new Response("Not found", { status: 404 });
    const body = Bun.file(file);
    return (await body.exists()) ? new Response(body) : new Response("Not found", { status: 404 });
  },
});
console.log(`Serving http://127.0.0.1:${server.port}${BASE}`);
