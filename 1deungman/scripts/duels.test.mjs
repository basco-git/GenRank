import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { createDuels, MAX_PLAYS, saidOf } from "../src/lib/duels.mjs";
import { newId, ROOM_ID } from "../src/lib/rooms.mjs";

const db = new PGlite();
const duels = createDuels(async (s, ...v) => (await db.query(s.reduce((a, x, i) => a + "$" + i + x), v)).rows);
const make = (room, code = "0200", first = { hits: 1, picks: 1, score: 100 }) => duels.open({ room, grp: "vacuum", who: "m", code, first });
const A = { hits: 1, picks: 1, score: 100 }, B = { hits: 0, picks: 2, score: 0 };

test("대결 번호는 부모님 답 번호와 다르고, 같은 답이면 다시 열어도 같다", async () => {
  const room = newId(), id = await make(room);
  assert.match(id, ROOM_ID); assert.notEqual(id, room); assert.equal(await make(room), id);
  assert.equal(await duels.get(room), null);
});
test("형제 점수는 쌓이고, 부모님이 다시 고르시면 처음부터 센다", async () => {
  const room = newId(), id = await make(room);
  await duels.play(id, A); await duels.play(id, B);
  assert.deepEqual(await duels.plays(room), [A, B]);
  await make(room); assert.deepEqual(await duels.plays(room), [A, B]);
  assert.deepEqual((await duels.get(id)).first, A);
  await make(room, "2000"); assert.deepEqual(await duels.plays(room), []);
});
test("점수는 정해진 수까지만 받고, 180일이 지나면 열리지 않는다", async () => {
  const room = newId(), id = await make(room);
  for (let i = 0; i < MAX_PLAYS + 3; i++) await duels.play(id, A);
  assert.equal((await duels.plays(room)).length, MAX_PLAYS);
  await db.query("update duels set created_at = now() - interval '181 days' where id = $1", [id]);
  assert.equal(await duels.get(id), null);
});
test("고르신 말만 꺼낸다", () => assert.deepEqual(saidOf([{ key: "a" }, { key: "b" }, { key: "c" }], "202", { a: "가", b: "나" }), ["a"]));
