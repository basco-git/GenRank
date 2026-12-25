import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { newId, ROOM_ID } from "../src/lib/rooms.mjs";
import { createShows, jpegOf, MAX_BYTES } from "../src/lib/shows.mjs";

const db = new PGlite();
const shows = createShows(async (s, ...v) => (await db.query(s.reduce((a, x, i) => a + "$" + i + x), v)).rows);
const jpeg = (n = 300, inside = "") => { const b = Buffer.alloc(n, 1); b[0] = 0xff; b[1] = 0xd8; b.write(inside, 20, "latin1"); b[n - 2] = 0xff; b[n - 1] = 0xd9; return `data:image/jpeg;base64,${b.toString("base64")}`; };

test("다시 그린 JPEG만 받고, 다른 파일이나 장소가 남은 사진, 큰 사진은 거른다", () => {
  assert.ok(jpegOf(jpeg()));
  for (const bad of [null, 5, "", "data:image/svg+xml;base64,PHN2Zz4=", jpeg().replace("jpeg", "png"), "data:image/jpeg;base64,PHNjcmlwdD4=", jpeg(300, "Exif\0\0"), jpeg(MAX_BYTES + 10)]) assert.equal(jpegOf(bad), null);
});
test("방 하나에 사진 하나: 다시 올려도 링크가 같고, 지우면 열리지 않는다", async () => {
  const room = newId(), put = (photo) => shows.put({ room, grp: "vacuum", who: "m", product: "가", photo });
  const id = await put("AAAA");
  assert.match(id, ROOM_ID); assert.notEqual(id, room);
  assert.equal(await put("BBBB"), id);
  assert.deepEqual([await shows.photo(id), await shows.of(room), "room" in (await shows.get(id))], ["BBBB", id, false]);
  await shows.drop(room);
  assert.deepEqual([await shows.get(id), await shows.photo(id), await shows.of(room)], [null, null, null]);
});
