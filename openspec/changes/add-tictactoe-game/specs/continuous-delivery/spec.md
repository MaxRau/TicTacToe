# Spec Delta

## Purpose

Keeps the published game working by checking every change automatically and publishing only versions that pass.

## ADDED Requirements

### Requirement: Automated checks
Every pull request and every push to `main` SHALL run linting, type checks, unit tests, UI tests, a production build, and end-to-end tests against that build. Any failure SHALL mark the run as failed.

#### Scenario: Failing test
- **WHEN** a pull request contains a failing test
- **THEN** its checks are reported as failed

#### Scenario: Type error
- **WHEN** a pull request contains a type error
- **THEN** its checks are reported as failed

### Requirement: Publishing
When all checks pass on `main`, the system SHALL publish the same build that was tested to GitHub Pages. Pull requests and failed runs SHALL NOT publish anything.

#### Scenario: Successful push to main
- **WHEN** a push to `main` passes every check
- **THEN** the public site serves that version

#### Scenario: Failed push to main
- **WHEN** a push to `main` fails a check
- **THEN** the public site keeps serving the previous version

#### Scenario: Pull request
- **WHEN** a pull request passes every check
- **THEN** the public site is unchanged

### Requirement: Static hosting under a project path
The published game SHALL run entirely in the browser, with no server of its own, and SHALL work when served from the `/TicTacToe/` path.

#### Scenario: Load from the project path
- **WHEN** the site is opened at its GitHub Pages address
- **THEN** the game loads with no missing files and a full game against the AI can be played

### Requirement: Local checks
A developer SHALL be able to run each of the automated checks on their own computer with a documented command.

#### Scenario: Run checks before pushing
- **WHEN** a developer follows the README on a fresh copy of the repository
- **THEN** they can run every check that the automated workflow runs
