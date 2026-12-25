import { test } from "node:test";
import assert from "node:assert/strict";
import { duelScore, winner } from "../src/lib/score.mjs";
const s = (g, a) => duelScore([...g], [...a]).score;
test("정답이 둘일 때 많이 찍을수록 점수가 낮다", () => {
  assert.equal(s("ab", "ab"), 100); assert.equal(s("abc", "ab"), 67); assert.equal(s("abcde", "ab"), 40);
  assert.ok(s("abcdefg", "ab") < s("abc", "ab"));
});
test("덜 맞히거나 못 맞히면 낮고, 같은 말을 두 번 세지 않는다", () => {
  assert.equal(s("a", "ab"), 50); assert.equal(s("ac", "ab"), 33); assert.equal(s("cd", "ab"), 0); assert.equal(s("", "ab"), 0); assert.equal(s("aab", "ab"), 100);
});
test("승부", () => assert.deepEqual([winner(100, 67), winner(40, 67), winner(50, 50)], ["이겼어요!", "졌어요", "비겼어요"]));
