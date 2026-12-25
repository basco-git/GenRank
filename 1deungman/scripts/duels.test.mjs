import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { createDuels, MAX_PLAYS, saidOf } from "../src/lib/duels.mjs";
import { newId, ROOM_ID } from "../src/lib/rooms.mjs";

const db = new PGlite();
const duels = createDuels(async (s, ...v) => (await db.query(s.reduce((a, x, i) => a + "$" + i + x), v)).rows);
const make = (room, code = "0200", hits = 1) => duels.open({ room, grp: "vacuum", who: "m", code, hits });

test("대결 번호는 부모님 답 번호와 다르고, 같은 답이면 다시 열어도 같다", async () => {
  const room = newId(), id = await make(room);
  assert.match(id, ROOM_ID); assert.notEqual(id, room); assert.equal(await make(room), id);
  assert.equal(await duels.get(room), null);
});
test("형제 점수는 쌓이고, 부모님이 다시 고르시면 처음부터 센다", async () => {
  const room = newId(), id = await make(room);
  await duels.play(id, 1); await duels.play(id, 0);
  assert.deepEqual(await duels.plays(room), [1, 0]);
  await make(room); assert.deepEqual(await duels.plays(room), [1, 0]);
  await make(room, "2000"); assert.deepEqual(await duels.plays(room), []);
});
test("점수는 정해진 수까지만 받고, 30일이 지나면 열리지 않는다", async () => {
  const room = newId(), id = await make(room);
  for (let i = 0; i < MAX_PLAYS + 3; i++) await duels.play(id, 1);
  assert.equal((await duels.plays(room)).length, MAX_PLAYS);
  await db.query("update duels set created_at = now() - interval '31 days' where id = $1", [id]);
  assert.equal(await duels.get(id), null);
});
test("고르신 말만 꺼낸다", () => assert.deepEqual(saidOf([{ key: "a" }, { key: "b" }, { key: "c" }], "202", { a: "가", b: "나" }), ["a"]));
