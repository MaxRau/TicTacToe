import type { Cell, GameState, Player } from "../game/game.ts";
import { canonicalizeCells, type OpeningBook } from "./book.ts";
import { Budget } from "./budget.ts";
import type { Level } from "./levels.ts";
import { bestByPlayouts } from "./playouts.ts";
import { opponentOf, Position } from "./position.ts";
import { pick, pickWeighted, type Random } from "./random.ts";
import { DECIDED, orderedMoves, Search, WIN } from "./search.ts";
import { ThreatSearch } from "./threats.ts";

export interface Limits {
  /** Positions a search may visit in total. */
  readonly nodes?: number;
  /** Time a search may take in total. */
  readonly milliseconds?: number;
}

export interface MoveOptions {
  readonly random: Random;
  readonly limits: Limits;
  /** Needed for Perfect on 4x4x4 when the AI moves first. */
  readonly book?: OpeningBook;
}

/** What every level looks at. */
interface Turn extends MoveOptions {
  readonly position: Position;
  readonly player: Player;
  readonly state: GameState;
}

/**
 * Positions to visit before looking in the book. The book leaves out positions
 * with a forced win that is found within this limit.
 */
export const QUICK_THREAT_NODES = 1000;
/** Positions to visit when checking whether a move lets the opponent force a win. */
const SAFETY_THREAT_NODES = 3000;

const threats = new ThreatSearch();

/** Chooses a move for the player whose turn it is. The game must be in progress. */
export function chooseMove(state: GameState, level: Level, options: MoveOptions): number {
  const position = new Position(state.geometry, state.cells);
  const turn: Turn = { ...options, position, player: state.turn, state };
  if (level === "easy") return pick(position.emptyCells(), options.random);

  const urgent = winOrBlock(turn);
  switch (level) {
    case "medium":
      return urgent ?? pick(position.emptyCells(), options.random);
    case "hard":
      return urgent ?? doubleThreat(turn) ?? strongMove(turn);
    case "perfect":
      return perfectMove(turn);
  }
}

function winOrBlock({ position, player }: Turn): number | null {
  const [win] = position.winningCells(player);
  if (win !== undefined) return win;
  const [block] = position.winningCells(opponentOf(player));
  return block ?? null;
}

/** A move that creates two winning threats at once. */
function doubleThreat({ position, player }: Turn): number | null {
  for (const cell of orderedMoves(position)) {
    position.play(cell, player);
    const wins = position.winningCells(player).length;
    position.undo(cell, player);
    if (wins >= 2) return cell;
  }
  return null;
}

/** Hard's choice when nothing is urgent. */
function strongMove(turn: Turn): number {
  const { dimensions, size } = turn.state.geometry.spec;
  // Looking only one move ahead on 3x3 leaves a person a chance to win.
  if (dimensions === 2) return size === 3 ? searchedMove(turn, 1) : simulatedMove(turn);
  return searchedMove(turn, size === 3 ? 4 : 3);
}

function simulatedMove({ position, player, limits, random }: Turn): number {
  const budget = new Budget(limits);
  return bestByPlayouts(position, player, orderedMoves(position), 200, budget, random);
}

function perfectMove(turn: Turn): number {
  const { dimensions, size } = turn.state.geometry.spec;
  if (dimensions === 2) return size === 5 ? pairingMove(turn) : solvedMove(turn);
  if (size === 3) return solvedByDistance(turn);
  return size === 4 && turn.player === 0 ? orientedMove(turn) : attackingMove(turn);
}

/**
 * Turns a 4x4x4 position into its standard orientation before choosing. All
 * symmetric positions are then played alike, so verifying one covers the rest.
 */
function orientedMove(turn: Turn): number {
  const { cells, geometry, moves } = turn.state;
  if (moves.length === 0) return attackingMove(turn);
  const { symmetry } = canonicalizeCells(cells);
  const oriented: Cell[] = Array(cells.length).fill(null);
  cells.forEach((cell, from) => {
    oriented[symmetry[from]] = cell;
  });
  const state = { ...turn.state, cells: oriented };
  return symmetry.indexOf(
    attackingMove({ ...turn, state, position: new Position(geometry, oriented) }),
  );
}

/** Solves a small flat board completely, and picks among the best moves. */
function solvedMove(turn: Turn): number {
  const { position, player, random } = turn;
  const urgent = winOrBlock(turn);
  if (urgent !== null) return urgent;
  const search = new Search(position, new Budget(), false);
  const outcomes = orderedMoves(position).map((cell) => ({
    cell,
    outcome: Math.sign(search.scoreMove(cell, player, position.empty, -1, 1)),
  }));
  const best = Math.max(...outcomes.map(({ outcome }) => outcome));
  const cells = outcomes.filter(({ outcome }) => outcome === best).map(({ cell }) => cell);
  // Among equally good moves, prefer those that set the opponent more problems.
  return pickWeighted(cells, (cell) => position.cellValue(cell) ** 2 + 1, random);
}

