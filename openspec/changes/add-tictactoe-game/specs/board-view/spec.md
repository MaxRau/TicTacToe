# Spec Delta

## Purpose

Shows the board in 3D graphics in the browser, and lets players inspect it and choose cells with a mouse, touch or keyboard.

## ADDED Requirements

### Requirement: Board display
The system SHALL draw flat boards facing the player, and cube boards as a cube of separate cells. The two players' stones SHALL differ in shape or marking as well as colour. Stones on cube boards SHALL be spherical.

#### Scenario: Stones on a cube
- **WHEN** both players have placed a stone on a cube board
- **THEN** two spherical stones are shown that can be told apart without relying on colour

### Requirement: Cube rotation
On cube boards, the player SHALL be able to rotate the cube in any direction by dragging, zoom within limits, and return to the starting view. Dragging SHALL NOT place a stone.

#### Scenario: Drag across cells
- **WHEN** the player presses on a cell, drags, and releases
- **THEN** the cube rotates and no stone is placed

#### Scenario: Reset view
- **WHEN** the player resets the view after rotating and zooming
- **THEN** the cube returns to its starting angle and size

### Requirement: Cell selection by pointer
The player SHALL place a stone by clicking or tapping an empty cell. With a mouse, the cell that would be chosen SHALL be highlighted before the click.

#### Scenario: Click an empty cell
- **WHEN** the player clicks a highlighted empty cell on their turn
- **THEN** their stone appears in that cell

#### Scenario: Occupied cell
- **WHEN** the player clicks an occupied cell
- **THEN** nothing is placed

### Requirement: Reaching interior cells
On cube boards, the player SHALL be able to isolate a single layer. While a layer is isolated, only its cells SHALL be selectable, and the other layers SHALL remain faintly visible.

#### Scenario: Place a stone in the centre
- **WHEN** the player isolates the middle layer of the 3x3x3 board and clicks its centre cell
- **THEN** the stone is placed in the centre of the cube

#### Scenario: Show all layers
- **WHEN** the player turns off layer isolation
- **THEN** all layers are shown normally and any empty cell can be selected

### Requirement: Keyboard and screen reader play
Every cell SHALL be reachable and playable by keyboard alone. Each cell SHALL expose its position and contents to assistive technology, and turn changes and results SHALL be announced.

#### Scenario: Keyboard move
- **WHEN** the player moves focus to an empty cell and presses Enter on their turn
- **THEN** their stone is placed there

#### Scenario: Cell description
- **WHEN** a screen reader focuses an empty cell on a cube board
- **THEN** it reads the layer, row and column, and that the cell is empty

### Requirement: Last move marker
The system SHALL mark the most recently placed stone.

#### Scenario: AI replies
- **WHEN** the AI places a stone
- **THEN** that stone is marked as the latest move and the earlier marker is removed

### Requirement: Screen sizes
The game SHALL be playable without horizontal scrolling on screens from 360 pixels wide upwards.

#### Scenario: Phone screen
- **WHEN** the game is opened on a screen 360 pixels wide
- **THEN** the menu, board and controls fit the width and can be used by touch

### Requirement: Missing graphics support
If the browser cannot show 3D graphics, the system SHALL say so in plain words instead of showing a blank page.

#### Scenario: WebGL unavailable
- **WHEN** the game is started in a browser without WebGL
- **THEN** a message explains that the browser or its settings do not support the required graphics
