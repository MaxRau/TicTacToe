import { canonicalize } from "../../src/ai/book.ts";
import { Budget } from "../../src/ai/budget.ts";
import { QUICK_THREAT_NODES } from "../../src/ai/choose-move.ts";
import { Position } from "../../src/ai/position.ts";
import { ThreatSearch } from "../../src/ai/threats.ts";
import { geometryOf } from "../../src/game/board.ts";
import type { Player } from "../../src/game/game.ts";

/**
 * Proves that the first player wins a 4x4x4 position, using proof-number
 * search. It keeps expanding the position that looks cheapest to prove. A
 * branch is finished once threat search finds a forced win.
 *
 * Losing or dropping a good move here only makes a proof harder to find. It
 * can never make a wrong proof.
 */

/** Moves without a threat need an answer to every reply, so only a few are tried. */
const QUIET_MOVES = 10;
const IMPOSSIBLE = 1e9;

/** A position with the first player to move, and no quick forced win. */
export interface Node {
  readonly first: readonly number[];
  readonly second: readonly number[];
  /** Estimated work left to prove, or to rule out, a win. */
  proof: number;
  disproof: number;
  moves: Move[] | null;
  /** Book moves for this position, when another prover has proven it. */
  book?: ReadonlyMap<number, number>;
}

export interface Outcome {
  readonly proof: number;
  readonly disproof: number;
  readonly book: Map<number, number> | null;
}

interface Move {
  readonly cell: number;
  /** The positions after each reply that avoids a quick forced win. */
  readonly replies: readonly Node[];
}

export class Prover {
  private readonly geometry = geometryOf({ dimensions: 3, size: 4 });
  private readonly threats = new ThreatSearch();
  private readonly nodes = new Map<number, Node>();

  /** Searches until the position is decided or the time is up, and returns how far it got. */
  prove(first: readonly number[], second: readonly number[], milliseconds: number): Outcome {
    const root = this.nodeFor(first, second);
    const deadline = performance.now() + milliseconds;
    while (root.proof > 0 && root.disproof > 0 && performance.now() < deadline) {
      const path = this.mostPromisingPath(root);
      this.expand(path[path.length - 1]);
      updateAll(path);
    }
    const { proof, disproof } = root;
    return { proof, disproof, book: proof === 0 ? this.bookFrom(root) : null };
  }

  nodeFor(first: readonly number[], second: readonly number[]): Node {
    const { key } = canonicalize(first, second);
    let node = this.nodes.get(key);
    if (!node) {
      node = { first, second, proof: 1, disproof: 1, moves: null };
      this.nodes.set(key, node);
    }
    return node;
  }

  /** The way down to the unexpanded position whose proof would help the root most. */
  mostPromisingPath(root: Node): Node[] {
    const path = [root];
    let node = root;
    while (node.moves) {
      // Nodes are shared between branches, so this one may be out of date.
      update(node);
      if (node.proof === 0 || node.disproof === 0) break;
      const move = node.moves.reduce((a, b) => (proofOf(b) < proofOf(a) ? b : a));
      node = move.replies
        .filter((reply) => reply.proof > 0)
        .reduce((a, b) => (b.disproof < a.disproof ? b : a));
      path.push(node);
    }
    return path;
  }

  expand(node: Node): void {
    node.moves ??= this.movesFrom(node);
  }

  /** The proven moves from a position, by canonical key. */
  bookFrom(root: Node): Map<number, number> {
    const book = new Map<number, number>();
    this.collect(root, book);
    return book;
  }

  private movesFrom(node: Node): Move[] {
    const position = this.positionOf(node);
    const threatened = position.winningCells(1);
    if (threatened.length > 1) return [];
    const candidates =
      threatened.length === 1
        ? threatened
        : position.emptyCells().sort((a, b) => position.cellValue(b) - position.cellValue(a));

    const moves: Move[] = [];
    const seen = new Set<number>();
    let quietMoves = 0;
    for (const cell of candidates) {
      const first = [...node.first, cell];
      if (first.length < 5) {
        const { key } = canonicalize(first, node.second);
        if (seen.has(key)) continue;
        seen.add(key);
      }
      position.play(cell, 0);
      const forced = position.winningCells(0);
      let replies: Node[] | null = null;
      if (forced.length > 0) {
        replies = this.repliesAvoidingWin(position, first, node.second, [forced[0]]);
      } else if (!this.hasForcedWin(position, 1)) {
        const isThreat = this.hasForcedWin(position, 0);
        if (isThreat || ++quietMoves <= QUIET_MOVES) {
          replies = this.repliesAvoidingWin(position, first, node.second, position.emptyCells());
        }
      }
      position.undo(cell, 0);
      if (!replies) continue;
      if (replies.length === 0) return [{ cell, replies }];
      moves.push({ cell, replies });
    }
    return moves;
  }

  private repliesAvoidingWin(
    position: Position,
    first: readonly number[],
    second: readonly number[],
    cells: readonly number[],
  ): Node[] {
    const replies = new Set<Node>();
    for (const cell of cells) {
      position.play(cell, 1);
      if (!this.hasForcedWin(position, 0)) replies.add(this.nodeFor(first, [...second, cell]));
      position.undo(cell, 1);
    }
    return [...replies];
  }

  private hasForcedWin(position: Position, player: Player): boolean {
    const budget = new Budget({ nodes: QUICK_THREAT_NODES });
    return budget.run(() => this.threats.find(position, player, budget)) !== null;
  }

  private positionOf(node: Node): Position {
    const position = new Position(this.geometry);
    for (const cell of node.first) position.play(cell, 0);
    for (const cell of node.second) position.play(cell, 1);
    return position;
  }

  private collect(node: Node, book: Map<number, number>): void {
    const { key, symmetry } = canonicalize(node.first, node.second);
    if (book.has(key)) return;
    if (node.book) {
      for (const [stored, move] of node.book) book.set(stored, move);
      return;
    }
    const move = node.moves?.find((candidate) => proofOf(candidate) === 0);
    if (!move) throw new Error("Tried to store a position that is not proven");
    book.set(key, symmetry[move.cell]);
    for (const reply of move.replies) this.collect(reply, book);
  }
}

function proofOf(move: Move): number {
  let total = 0;
  for (const reply of move.replies) total += reply.proof;
  return Math.min(total, IMPOSSIBLE);
}

/** Recalculates the estimates along a path, from the bottom up. */
export function updateAll(path: readonly Node[]): void {
  for (const node of path.toReversed()) update(node);
}

function update(node: Node): void {
  // Nothing is known about its moves, so its own estimates stand.
  if (!node.moves || node.book) return;
  let proof = IMPOSSIBLE;
  let disproof = 0;
  for (const move of node.moves) {
    proof = Math.min(proof, proofOf(move));
    let easiest = IMPOSSIBLE;
    for (const reply of move.replies) easiest = Math.min(easiest, reply.disproof);
    disproof += easiest;
  }
  node.proof = proof;
  node.disproof = Math.min(disproof, IMPOSSIBLE);
}
