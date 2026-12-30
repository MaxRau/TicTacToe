# Spec Delta

## Purpose

Takes the player from the menu into a game, through to a result, and on to another game.

## ADDED Requirements

### Requirement: Game setup menu
On opening, the system SHALL show a menu for choosing 2D or 3D, board size (3, 4 or 5), and opponent (AI or local two-player). Every choice SHALL have a default, so that a game can be started immediately.

#### Scenario: Start with defaults
- **WHEN** the player opens the game and starts without changing anything
- **THEN** a 3x3 game against the Medium AI begins, with the player moving first

#### Scenario: Choose a cube
- **WHEN** the player chooses 3D and size 4 and starts
- **THEN** a game begins on the 4x4x4 board

### Requirement: AI game options
When the opponent is the AI, the menu SHALL let the player choose the difficulty and who moves first. These options SHALL be hidden for local two-player games.

#### Scenario: AI moves first
- **WHEN** the player chooses that the AI moves first and starts the game
- **THEN** the AI makes the opening move

#### Scenario: Two-player selected
- **WHEN** the player chooses local two-player
- **THEN** the difficulty and first-move options are not shown

#### Scenario: Top level changes with the board
- **WHEN** Perfect is selected and the player switches to the 5x5x5 board
- **THEN** Expert is selected instead

### Requirement: Local two-player games
In a local two-player game, both players SHALL take turns on the same screen and no AI SHALL move.

#### Scenario: Both sides are played by people
- **WHEN** the first player places a stone in a two-player game
- **THEN** the next stone placed on the same screen belongs to the second player

### Requirement: Turn status
During a game, the system SHALL show whose turn it is, and SHALL show when the AI is thinking. The player SHALL NOT be able to place a stone during the AI's turn.

#### Scenario: AI is thinking
- **WHEN** it is the AI's turn
- **THEN** the status says that the AI is thinking and selecting a cell places no stone

### Requirement: Game result
When a game ends, the system SHALL announce the winner or a draw, and SHALL highlight every winning line on the board.

#### Scenario: Win
- **WHEN** a player completes a line
- **THEN** the result names the winner and the stones of that line are highlighted

#### Scenario: Draw
- **WHEN** the game ends in a draw
- **THEN** the result says so and no line is highlighted

### Requirement: Restart and return to menu
The player SHALL be able to restart with the same setup, or return to the menu, at any time during or after a game. Doing so SHALL discard the current game, including any AI move in progress.

#### Scenario: Play again
- **WHEN** the player restarts
- **THEN** an empty board appears with the same board, opponent, difficulty and starting side

#### Scenario: Leave while the AI is thinking
- **WHEN** the player returns to the menu during the AI's turn and starts a new game
- **THEN** no stone from the earlier game appears on the new board
