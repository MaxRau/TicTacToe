# Spec Delta

## Purpose

Provides computer opponents at several strengths, and states exactly what each level guarantees on each board.

## ADDED Requirements

### Requirement: Difficulty levels
The system SHALL offer Easy, Medium and Hard on every board. It SHALL offer a top level named "Perfect" on every board except 5x5x5, where the top level SHALL be named "Expert".

#### Scenario: Top level on 4x4x4
- **WHEN** the player views the difficulty levels for the 4x4x4 board
- **THEN** they are Easy, Medium, Hard and Perfect

#### Scenario: Top level on 5x5x5
- **WHEN** the player views the difficulty levels for the 5x5x5 board
- **THEN** they are Easy, Medium, Hard and Expert

### Requirement: Legal play
The AI SHALL make exactly one legal move on each of its turns, at every level and on every board.

#### Scenario: Complete game
- **WHEN** the AI plays a complete game at any level on any board
- **THEN** every AI move is made in a cell that was empty

### Requirement: Easy level
At Easy, the AI SHALL choose at random among the empty cells.

#### Scenario: Varied play
- **WHEN** Easy moves many times from the same position
- **THEN** it does not always choose the same cell

### Requirement: Medium level
At Medium, the AI SHALL complete a winning line when it can. Otherwise it SHALL block a line that the opponent could complete on the next move.

#### Scenario: Immediate win
- **WHEN** Medium can complete a line this turn
- **THEN** it completes a line

#### Scenario: Immediate threat
- **WHEN** Medium cannot win this turn and the opponent has exactly one cell that would complete a line
- **THEN** Medium plays in that cell

### Requirement: Hard level
At Hard, the AI SHALL meet every guarantee of Medium. When it has no immediate win and faces no immediate threat, it SHALL also create two simultaneous winning threats if a single move can do so.

#### Scenario: Double threat available
- **WHEN** neither side can complete a line on its next move, and one move would give Hard two separate cells that each complete a line
- **THEN** Hard makes a move that creates at least two such cells

#### Scenario: Stronger than Medium
- **WHEN** Hard and Medium play a series of games on any board, starting an equal number each
- **THEN** Hard wins more games than it loses

### Requirement: Perfect play on flat boards
At Perfect, the AI SHALL never lose on the 3x3, 4x4 and 5x5 boards, whichever side starts.

#### Scenario: Every line of play on 3x3
- **WHEN** every possible sequence of opponent moves is played against Perfect on 3x3, with Perfect starting and with the opponent starting
- **THEN** Perfect never loses

#### Scenario: Larger flat boards
- **WHEN** any opponent plays Perfect on 4x4 or 5x5
- **THEN** the game ends in a draw or a win for Perfect

### Requirement: Perfect play punishes mistakes on small flat boards
At Perfect on 3x3 and 4x4, the AI SHALL win whenever the current position is a forced win for it.

#### Scenario: Opponent blunders
- **WHEN** the opponent's move gives Perfect a forced win on 3x3 or 4x4
- **THEN** Perfect wins the game, whatever the opponent plays next

### Requirement: Perfect play on 3x3x3
At Perfect on 3x3x3, the AI SHALL win from every position that is a forced win for it. In a lost position, it SHALL choose a move that delays the loss as long as possible.

#### Scenario: Perfect starts
- **WHEN** Perfect makes the first move on 3x3x3
- **THEN** Perfect wins, whatever the opponent plays

#### Scenario: Opponent plays the winning strategy
- **WHEN** the opponent starts on 3x3x3 and never makes a mistake
- **THEN** Perfect loses, but only after the greatest number of moves it can force

### Requirement: Perfect play on 4x4x4
At Perfect on 4x4x4, the AI SHALL win every game in which it starts. When the opponent starts, it SHALL win once it can force a win through an unbroken series of immediate threats.

#### Scenario: Perfect starts
- **WHEN** Perfect makes the first move on 4x4x4
- **THEN** Perfect wins, whatever the opponent plays

#### Scenario: Opponent allows a forced sequence
- **WHEN** the opponent started and Perfect now has a winning series of immediate threats
- **THEN** Perfect wins the game

### Requirement: Expert level on 5x5x5
At Expert on 5x5x5, the AI SHALL meet every guarantee of Hard, and SHALL play more strongly than Hard. The interface SHALL state that Expert is not proven perfect.

#### Scenario: Stronger than Hard
- **WHEN** Expert and Hard play a series of games on 5x5x5, starting an equal number each
- **THEN** Expert does not lose more games than it wins

#### Scenario: Honest description
- **WHEN** the player selects Expert
- **THEN** the menu states that this level is very strong but not proven perfect

### Requirement: Response time
The AI SHALL choose each move within 5 seconds on a typical current desktop computer. The interface SHALL stay responsive while the AI is thinking.

#### Scenario: Slowest boards
- **WHEN** the top level moves on 4x4x4 or 5x5x5
- **THEN** its stone appears within 5 seconds

#### Scenario: Rotating while the AI thinks
- **WHEN** the player rotates a cube during the AI's turn
- **THEN** the cube follows the pointer without freezing
