// 주간 자동 갱신 판정 로직 단위 테스트 (API 키 불필요).
// 실행: node --test scripts/test-weekly-update.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { latestCompletedWeek, decideUpdate } from "./check-new-week.mjs";
import { dataFreshness } from "../src/lib/freshness.mjs";

const run = (week_start, status = "completed", extra = {}) => ({
  week_start, status, scope: "national", language: "ko", ...extra,
});

test("완료된 가장 최근 주를 고른다", () => {
  const runs = [run("2026-12-13"), run("2026-12-20"), run("2026-12-06")];
  assert.equal(latestCompletedWeek(runs), "2026-12-20");
});

test("진행 중·실패한 주는 완료로 치지 않는다", () => {
  const runs = [run("2026-12-20"), run("2026-12-27", "running"), run("2027-01-03", "failed")];
  assert.equal(latestCompletedWeek(runs), "2026-12-20");
});

test("지역·타 언어 측정은 제외한다", () => {
  const runs = [
    run("2026-12-20"),
    run("2026-12-27", "completed", { scope: "regional" }),
    run("2026-12-27", "completed", { language: "en" }),
  ];
  assert.equal(latestCompletedWeek(runs), "2026-12-20");
});

test("언어 표기가 없는 옛 측정(null)은 포함한다", () => {
  assert.equal(latestCompletedWeek([run("2026-12-20", "completed", { language: null })]), "2026-12-20");
});

test("새 주가 완료됐으면 갱신 대상이다", () => {
  const d = decideUpdate("2026-12-20", [run("2026-12-20"), run("2026-12-27")]);
  assert.deepEqual(d, { currentWeek: "2026-12-20", latestWeek: "2026-12-27", hasNew: true });
});

test("같은 주면 아무것도 하지 않는다", () => {
  const d = decideUpdate("2026-12-20", [run("2026-12-13"), run("2026-12-20")]);
  assert.equal(d.hasNew, false);
});

test("완료된 주가 없으면 latestWeek가 null이다", () => {
  const d = decideUpdate("2026-12-20", [run("2026-12-27", "running")]);
  assert.equal(d.latestWeek, null);
  assert.equal(d.hasNew, false);
});

test("측정 주 안에서는 신선하다", () => {
  // 측정 주 2026-12-20(일), 확인 시점 2026-12-23(수) KST
  const f = dataFreshness("2026-12-20", new Date("2026-12-23T03:00:00Z"));
  assert.equal(f.stale, false);
  assert.equal(f.ageDays, 3);
  assert.equal(f.nextWeekStart, "2026-12-27");
});

test("새 측정 주 시작 + 유예 2일이 지나면 갱신 지연이다", () => {
  // 2026-12-28(월) KST: 새 주 시작 다음 날, 아직 유예 안
  assert.equal(dataFreshness("2026-12-20", new Date("2026-12-27T20:00:00Z")).stale, false);
  // 2026-12-29(화) KST: 유예 종료, 지연 표시
  const f = dataFreshness("2026-12-20", new Date("2026-12-28T20:00:00Z"));
  assert.equal(f.stale, true);
  assert.equal(f.staleSince, "2026-12-29");
});

test("KST 날짜 경계를 지킨다", () => {
  // UTC 2026-12-28T15:30 = KST 2026-12-29 00:30 → 지연
  assert.equal(dataFreshness("2026-12-20", new Date("2026-12-28T15:30:00Z")).stale, true);
  // UTC 2026-12-28T14:30 = KST 2026-12-28 23:30 → 아직 유예
  assert.equal(dataFreshness("2026-12-20", new Date("2026-12-28T14:30:00Z")).stale, false);
});

test("측정 주가 깨져 있으면 지연으로 본다", () => {
  assert.equal(dataFreshness("", new Date()).stale, true);
  assert.equal(dataFreshness(null, new Date()).stale, true);
});
