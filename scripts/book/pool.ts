import { availableParallelism } from "node:os";
import type { ProofTask } from "./prove-worker.ts";
import type { Outcome } from "./prover.ts";

/** Runs proof tasks on all but a few processor cores. */
export class ProverPool {
  readonly size = Math.max(1, availableParallelism() - 4);
  private readonly workers = Array.from(
    { length: this.size },
    () => new Worker(new URL("./prove-worker.ts", import.meta.url).href),
  );
  private readonly idle = [...this.workers];
  private readonly waiting: ((worker: Worker) => void)[] = [];

  async run(task: ProofTask): Promise<Outcome> {
    const worker =
      this.idle.pop() ?? (await new Promise<Worker>((resolve) => this.waiting.push(resolve)));
    const outcome = await new Promise<Outcome>((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(task);
    });
    const next = this.waiting.shift();
    if (next) next(worker);
    else this.idle.push(worker);
    return outcome;
  }

  close(): void {
    for (const worker of this.workers) worker.terminate();
  }
}
