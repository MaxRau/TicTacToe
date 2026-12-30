import type { ProverPool } from "./pool.ts";
import { type Node, Prover, updateAll } from "./prover.ts";

const SECONDS_PER_JOB = 8;
/** Added to a position while a job works on it, so that other jobs look elsewhere. */
const BUSY = 1000;

/**
 * Proves a hard position by sharing the work between all cores. It runs the
 * same search as Prover, but each step is itself a search of several seconds in
 * another process. A position is split up only when its own search fails.
 */
export async function proveTogether(
  pool: ProverPool,
  first: readonly number[],
  second: readonly number[],
  minutes: number,
): Promise<Map<number, number> | null> {
  const prover = new Prover();
  const root = prover.nodeFor(first, second);
  prover.expand(root);
  updateAll([root]);
  const deadline = performance.now() + minutes * 60_000;
  const searched = new Set<Node>();
  const busy = new Set<Node>();

  const isDone = () => root.proof === 0 || root.disproof === 0 || performance.now() > deadline;
  const work = async () => {
    while (!isDone()) {
      const path = prover.mostPromisingPath(root);
      const node = path[path.length - 1];
      if (busy.has(node)) {
        // Everything promising is being worked on already.
        await Bun.sleep(100);
        continue;
      }
      if (searched.has(node)) {
        prover.expand(node);
        updateAll(path);
        continue;
      }
      busy.add(node);
      searched.add(node);
      node.proof += BUSY;
      node.disproof += BUSY;
      updateAll(path);
      const outcome = await pool.run({
        first: node.first,
        second: node.second,
        milliseconds: SECONDS_PER_JOB * 1000,
      });
      busy.delete(node);
      node.proof = outcome.proof;
      node.disproof = outcome.disproof;
      if (outcome.book) node.book = outcome.book;
      updateAll(path);
    }
  };
  await Promise.all(Array.from({ length: pool.size }, work));
  return root.proof === 0 ? prover.bookFrom(root) : null;
}
