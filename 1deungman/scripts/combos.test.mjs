// 주간 데이터가 바뀔 때마다 부모님이 말을 하나, 둘 고르는 모든 경우를 실제 데이터로 돌려 본다. 하나라도 어긋나면 데이터가 올라가지 않는다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANSWERS_ALSO, fit, rerank } from "../src/lib/engine.mjs";
import { ASK, WISH } from "../src/lib/family.mjs";

const { groups } = JSON.parse(readFileSync(new URL("../src/data/products.json", import.meta.url), "utf8"));
const says = (slug) => Object.keys(ASK[slug].says);
const keysIn = new Set(groups.flatMap((g) => g.situations.map((s) => s.key)));

test("말을 하나만 골라도 늘 그 말에 답한 제품이 나온다", () => {
  for (const slug of Object.keys(ASK)) for (const k of says(slug)) {
    const g = groups.find((x) => x.slug === slug);
    const top = rerank(g.products, { [k]: 2 })[0];
    assert.ok(top && g.products.find((p) => p.id === top.id).s[k] > 0, `${slug} ${k}`);
  }
});
test("말을 둘 고르면, 둘 다 뚜렷하게 맞는 제품이 있는 한 그중에서 고른다", () => {
  let pairs = 0;
  for (const slug of Object.keys(ASK)) {
    const g = groups.find((x) => x.slug === slug), ks = says(slug);
    ks.forEach((a, i) => ks.slice(i + 1).forEach((b) => {
      pairs++;
      const keys = [a, b], top = g.products.find((p) => p.id === rerank(g.products, { [a]: 2, [b]: 2 })[0]?.id);
      assert.ok(top, `${slug} ${a}+${b}: 추천 없음`);
      const clear = g.products.filter((p) => keys.every((k) => p.s[k] >= 0.1 && (p.seen[k]?.mentions ?? 0) >= 2));
      if (clear.length) assert.ok(keys.every((k) => fit(top, k, keys) > 0), `${slug} ${a}+${b}: ${top.name}`);
    }));
  }
  assert.ok(pairs > 50);
});
test("코드에 적어 둔 질문 열쇠가 데이터에 그대로 있다", () => {
  for (const k of [...WISH, ...Object.entries(ANSWERS_ALSO).flat()]) assert.ok(keysIn.has(k), k);
});
