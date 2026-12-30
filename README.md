# Tic-tac-toe

Tic-tac-toe in the browser, on flat boards (3×3, 4×4, 5×5) and rotatable cubes (3×3×3, 4×4×4, 5×5×5). Play against the computer or a friend on the same screen. Fill a complete straight line to win.

Play it at <https://maxrau.github.io/TicTacToe/>.

## Playing on a cube

- Drag to rotate, and scroll or pinch to zoom.
- Use **Layer** to isolate one layer when you want to reach a cell inside the cube.
- With a keyboard, press Tab until the board of buttons appears. Move with the arrow keys, change layer with Page Up and Page Down, and press Enter to place a stone.

## Development

You need [Bun](https://bun.com) 1.4.5. Node.js is not required.

```sh
bun install
bun run e2e:install   # downloads the browser for the end-to-end tests, once
```

To play your local version, run `bun run build`, then `bun run serve`, and open <http://127.0.0.1:4173/TicTacToe/>.

These are the checks that GitHub runs on every pull request:

| Check                               | Command                                               |
| ----------------------------------- | ----------------------------------------------------- |
| Lint and formatting                 | `bun run lint` (`bun run format` fixes most problems) |
| Type checks                         | `bun run typecheck`                                   |
| Unit and UI tests                   | `bun run test`                                        |
| Production build                    | `bun run build`                                       |
| End-to-end tests, against the build | `bun run e2e`                                         |

Playwright officially supports only Node.js. It works under the pinned Bun and Playwright versions, so run the end-to-end tests several times when you upgrade either one.

## Publishing

Every push to `main` that passes the checks is published to GitHub Pages. This needs one setting, once: in the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**.

## How the computer plays

| Level   | How it chooses                                          |
| ------- | ------------------------------------------------------- |
| Easy    | At random                                               |
| Medium  | Completes a line or blocks one; otherwise at random     |
| Hard    | Also creates double threats and looks a few moves ahead |
| Perfect | Best possible play, except as noted below               |

Perfect works differently on each board:

- **3×3, 4×4 and 3×3×3** are solved completely while you play.
- **5×5** uses a pairing strategy. Every line owns two cells, and whenever you take one, the computer takes the other, so you can never fill a line.
- **4×4×4** is always won by the first player. When the computer starts, it follows a book of proven moves until it can force a win. When you start, it plays strongly, but a flawless player can beat it.
- **5×5×5** has no known practical way to play perfectly. Its top level is called Expert instead.

Slowest move measured in a browser, on a desktop computer (three games per level):

| Board | Easy   | Medium | Hard   | Perfect / Expert |
| ----- | ------ | ------ | ------ | ---------------- |
| 3×3   | 0.01 s | 0.01 s | 0.01 s | 0.01 s           |
| 4×4   | 0.01 s | 0.01 s | 0.02 s | 0.3 s            |
| 5×5   | 0.01 s | 0.01 s | 0.04 s | 0.04 s           |
| 3×3×3 | 0.01 s | 0.01 s | 0.01 s | 0.04 s           |
| 4×4×4 | 0.01 s | 0.01 s | 0.01 s | 1.8 s            |
| 5×5×5 | 0.01 s | 0.01 s | 0.02 s | 1.8 s            |

Long searches stop after 3.5 seconds. To measure again, run `bun run serve` in one terminal and `bun run measure` in another.

### The 4×4×4 book

`src/ai/book-data.ts` is generated. You need to rebuild it only if you change the threat search, the symmetries or the book format:

```sh
bun run book:generate   # uses most processor cores; continues if interrupted
bun run book:verify     # plays every possible reply against the finished book
```
