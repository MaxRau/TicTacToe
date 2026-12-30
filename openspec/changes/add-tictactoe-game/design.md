# Design

## Context

See `proposal.md` for motivation. The constraints that shape the approach are:

- GitHub Pages serves static files only, so rendering and AI both run in the browser. The site lives under `/TicTacToe/`, not at a domain root.
- The repository has no application code, so there is nothing to migrate.
- Bun 1.4.5 is installed on the development machine. Node.js is not, and the user prefers not to add a second runtime.
- Perfect play differs greatly in difficulty between boards, so one algorithm does not fit all of them.

## Goals / Non-Goals

**Goals:**

- One rules engine and one renderer for all six boards.
- Rules and AI that run without a browser, so `bun test` can cover them directly.
- A perfect-play claim only where it can be checked by search or proof.

**Non-Goals:**

- Proving anything about 5x5x5.
- Perfect play from positions the AI would never reach. Games always start from an empty board and there is no undo.
- A UI framework or a general-purpose game engine.

## Decisions

### Code layout

| Path | Contents |
| --- | --- |
| `src/game/` | Board geometry, winning lines, moves, results. No browser code. |
| `src/ai/` | Difficulty levels, solvers, opening book, worker entry point. No browser code outside the worker file. |
| `src/ui/` | Menu, status, controls, accessible cell grid, game controller. |
| `src/view/` | Three.js scene, camera and picking. |
| `scripts/` | Build, local static server, and opening book generator. |
| `test/` | Unit and UI tests, run by `bun test`. |
| `e2e/` | Playwright tests, named `*.e2e.ts` so that `bun test` does not pick them up. |

### Rules: one engine based on lines

A board is a flat array of `size ^ dimensions` cells. Its winning lines are generated once from the size and dimensions, along with an index from each cell to the lines through it. A move then checks only the lines through that cell. Separate 2D and 3D engines would duplicate the same logic.

### Rendering: Three.js on WebGL

WebGL works on GitHub Pages because all drawing happens in the visitor's browser. Three.js supplies the camera, rotation controls and hit testing.

- **Raw WebGL** would mean writing all of that by hand.
- **CSS 3D transforms** have no real spheres and make interior cells hard to select.
- **WebGPU** has narrower browser support and offers no benefit at this scale.

Flat boards use the same scene with a fixed camera facing the board.

### Selecting cells in a cube

Cells are drawn as small, spaced, translucent markers, so interior cells can be seen between outer ones. A layer control isolates one layer: other layers fade and are ignored by hit testing. A press that moves more than a few pixels counts as a rotation, not a selection.

### Accessible cell grid

A grid of real HTML buttons, one per cell, sits alongside the canvas and shares its game controller. It is visually hidden until focused. It provides keyboard and screen reader play, and gives Playwright stable elements to click. A few end-to-end tests also click the canvas itself, so picking is covered too.

### UI: plain TypeScript and DOM

The interface is one menu, a status line and a few controls. A framework would add more setup than it saves. UI tests run in `bun test` with happy-dom, with the 3D view replaced by a stub.

### AI runs in a web worker

Search would otherwise freeze rotation. The controller sends the position, level and a request number, and ignores any reply whose number is out of date. Restarting or leaving a game terminates the worker's current search.

The AI takes its random generator and search budget as inputs. Tests use a fixed seed and a node limit, so they do not depend on machine speed. The browser uses a time limit below the 5 seconds allowed.

### Difficulty levels

- **Easy**: a random empty cell.
- **Medium**: win, else block, else a random empty cell.
- **Hard**: win, else block, else create a double threat. After that, it uses a depth-limited alpha-beta search on 3x3 and on cubes, shallow enough on 3x3 that a person can still win. On 4x4 and 5x5 it plays out many simple games from each move and picks the most successful one. Most games on these boards are drawn, and measurements showed that alpha-beta never beat Medium on 5x5, while simulated games did.
- **Perfect / Expert**: depends on the board, as below.

### Perfect play by board

No simple greedy rule plays every board perfectly. Small boards can be solved during play, 5x5 has a simple drawing strategy, and 4x4x4 needs stored moves.

| Board | Result with best play | Method |
| --- | --- | --- |
| 3x3 | Draw | Full search during play |
| 4x4 | Draw | Full alpha-beta search during play |
| 5x5 | Draw | Pairing strategy, plus a search for wins |
| 3x3x3 | First player wins | Alpha-beta search during play, deepening one move at a time |
| 4x4x4 | First player wins | Precomputed opening book, plus threat search |
| 5x5x5 | Not known to us | Time-limited search, named Expert |

