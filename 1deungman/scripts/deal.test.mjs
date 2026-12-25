import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { allAgreed, amounts, badOffer, createDeals, evenParts } from "../src/lib/deal.mjs";
import { newId } from "../src/lib/rooms.mjs";

const db = new PGlite();
const sql = async (s, ...v) => (await db.query(s.reduce((a, x, i) => a + "$" + i + x), v)).rows;
const deals = createDeals(sql);
const items = ["가", "나", "다"].map((name) => ({ id: name, name }));
const owner = newId();
const start = async () => { const id = await deals.create({ grp: "vacuum", who: "m", code: "2000000", items, key: owner }); return { id, pid: (await deals.get(id, owner)).pid }; };
const offer = (o = {}) => ({ do: "offer", pick: 0, price: 389_000, place: "다나와", parts: [50, 50], ...o });

test("나눈 금액의 합은 언제나 값과 같다", () => {
  for (const price of [1000, 389_001, 99_999_999]) for (const parts of [[50, 50], [70, 30], [34, 33, 33], [0, 100], [1, 99], evenParts(6)]) assert.equal(amounts(price, parts).reduce((a, b) => a + b, 0), price);
  assert.deepEqual(amounts(1001, [0, 50, 50]), [0, 501, 500]);
  for (let n = 2; n <= 6; n++) assert.equal(evenParts(n).reduce((a, b) => a + b, 0), 100);
});
test("잘못된 값과 비율은 거른다", () => {
  assert.equal(badOffer(offer()), null);
  assert.deepEqual([{ price: 999 }, { price: 1.5 }, { price: "389000" }, { place: "<b>" }, { parts: [100] }, { parts: [60, 50] }, { parts: [-10, 110] }].map((o) => badOffer(offer(o))), ["price", "price", "price", "place", "parts", "sum", "parts"]);
});
test("부모님이 다른 거를 누르면 다음 후보로 가고, 다 싫으면 멈추고, 처음부터 다시 볼 수 있다", async () => {
  const { id, pid } = await start();
  assert.equal((await deals.act(pid, { say: "other", pick: 0 }, null)).deal.pick, 1);
  assert.equal((await deals.act(pid, { say: "other", pick: 0 }, null)).reason, "changed");
  await deals.act(pid, { say: "other", pick: 1 }, null);
  assert.equal((await deals.act(pid, { say: "other", pick: 2 }, null)).deal.parent, "none");
  assert.equal((await deals.act(id, offer({ pick: 2 }), owner)).reason, "bad-request");
  assert.deepEqual([(await deals.act(pid, { say: "again", pick: 2 }, null)).deal].map((d) => [d.pick, d.parent])[0], [0, null]);
});
test("부모님께는 값, 분담, 가족 주소가 나가지 않고, 누구에게도 열쇠가 나가지 않는다", async () => {
  const { id, pid } = await start();
  await deals.act(id, offer(), owner);
  const parent = await deals.get(pid);
  assert.equal("offer" in parent || JSON.stringify(parent).includes(id) || JSON.stringify(parent).includes("389000"), false);
  assert.equal(JSON.stringify([parent, await deals.get(id, newId())]).includes(owner), false);
  assert.equal((await deals.act(pid, offer(), owner)).reason, "bad-request");
});
test("만든 사람만 값을 정하고, 자리는 한 사람이 하나만 맡는다", async () => {
  const { id } = await start();
  const sister = newId();
  assert.equal((await deals.act(id, offer(), sister)).reason, "not-owner");
  await deals.act(id, offer(), owner);
  await deals.act(id, { do: "vote", v: 1, seat: 0, ok: true }, owner);
  assert.equal((await deals.act(id, { do: "vote", v: 1, seat: 0, ok: false }, sister)).reason, "taken");
  const both = (await deals.act(id, { do: "vote", v: 1, seat: 1, ok: true }, sister)).deal.offer;
  assert.equal(allAgreed(both), true);
  assert.deepEqual(both.seats.map((s) => s.mine), [false, true]);
  assert.equal(allAgreed((await deals.act(id, { do: "vote", v: 1, seat: 1, ok: false }, sister)).deal.offer), false);
  for (const seat of [2, -1, "0", null]) assert.equal((await deals.act(id, { do: "vote", v: 1, seat, ok: true }, sister)).reason, "bad-request");
});
test("값이나 제품이 바뀌면 앞서 받은 동의는 사라진다", async () => {
  const { id, pid } = await start();
  await deals.act(id, offer(), owner);
  await deals.act(id, { do: "vote", v: 1, seat: 0, ok: true }, owner);
  const next = (await deals.act(id, offer({ price: 400_000 }), owner)).deal.offer;
  assert.deepEqual([next.v, next.seats[0].ok], [2, null]);
  assert.equal((await deals.act(id, { do: "vote", v: 1, seat: 0, ok: true }, owner)).reason, "changed");
  await deals.act(pid, { say: "other", pick: 0 }, null);
  assert.equal((await deals.get(id, owner)).offer, null);
  assert.equal((await deals.act(id, offer({ pick: 1 }), owner)).deal.offer.v, 3);
});
test("동시에 눌러도 둘 다 남는다", async () => {
  const { id } = await start();
  await deals.act(id, offer({ parts: [34, 33, 33] }), owner);
  await Promise.all([0, 1, 2].map((seat) => deals.act(id, { do: "vote", v: 1, seat, ok: true }, newId())));
  assert.equal(allAgreed((await deals.get(id)).offer), true);
});
test("마지막으로 바뀐 날부터 180일이 지나면 두 주소 모두 읽히지 않는다", async () => {
  const { id, pid } = await start();
  await db.query("update family_deals set created_at = now() - interval '181 days', used_at = null where id = $1", [id]);
  assert.deepEqual([await deals.get(id), await deals.get(pid)], [null, null]);
  assert.equal((await deals.act(pid, { say: "yes", pick: 0 }, null)).reason, "not-found");
});
const DAY = 86_400_000, day = (n) => new Date(Date.now() + n * DAY).toISOString();
const trip = (o = {}) => ({ do: "trip", at: day(2), ask: day(16), how: "store", ...o });
test("사러 갈 날은 만든 사람만 잡고, 지난 날이나 살 날보다 앞선 여쭤볼 날은 거른다", async () => {
  const { id, pid } = await start();
  assert.equal((await deals.act(id, trip(), newId())).reason, "not-owner");
  for (const o of [{ at: day(-2) }, { at: day(100) }, { at: "내일" }, { ask: day(1) }, { ask: null }, { how: "<b>" }]) assert.equal((await deals.act(id, trip(o), owner)).reason, "bad-request");
  assert.equal((await deals.act(id, trip(), owner)).deal.trip.v, 1);
  assert.equal("trip" in (await deals.get(pid)), false);
});
test("같이 간다는 답은 한 사람이 하나씩이고, 날이 바뀌면 다시 받고, 여쭤볼 날만 바꾸면 남는다", async () => {
  const { id } = await start(), sister = newId(), t = trip();
  await deals.act(id, t, owner);
  await deals.act(id, { do: "join", v: 1, ok: false }, sister);
  const got = (await deals.act(id, { do: "join", v: 1, ok: true }, sister)).deal.trip;
  assert.deepEqual([got.yes, got.no, got.mine], [1, 0, true]);
  assert.equal(JSON.stringify(await deals.get(id, owner)).includes(sister), false);
  assert.equal((await deals.act(id, { ...t, ask: day(20) }, owner)).deal.trip.yes, 1);
  assert.equal((await deals.act(id, { ...t, at: day(3) }, owner)).deal.trip.yes, 0);
  assert.equal((await deals.act(id, { do: "join", v: 1, ok: true }, sister)).reason, "changed");
});
test("방에서 열면 부모님이 고르신 제품으로 시작하고, 말을 다시 고르셔도 같은 링크와 날이 남는다", async () => {
  const input = { grp: "vacuum", who: "m", code: "2000000", items, key: owner, room: newId(), liked: "나" };
  const id = await deals.create(input), first = await deals.get(id, owner);
  assert.deepEqual([first.pick, first.parent], [1, "yes"]);
  assert.equal(JSON.stringify(await deals.get(id, newId())).includes(input.room), false);
  assert.equal((await deals.act(id, trip(), owner)).sync.product, "나");
  const { sync } = await deals.renew(id, { ...input, code: "0200000", items: [items[2], items[0]], liked: null });
  const next = await deals.get(id, owner);
  assert.deepEqual([sync.product, next.items[0].id, next.parent, next.trip.v], ["다", "다", null, 1]);
  await deals.renew(id, { ...input, code: "0200000", key: sync.room });
  assert.equal((await deals.get(id, sync.room)).owner, true);
});
