import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { CODE, createRooms, fitCode, newId, ROOM_ID } from "../src/lib/rooms.mjs";

const db = new PGlite();
const sql = async (s, ...v) => (await db.query(s.reduce((a, x, i) => a + "$" + i + x), v)).rows;
const rooms = createRooms(sql);

test("질문을 만들고, 답이 오면 읽히고, 다시 고르면 바뀐다", async () => {
  const id = await rooms.create("vacuum", "m");
  assert.match(id, ROOM_ID);
  assert.deepEqual(await rooms.get(id), { grp: "vacuum", who: "m", code: null });
  assert.equal(await rooms.answer(id, "0200000"), true);
  assert.equal((await rooms.get(id)).code, "0200000");
  await rooms.answer(id, "2000000");
  assert.equal((await rooms.get(id)).code, "2000000");
});
test("없는 번호에는 답할 수 없다", async () => {
  assert.equal(await rooms.get(newId()), null);
  assert.equal(await rooms.answer(newId(), "2"), false);
});
test("30일이 지나면 읽히지 않고, 새 질문을 만들 때 지워진다", async () => {
  const id = await rooms.create("tv", "f");
  await db.query("update ask_rooms set created_at = now() - interval '31 days' where id = $1", [id]);
  assert.equal(await rooms.get(id), null);
  assert.equal(await rooms.answer(id, "2"), false);
  await rooms.create("tv", "f");
  assert.equal((await db.query("select 1 from ask_rooms where id = $1", [id])).rows.length, 0);
});
test("번호는 겹치지 않고 답 형식이 아니면 거른다", () => {
  assert.equal(new Set(Array.from({ length: 1000 }, newId)).size, 1000);
  for (const bad of ["", "4", "2; drop", "0".repeat(13)]) assert.equal(CODE.test(bad), false);
});
test("상황 수가 바뀌기 전에 받은 답은 없는 것으로 본다", () => {
  assert.equal(fitCode("0200", 4), "0200");
  for (const bad of [null, "020", "02000", "0000", "0900"]) assert.equal(fitCode(bad, 4), null);
});
