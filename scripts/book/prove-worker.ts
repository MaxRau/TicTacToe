import { type Outcome, Prover } from "./prover.ts";

declare const self: Worker;

export interface ProofTask {
  readonly first: readonly number[];
  readonly second: readonly number[];
  readonly milliseconds: number;
}

self.onmessage = ({ data }: MessageEvent<ProofTask>) => {
  // A new prover each time keeps memory use bounded.
  const outcome = new Prover().prove(data.first, data.second, data.milliseconds);
  self.postMessage(outcome satisfies Outcome);
};
