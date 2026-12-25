import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { askLines, countAsks, sumWeeks } from "../src/lib/asks.mjs";
test("묻는 문장과 그 아래 목록만 고른다", () => {
  assert.deepEqual(askLines("손목 부담이 적은 제품입니다. 예산을 알려주시면 좁혀 드릴게요."), ["예산을 알려주시면 좁혀 드릴게요."]);
  assert.equal(askLines("아래를 알려주세요:\n- 예산\n- 반려동물 유무\n\n감사합니다.").length, 3);
});
test("카펫은 반려동물로 세지 않는다", () => {
  assert.equal(countAsks(["바닥이 카펫인가요?", "카페트가 있나요?"]).pet, 0);
  assert.equal(countAsks(["카펫이나 반려동물이 있는지 알려주세요.", "펫 털이 고민인가요?"]).pet, 2);
});
test("손목을 설명한 답과 손목을 물은 답을 나눠 센다", () => {
  const n = countAsks(["가벼워서 손목에 좋습니다.", "손목 부담 정도를 알려주시면 골라드릴게요."]);
  assert.deepEqual([n.wrist, n.wristSaid], [1, 2]);
});
test("저장된 개수는 답변 수를 넘지 않고, 화면에 쓰는 말이 성립한다", () => {
  const t = sumWeeks(JSON.parse(readFileSync(new URL("../src/data/asks.json", import.meta.url))));
  assert.ok(t.weeks >= 9 && t.budget <= t.answers && t.wrist <= t.wristSaid);
  assert.ok(t.wrist * 10 < t.pet, "손목을 묻는 답이 늘었습니다. 첫 화면의 문장을 다시 보세요.");
});
