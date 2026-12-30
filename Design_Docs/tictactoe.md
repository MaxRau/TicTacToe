# Description

# Set up Bun
Install bun if needed. Set up bun test directory, deps

# Set up Github
Set up a github CI file, that runs bun lint, type checks, tests, etc, and if successful uploads game to github pages

# Features
- 2D or 3D TicTactoe
- Variant sizes (3x3, 4x4, 5x5)
- 3D Tictactoe is a XbyXbyX rotatable cube, players can place spherical stone into any section. 3 in a row in any direction wins
- AI Difficulties: Easy, Medium, Hard, Perfect. Perfect AI should play optimally (solved problem, discuss if theres a simple known greedy approach or algorithm, or precompute moves and store)

# UI
- 3D graphics in browser but still renderable on github pages? What are options here? WebGL etc?
- Simple menu

# Testing 
Unit tests via bun for AI engines and other features
UI tests for TS frontend components
E2E tests using playwright to go through menus, start and play through games with AI