# Spec Delta

## Purpose

Defines how tic-tac-toe is played on every supported board: which boards exist, what counts as a legal move, and how a game ends.

## ADDED Requirements

### Requirement: Supported boards
The system SHALL support flat boards of 3x3, 4x4 and 5x5 cells, and cube boards of 3x3x3, 4x4x4 and 5x5x5 cells. Every board SHALL start empty.

#### Scenario: Flat board
- **WHEN** a game starts on the 4x4 board
- **THEN** the board has 16 empty cells

#### Scenario: Cube board
- **WHEN** a game starts on the 4x4x4 board
- **THEN** the board has 64 empty cells

### Requirement: Alternating turns
Two players SHALL take turns, each placing one stone per turn. A placed stone SHALL never move or be removed during the game.

#### Scenario: Turn passes after a move
- **WHEN** the first player places a stone and the game is not over
- **THEN** it is the second player's turn

### Requirement: Legal moves
The system SHALL accept a move only in an empty cell of a game that is still in progress. On cube boards, any empty cell SHALL be playable, including interior cells. A rejected move SHALL leave the board and the turn unchanged.

#### Scenario: Occupied cell
- **WHEN** a player tries to place a stone in an occupied cell
- **THEN** the move is rejected and it is still that player's turn

#### Scenario: Finished game
- **WHEN** a player tries to place a stone after the game has ended
- **THEN** the move is rejected

#### Scenario: Interior cell
- **WHEN** a player places a stone in the empty centre cell of the 3x3x3 board
- **THEN** the move is accepted

### Requirement: Winning with a full line
A player SHALL win by filling a complete straight line of cells that spans the board: 3 cells on size 3, 4 on size 4, and 5 on size 5. Lines SHALL include rows, columns and diagonals, and on cubes also vertical lines, the diagonals of every plane parallel to a face, and the four corner-to-corner diagonals.

#### Scenario: Number of winning lines
- **WHEN** the winning lines of each board are counted
- **THEN** there are 8 on 3x3, 10 on 4x4, 12 on 5x5, 49 on 3x3x3, 76 on 4x4x4 and 109 on 5x5x5

#### Scenario: Corner-to-corner win
- **WHEN** a player fills all four cells of a corner-to-corner diagonal on the 4x4x4 board
- **THEN** that player wins

#### Scenario: Partial line
- **WHEN** a player has three stones in a row on the 4x4 board and the fourth cell of that line is not theirs
- **THEN** that line does not win the game

### Requirement: Reporting the winning line
When a player wins, the system SHALL report the winner and every line completed by the winning move.

#### Scenario: One move completes two lines
- **WHEN** a single move completes both a row and a diagonal
- **THEN** the player wins and both lines are reported

### Requirement: Draws
The game SHALL end in a draw when every cell is filled and neither player has won.

#### Scenario: Full board without a winner
- **WHEN** the last empty cell is filled without completing a line
- **THEN** the game ends in a draw

#### Scenario: Last cell wins
- **WHEN** the last empty cell is filled and completes a line
- **THEN** the game ends as a win, not a draw
