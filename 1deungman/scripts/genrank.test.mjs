import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchGroup, GENRANK_API } from "../src/lib/genrank.mjs";

const rule = { slug: "t", name: "시험", shopping: "시험", merge: {}, exclude: ["브랜드"], situations: { q1: ["가벼움", "가벼웠으면"] } };
const cell = (entity_id, mentions, mean_rank) => ({ entity_id, model_id: "m", trials: 4, mentions, mean_rank });
const rankings = { week_start: "2026-12-20", rankings: [{ name: "브랜드", slug: "b", rank: 1 }, { name: "제품A", slug: "a", rank: 2 }, { name: "제품B", slug: "bb", rank: 3 }] };
const results = (cells) => ({ results: [{
  question: { slug: "q1", text: "가벼운 거 추천해 줘" }, models: [{ model_id: "m", name: "M", weight: 1 }], responses: [],
  entities: [{ id: "0", name: "브랜드", slug: "b" }, { id: "1", name: "제품A", slug: "a" }, { id: "2", name: "제품B", slug: "bb" }], cells_4w: { cells },
}] });
const server = (res, calls = []) => async (url, init) => {
  calls.push([url, init.headers.Authorization]);
  return Response.json(url.includes("/rankings?") ? rankings : res);
};
const run = (fetchImpl, apiKey = "k") => fetchGroup("cat", rule, { apiKey, fetchImpl });
const rejects = (p, reason) => assert.rejects(p, (e) => e.reason === reason);

test("GenRank API 두 곳을 불러 상황별 순위를 만든다", async () => {
  const calls = [];
  const g = await run(server(results([cell("0", 4, 1), cell("1", 3, 2), cell("2", 4, 1)]), calls));
  assert.deepEqual(calls.map((c) => c[0]).sort(), [`${GENRANK_API}/categories/cat/rankings?language=ko&limit=100`, `${GENRANK_API}/questions/results?language=ko&slugs=q1`]);
  assert.ok(calls.every((c) => c[1] === "Bearer k"));
  assert.deepEqual(g.products.map((p) => p.name), ["제품A", "제품B"]);
  assert.equal(g.products[1].s.q1, 1);
  assert.equal(g.weekStart, "2026-12-20");
});
test("키가 없으면 부르지 않는다", () => rejects(run(() => assert.fail("호출하면 안 됨"), ""), "no-key"));
test("빈 결과와 추천 제품이 없는 응답을 구분해 알린다", async () => {
  await rejects(run(server({ results: [] })), "empty");
  await rejects(run(server(results([cell("1", 0, null)]))), "empty");
});
test("호출 한도, 서버 오류, 깨진 응답, 시간 초과를 구분한다", async () => {
  await rejects(run(async () => new Response("", { status: 429 })), "limited");
  await rejects(run(async () => new Response("", { status: 500 })), "failed");
  await rejects(run(async () => new Response("<html>")), "failed");
  await rejects(run(async () => { throw new DOMException("t", "TimeoutError"); }), "slow");
});
