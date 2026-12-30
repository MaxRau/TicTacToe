import { expect, test } from "bun:test";
import type { MoveReply, MoveRequest } from "../src/ai/messages.ts";
import { AiPlayer, type WorkerLike } from "../src/ai/player.ts";
import { newGame, play } from "../src/game/game.ts";
import { flat } from "./helpers.ts";

class FakeWorker implements WorkerLike {
  onmessage: WorkerLike["onmessage"] = null;
  onerror: WorkerLike["onerror"] = null;
  readonly requests: MoveRequest[] = [];
  terminated = false;
  postMessage(message: MoveRequest) {
    this.requests.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  reply(data: MoveReply) {
    this.onmessage?.({ data } as MessageEvent<MoveReply>);
  }
}

function setUp() {
  const workers: FakeWorker[] = [];
  const ai = new AiPlayer(() => {
    const worker = new FakeWorker();
    workers.push(worker);
    return worker;
  });
  return { ai, workers };
}

const state = newGame(flat(3));

test("sends the game and passes on the reply once", () => {
  const { ai, workers } = setUp();
  const moves: number[] = [];
  ai.requestMove(play(state, 4), "hard", (cell) => moves.push(cell));
  const [request] = workers[0].requests;
  expect(request).toMatchObject({ spec: flat(3), moves: [4], level: "hard" });
  workers[0].reply({ id: request.id, cell: 0 });
  workers[0].reply({ id: request.id, cell: 1 });
  expect(moves).toEqual([0]);
});

test("ignores replies to outdated requests", () => {
  const { ai, workers } = setUp();
  const moves: string[] = [];
  ai.requestMove(state, "easy", (cell) => moves.push(`old ${cell}`));
  const oldId = workers[0].requests[0].id;
  ai.requestMove(state, "easy", (cell) => moves.push(`new ${cell}`));
  const latest = workers[1];
  workers[0].reply({ id: oldId, cell: 1 });
  latest.reply({ id: oldId, cell: 2 });
  latest.reply({ id: latest.requests[0].id, cell: 3 });
  expect(moves).toEqual(["new 3"]);
});

test("cancelling ends the search and drops its reply", () => {
  const { ai, workers } = setUp();
  const moves: number[] = [];
  ai.requestMove(state, "easy", (cell) => moves.push(cell));
  ai.cancel();
  workers[0].reply({ id: workers[0].requests[0].id, cell: 1 });
  expect(workers[0].terminated).toBe(true);
  expect(moves).toEqual([]);
});

test("reuses the worker between moves", () => {
  const { ai, workers } = setUp();
  ai.requestMove(state, "easy", () => {});
  workers[0].reply({ id: workers[0].requests[0].id, cell: 1 });
  ai.requestMove(state, "easy", () => {});
  expect(workers).toHaveLength(1);
});

test("reports a worker failure and starts a new worker next time", () => {
  const { ai, workers } = setUp();
  let failures = 0;
  const request = () =>
    ai.requestMove(
      state,
      "easy",
      () => {},
      () => failures++,
    );
  request();
  workers[0].onerror?.({} as ErrorEvent);
  expect(failures).toBe(1);
  request();
  expect(workers).toHaveLength(2);
});
