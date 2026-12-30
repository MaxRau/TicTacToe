# Tasks

## 1. Project setup

- [x] 1.1 Create `package.json`, strict `tsconfig.json`, `.gitignore` and the folders from `design.md`; verify `bun install` succeeds and writes a lockfile
- [x] 1.2 Add Biome with `lint` and `format` scripts; verify `bun run lint` passes and fails on a deliberate violation
- [x] 1.3 Add `typecheck` and `test` scripts and happy-dom setup; verify a sample unit test and a sample DOM test pass, and that `bun test` ignores `e2e/`
- [x] 1.4 Add a placeholder page, the `build` script with a separate worker entry point, and a static server that serves `dist/` under `/TicTacToe/`; verify the page loads there and receives a reply from the worker
- [x] 1.5 Add Playwright with Chromium and software WebGL, run under Bun; verify that tests pass repeatedly against the served build and that a failing test is reported. If Bun proves unreliable, ask the user before installing Node.js
- [x] 1.6 Write the README with prerequisites and a command for each check; verify every documented command runs as written

## 2. Automated checks and publishing

- [x] 2.1 Add the workflow's `check` job for pull requests and pushes to `main`, running lint, type checks, `bun test`, build and end-to-end tests; verify that each step runs the same script as the README
- [x] 2.2 Add the `deploy` job for `main` only, publishing the folder uploaded by `check`; verify by review that it depends on `check` and that only it has publishing permissions
- [x] 2.3 Document the one-time Pages setting in the README and ask the user to apply it; verify that the setting is active
- [ ] 2.4 With the user's approval, push a branch and open a pull request; verify that checks run and nothing is published, and that a deliberate test failure marks the run as failed

## 3. Game rules

- [x] 3.1 Implement board geometry and winning lines; verify tests confirm line counts of 8, 10, 12, 49, 76 and 109
- [x] 3.2 Implement moves, turns and rejection of illegal moves; verify tests cover occupied cells, finished games and interior cells
- [x] 3.3 Implement win and draw detection with all completed lines; verify tests cover each line direction, a double line, a full-board draw and a win on the last cell

## 4. Easy, Medium and Hard AI

- [x] 4.1 Add the AI interface with a seeded random generator and search budget, and implement Easy; verify tests show legal, varied and repeatable moves
- [x] 4.2 Implement Medium; verify tests on all six boards show that it takes wins and blocks single threats
- [x] 4.3 Implement alpha-beta search with cached positions; verify that it agrees with a simple unoptimised minimax on random late-game positions
- [x] 4.4 Implement Hard; verify tests show that it creates available double threats, wins more games than it loses against Medium on every board, and can be beaten on 3x3
- [x] 4.5 Implement the worker with request numbers and cancellation; verify a test shows that outdated replies are ignored

## 5. Perfect and Expert AI

- [x] 5.1 Implement Perfect on 3x3; verify a test plays every opponent line from both sides without a loss
- [x] 5.2 Implement Perfect on 4x4; verify that it never loses to seeded opponents of every level, converts every forced win in a set of test positions, and answers within 5 seconds from an empty board
- [x] 5.3 Implement Perfect on 5x5 with the pairing table; verify a test proves that every line contains its own pair, and that seeded games against every level end without a loss
- [x] 5.4 Implement Perfect on 3x3x3 with distance to win or loss; verify a test plays every opponent reply when Perfect starts and always wins, and that lost positions are delayed as long as an independent search allows
- [x] 5.5 Implement threat search; verify that every sequence it finds on 4x4x4 test positions wins against all replies
- [x] 5.6 Write the 4x4x4 book generator with symmetry reduction and resumable progress, and run it; verify that it finishes within 8 hours and 1 MB compressed. If not, stop and ask the user as described in `design.md`
- [x] 5.7 Write the book verifier and commit the book; verify that it reports a win for every opponent reply under the browser's node limit, and document how to regenerate the book
- [x] 5.8 Implement Perfect on 4x4x4 using the book when starting and threat search when second; verify seeded tests win every game when starting and convert positions with a forced threat sequence when second
- [x] 5.9 Implement Expert on 5x5x5; verify that it meets Hard's tests and does not lose more games than it wins against Hard over a seeded series
- [x] 5.10 Measure the slowest move for each level and board in the browser worker; verify that all are under 5 seconds and record the results in the README

## 6. Board view

- [x] 6.1 Build the Three.js scene for flat and cube boards, with stones that differ by marking as well as colour; verify by viewing all six boards in the browser
- [x] 6.2 Add rotation, limited zoom and view reset; verify unit tests cover telling a drag from a click, and a browser check confirms that dragging places no stone
- [x] 6.3 Add hover highlighting and selection by click and tap; verify a Playwright test places a stone by clicking the canvas
- [x] 6.4 Add layer isolation; verify a Playwright test places a stone in the centre of 3x3x3 by clicking the canvas
- [x] 6.5 Add the last move marker and winning line highlight; verify with view tests and a browser check
- [x] 6.6 Add the message for missing WebGL; verify with a Playwright test that disables WebGL

## 7. Menu and game flow

- [x] 7.1 Build the menu with defaults, options that depend on the opponent, the Expert note and the first-player note; verify UI tests cover each `game-flow` menu scenario
- [x] 7.2 Build the game controller connecting rules, AI worker and view; verify UI tests cover AI-first games, two-player games and blocked input during the AI's turn
- [x] 7.3 Add turn status, results, restart and return to menu; verify UI tests cover leaving a game while the AI is thinking
- [x] 7.4 Add the accessible cell grid and announcements; verify UI tests cover cell descriptions, and a full game can be played by keyboard
- [x] 7.5 Style the interface for screens from 360 pixels wide; verify with Playwright at 360 pixels that nothing scrolls sideways and a stone can be placed by touch

## 8. Integration checks

- [x] 8.1 Add end-to-end tests that go through the menu and finish a game against the AI on every board, covering every level at least once; verify they pass against the production build
- [x] 8.2 Add end-to-end tests for a two-player game, restarting, and rotating a cube while the AI thinks; verify they pass against the production build
- [ ] 8.3 Run every check from a fresh clone by following the README; verify that all pass
- [ ] 8.4 With the user's approval, merge to `main`; verify that the public site loads without missing files and a full game against the AI can be played there
