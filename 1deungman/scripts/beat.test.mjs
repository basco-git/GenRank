import test from "node:test";
import assert from "node:assert/strict";
import { judge } from "./beat.mjs";
test("세 편의 길이가 비슷하면 통과한다", () => assert.equal(judge({ 엄마: 5760, 아빠: 5760, 부모님: 5740 }).ok, true));
test("예전처럼 한 편이 길거나 모두 느리면 막는다", () => {
  assert.equal(judge({ 엄마: 5200, 아빠: 5300, 부모님: 5900 }).ok, false);
  assert.equal(judge({ 엄마: 7100, 아빠: 7100, 부모님: 7100 }).ok, false);
  assert.equal(judge({}).ok, false);
});