**3x3, 4x4 and 3x3x3.** A prototype on the development machine solved 4x4 from an empty board in about 65 ms (170,000 positions), and found the 3x3x3 forced win in about 1 ms. No stored moves are needed. The search follows forced blocks, stops when no line can still be completed, and caches positions. Deepening one move at a time gives the exact distance to a win or loss, which the "delay the loss" requirement needs.

**5x5.** The 24 cells around the centre split into 12 pairs, one pair for each of the 12 lines:

```
11  1  8  1 12
 6  2  2  9 10
 3  7  *  9  3
 6  7  4  4 10
12  5  8  5 11
```

Whenever the opponent takes one cell of a pair, the AI takes the other, so the opponent can never fill a line. A script confirmed that every line contains both cells of its own pair. If the partner cell is already taken, or the opponent took the centre, the AI has a free move and uses it for the move that does best in simulated games. The AI departs from the pairing only to play a win that search has proved.

**4x4x4.** This board, sold as Qubic, is a known first-player win, first shown by computer in 1980. Full search is impractical, but most positions fall quickly to a threat search: a series of moves that each threaten a line, forcing every reply until two threats exist at once.

- An offline script builds the book for the AI moving first. It uses proof-number search, which keeps expanding the position that looks cheapest to prove, until threat search finds a forced win on every branch. Most positions are proven on one core in seconds. The few hard ones are split across all cores.
- Positions are stored once per symmetry class. The board has 192 symmetries, which keeps the book small.
- The script can save its progress and resume.
- A separate verifier walks the finished book, tries every opponent reply, and confirms that each branch ends in a win.
- During play, the AI first looks for a quick forced win with the same node limit as the script, and then looks in the book. The two always agree on which positions the book has to cover.
- When the opponent starts, there is no book. The AI uses threat search to attack, checks its moves against the opponent's threat sequences, and otherwise relies on alpha-beta. A flawless opponent can beat it, as theory requires.

**5x5x5.** Expert uses the same threat search and time-limited alpha-beta, with a larger budget than Hard.

### Build and tools

- `bun build` bundles the page. The worker is a separate entry point with a fixed file name, because it is loaded by URL at runtime. All URLs are relative, so the site works under any path.
- Biome handles linting and formatting in a single dependency. ESLint with Prettier would need several.
- TypeScript runs in strict mode, for checking only.
- Playwright runs under Bun with `bun x --bun playwright test`. Playwright officially supports only Node.js, but a trial of 100 parallel runs on Windows passed, and failures were reported correctly. It tests the production build served under `/TicTacToe/`, using Chromium with software WebGL so that it works on machines without a GPU.

### Delivery: one workflow, two jobs

The `check` job runs every check and uploads the tested `dist/` folder. The `deploy` job depends on it, runs only for pushes to `main`, and publishes that same folder with GitHub's official Pages actions. Only `deploy` receives permission to publish. Pushing to a `gh-pages` branch was rejected because it stores build output in git.

## Risks / Trade-offs

- **[The 4x4x4 book may take too long to generate, or grow too large]** → Build it early, straight after the solvers, with a limit of 8 hours of computing and 1 MB compressed. If it exceeds either limit, stop and ask the user whether to rename this level to Expert, and update the specs first.
- **[Threat search may run out of time in a 4x4x4 position from the book]** → The verifier uses the browser's search code with a fixed node limit. Any position that exceeds the limit is expanded further in the book.
- **[Perfect always wins when it starts on 3x3x3 or 4x4x4, which may frustrate players]** → The player moves first by default, and the menu notes that the first player has a winning strategy.
- **[Software WebGL is slow in automated tests]** → Keep canvas clicks to a few tests and use the accessible grid for the rest.
- **[Playwright does not officially support Bun]** → Pin the Bun and Playwright versions, so an update cannot break the tests unnoticed. If they become unreliable, run the same tests under Node.js; the test files would not change.
- **[Tests between AI levels depend on chance]** → Use fixed seeds and enough games for a clear margin.

## Migration Plan

1. In the repository settings, set Pages to deploy from GitHub Actions. This is a one-time manual step for the repository owner.
2. Merge to `main`. The workflow publishes the site.
3. To roll back, revert the commit on `main`, or re-run the deploy job of an earlier successful run while its artifact is still kept.
