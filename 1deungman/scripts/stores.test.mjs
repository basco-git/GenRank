import { test } from "node:test";
import assert from "node:assert/strict";
import { storesFor } from "../src/lib/family.mjs";
import { CHAINS, cleanArea, cleanSpot, farText, findStores } from "../src/lib/stores.mjs";

const doc = (id, place_name, distance = "") => ({ id, place_name, distance, road_address_name: "길 1", phone: "02-123-4567", place_url: `http://place.map.kakao.com/${id}` });
const server = (docs, calls = []) => async (url, init) => { calls.push([new URL(url), init.headers.Authorization]); return Response.json({ documents: docs(new URL(url).searchParams.get("query")) }); };

test("내 주변은 가까운 순서로, 주차장과 다른 가게는 뺀다", async () => {
  const calls = [];
  const docs = (q) => (q === "삼성스토어" ? [doc("1", "삼성스토어 강남", "900"), doc("2", "삼성스토어 강남 주차장", "10")] : [doc("3", "롯데하이마트 역삼점", "300"), doc("4", "역삼 분식", "5")]);
  const r = await findStores(["삼성스토어", "롯데하이마트"], { x: 127, y: 37.5 }, { apiKey: "k", fetchImpl: server(docs, calls) });
  assert.deepEqual(r.map((s) => [s.id, s.meters]), [["3", 300], ["1", 900]]);
  assert.equal(r[0].url, "https://place.map.kakao.com/3");
  assert.equal(calls[0][1], "KakaoAK k");
  assert.equal(calls[0][0].searchParams.get("sort"), "distance");
});
test("동네로 찾으면 동네 이름을 붙이고 거리는 비운다", async () => {
  const calls = [];
  const r = await findStores(["LG전자 베스트샵"], { area: "수원 영통구" }, { apiKey: "k", fetchImpl: server(() => [doc("1", "LG전자 베스트샵 영통점", "0")], calls) });
  assert.equal(calls[0][0].searchParams.get("query"), "수원 영통구 LG전자 베스트샵");
  assert.equal(r[0].meters, null);
});
test("카카오가 오류를 주면 실패로 알린다", () => assert.rejects(findStores(["전자랜드"], { area: "수원" }, { apiKey: "k", fetchImpl: async () => new Response("", { status: 401 }) })));
test("추천하는 매장은 모두 찾을 수 있는 매장이고, 이상한 입력은 거른다", () => {
  for (const n of ["LG a", "삼성 b", "기타"]) for (const s of storesFor(n)) assert.ok(Object.hasOwn(CHAINS, s), s);
  assert.equal(cleanArea("  수원   영통구 "), "수원 영통구");
  for (const bad of ["", "가", "<b>x</b>", "가".repeat(21), null, 3]) assert.equal(cleanArea(bad), null);
  assert.deepEqual(cleanSpot(127, 37), { x: 127, y: 37 });
  assert.equal(cleanSpot(0, 0), null);
  assert.equal(cleanSpot("127", 37), null);
  assert.deepEqual([farText(344), farText(2340)], ["340m", "2.3km"]);
});
