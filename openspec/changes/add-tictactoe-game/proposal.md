# Proposal

## Why

The repository holds only a design note (`Design_Docs/tictactoe.md`). This change turns it into a playable browser game: tic-tac-toe on flat boards and rotatable cubes, against AI opponents up to perfect play, published automatically to GitHub Pages.

## What Changes

- Set up a Bun and TypeScript project with linting, type checks, unit tests, UI tests and Playwright end-to-end tests.
- Add game rules for six boards: 3x3, 4x4, 5x5, 3x3x3, 4x4x4 and 5x5x5. A win is a full line: 3, 4 or 5 in a row to match the board size.
- Add AI opponents at Easy, Medium, Hard and Perfect.
- Add local two-player games on one screen.
- Add a simple menu, and a 3D-rendered board. Cubes can be rotated, and spherical stones can be placed in any cell, including interior ones.
- Add a GitHub Actions workflow that runs every check and deploys to GitHub Pages when `main` passes.

Two points differ from the design note:

- **Win length on cubes**: the note says 3 in a row wins in 3D. This change requires a full line, because 3 in a row gives the first player a quick forced win on the larger boards.
- **Top AI level on 5x5x5**: no practical way to guarantee perfect play is known for this board. Its top level is called "Expert" and makes no claim of perfection.

Out of scope: online play, accounts, saved games, undo, and custom win lengths.

## Capabilities

### New Capabilities

- `game-rules`: boards, turns, legal moves, and win and draw detection in 2D and 3D.
- `ai-opponent`: difficulty levels, their playing strength, and response time.
- `game-flow`: the menu, game setup, turn status, results, and restarting.
- `board-view`: drawing the board, rotating cubes, and selecting cells by pointer or keyboard.
- `continuous-delivery`: automated checks and publishing to GitHub Pages.

### Modified Capabilities

None.

## Impact

- **Code**: all new; there is no existing application code.
- **Dependencies**: Three.js at runtime. TypeScript, Biome, happy-dom and Playwright for development.
- **Tooling**: Bun runs everything, including the Playwright tests. Node.js is not needed.
- **Repository settings**: GitHub Pages must be set to deploy from GitHub Actions, a one-time manual step.
- **Generated data**: a precomputed opening book for 4x4x4 is committed to the repository.