/**
 * Looks one move further ahead each time. The first depth that decides the game
 * gives the quickest win or, in a lost position, the last move that still held.
 */
function solvedByDistance({ position, player, random }: Turn): number {
  const search = new Search(position, new Budget(), false);
  let holding = orderedMoves(position);
  for (let depth = 1; depth <= position.empty; depth++) {
    const stillHolding: number[] = [];
    for (const cell of holding) {
      const score = search.scoreMove(cell, player, depth);
      if (score > DECIDED) return cell;
      if (score >= -DECIDED) stillHolding.push(cell);
    }
    if (stillHolding.length === 0) return pick(holding, random);
    holding = stillHolding;
  }
  return pick(holding, random);
}

/**
 * Pairs of cells on 5x5, one pair for each line. Taking the partner of every
 * cell the opponent takes means the opponent can never fill a line.
 */
export const PAIRS_5X5 = [
  [11, 1, 8, 1, 12],
  [6, 2, 2, 9, 10],
  [3, 7, 0, 9, 3],
  [6, 7, 4, 4, 10],
  [12, 5, 8, 5, 11],
].flat();

function pairingMove(turn: Turn): number {
  const { position, player } = turn;
  const win = forcedWin(turn, player, new Budget(turn.limits));
  if (win !== null) return win;
  // Pairing prevents every threat, so this only matters in positions it did not reach.
  const urgent = winOrBlock(turn);
  if (urgent !== null) return urgent;
  const opponent = opponentOf(player);
  for (const cell of position.emptyCells()) {
    const partner = PAIRS_5X5.findIndex(
      (pair, other) => pair === PAIRS_5X5[cell] && pair !== 0 && other !== cell,
    );
    if (partner >= 0 && position.cells[partner] === opponent) return cell;
  }
  // No pair needs an answer, so any move is safe.
  return simulatedMove(turn);
}

/** For the larger cubes: quick forced wins, the book, then deeper search. */
function attackingMove(turn: Turn): number {
  const { position, player, state, limits, random, book } = turn;
  if (state.moves.length === 0) {
    // The cells on the most lines are equally good as a first move.
    const most = Math.max(...position.emptyCells().map((cell) => position.cellValue(cell)));
    const best = position.emptyCells().filter((cell) => position.cellValue(cell) === most);
    return pick(best, random);
  }
  const quickWin = forcedWin(turn, player, new Budget({ nodes: QUICK_THREAT_NODES }));
  if (quickWin !== null) return quickWin;
  const urgent = winOrBlock(turn);
  if (urgent !== null) return urgent;
  if (state.geometry.cellCount === 64 && player === 0) {
    const stored = book?.lookUp(state.cells) ?? null;
    if (stored !== null) return stored;
  }

  // Half of the allowance looks for a forced win, and half for a sound move.
  const half = {
    nodes: (limits.nodes ?? Infinity) / 2,
    milliseconds: (limits.milliseconds ?? Infinity) / 2,
  };
  const win = forcedWin(turn, player, new Budget(half));
  if (win !== null) return win;
  const budget = new Budget(half);
  return searchedMove(turn, position.empty, safeMoves(turn, budget), budget);
}

function forcedWin({ position }: Turn, player: Player, budget: Budget): number | null {
  return budget.run(() => threats.find(position, player, budget));
}

/** Leaves out moves that let the opponent force a win, unless every move does. */
function safeMoves(turn: Turn, budget: Budget): number[] {
  const { position, player } = turn;
  const candidates = orderedMoves(position);
  const safe = candidates.filter((cell) => {
    if (budget.isSpent()) return true;
    position.play(cell, player);
    const loses =
      forcedWin(turn, opponentOf(player), new Budget({ nodes: SAFETY_THREAT_NODES })) !== null;
    position.undo(cell, player);
    return !loses;
  });
  return safe.length > 0 ? safe : candidates;
}

/** Searches deeper until the depth or the budget is reached. */
function searchedMove(
  turn: Turn,
  maxDepth: number,
  candidates = orderedMoves(turn.position),
  budget = new Budget(turn.limits),
): number {
  const { position, player } = turn;
  const search = new Search(position, budget, true);
  let order = candidates;
  for (let depth = 1; depth <= Math.min(maxDepth, position.empty); depth++) {
    const scored = budget.run(() => {
      let best = -WIN;
      return order.map((cell) => {
        const score = search.scoreMove(cell, player, depth, best);
        best = Math.max(best, score);
        return { cell, score };
      });
    });
    if (!scored) break;
    // Sorting is stable, so an earlier move wins a tie. Later ones may only
    // have been shown to be no better.
    order = scored.sort((a, b) => b.score - a.score).map(({ cell }) => cell);
    if (Math.abs(scored[0].score) > DECIDED) break;
  }
  return order[0];
}
