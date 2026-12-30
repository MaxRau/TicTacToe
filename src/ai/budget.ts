/** Thrown inside a search when its budget runs out. */
export class OutOfBudget extends Error {}

/**
 * Limits a search by positions, time, or both. Tests use positions, so that
 * results do not depend on the speed of the machine.
 */
export class Budget {
  used = 0;
  private readonly maxNodes: number;
  private readonly deadline: number;

  constructor({ nodes = Infinity, milliseconds = Infinity } = {}) {
    this.maxNodes = nodes;
    this.deadline = performance.now() + milliseconds;
  }

  spend(): void {
    this.used++;
    if (this.used > this.maxNodes) throw new OutOfBudget();
    if ((this.used & 1023) === 0 && performance.now() > this.deadline) throw new OutOfBudget();
  }

  /** Whether nothing is left. Checks the clock every time, unlike `spend`. */
  isSpent(): boolean {
    return this.used >= this.maxNodes || performance.now() > this.deadline;
  }

  /** Runs a search, returning null if the budget runs out. */
  run<T>(search: () => T): T | null {
    try {
      return search();
    } catch (error) {
      if (error instanceof OutOfBudget) return null;
      throw error;
    }
  }
}
