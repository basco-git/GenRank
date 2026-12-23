// 기록 유실 방지 자체 테스트: node --test scripts/test-persistence.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseEnvelope, serializeEnvelope, readWithFallback, writeWithBackup,
  quarantine, buildExport, parseExport, shouldAcceptRemote,
  PRIMARY_KEY, BACKUP_KEY,
} from "../src/lib/persistence.mjs";

function fakeStorage({ quotaBytes = Infinity } = {}) {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      const total = [...map.entries()].reduce((s, [key, val]) => s + (key === k ? 0 : val.length), 0) + v.length;
      if (total > quotaBytes) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; }
      map.set(k, v);
    },
    removeItem: (k) => map.delete(k),
  };
}
const stateA = { cash: 900000, holdings: { a: { qty: 3, avg: 100 } }, roomItems: ["sofa"] };
const stateB = { cash: 800000, holdings: {}, roomItems: ["sofa", "tv"] };

test("v2 봉투 저장/복원 왕복", () => {
  const s = fakeStorage();
  assert.equal(writeWithBackup(s, stateA, 1000).ok, true);
  const read = readWithFallback(s);
  assert.equal(read.source, "primary");
  assert.deepEqual(read.envelope.state, stateA);
});

test("두 번째 저장 시 이전 기록이 백업으로 남는다", () => {
  const s = fakeStorage();
  writeWithBackup(s, stateA, 1000);
  writeWithBackup(s, stateB, 2000);
  assert.deepEqual(parseEnvelope(s.getItem(BACKUP_KEY)).state, stateA);
  assert.deepEqual(parseEnvelope(s.getItem(PRIMARY_KEY)).state, stateB);
});

test("primary JSON이 깨지면 백업에서 복원하고 깨진 원본을 알려준다", () => {
  const s = fakeStorage();
  writeWithBackup(s, stateA, 1000);
  writeWithBackup(s, stateB, 2000);
  s.map.set(PRIMARY_KEY, "{깨진 json");
  const read = readWithFallback(s);
  assert.equal(read.source, "backup");
  assert.deepEqual(read.envelope.state, stateA);
  assert.equal(read.corruptRaw, "{깨진 json");
  assert.equal(quarantine(s, read.corruptRaw), true);
  assert.equal(s.getItem(`${PRIMARY_KEY}-corrupt`), "{깨진 json");
});

test("백업이 primary보다 최신이면 백업을 쓴다 (탭 덮어쓰기 방어)", () => {
  const s = fakeStorage();
  s.map.set(PRIMARY_KEY, serializeEnvelope(stateA, 1000));
  s.map.set(BACKUP_KEY, serializeEnvelope(stateB, 3000));
  const read = readWithFallback(s);
  assert.equal(read.source, "backup");
  assert.deepEqual(read.envelope.state, stateB);
});

test("v1 레거시(_savedAt) 마이그레이션", () => {
  const legacy = JSON.stringify({ ...stateA, _savedAt: 1234, wallpaper: "mint", ownedThemes: ["mint"] });
  const env = parseEnvelope(legacy);
  assert.equal(env.migrated, true);
  assert.equal(env.savedAt, 1234);
  assert.equal(env.state.cash, 900000);
  assert.equal(env.state._savedAt, undefined);
});

test("용량 초과 시 실패를 알리고 백업 기록은 지킨다", () => {
  const s = fakeStorage();
  writeWithBackup(s, stateA, 1000);
  const used = [...s.map.values()].reduce((n, v) => n + v.length, 0);
  const tight = fakeStorage({ quotaBytes: used + 10 });
  tight.map.set(PRIMARY_KEY, s.getItem(PRIMARY_KEY));
  const big = { ...stateB, blob: "x".repeat(5000) };
  const result = writeWithBackup(tight, big, 2000);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "quota");
  // 마지막 정상 기록이 어딘가에는 남아 있어야 한다
  const read = readWithFallback(tight);
  assert.deepEqual(read.envelope.state, stateA);
});

test("탭 동기화: 오래된 저장은 거부, 최신 저장만 수용", () => {
  assert.equal(shouldAcceptRemote(serializeEnvelope(stateA, 1000), 2000), null);
  assert.equal(shouldAcceptRemote(serializeEnvelope(stateA, 3000), 2000).savedAt, 3000);
  assert.equal(shouldAcceptRemote("{깨짐", 0), null);
});

test("내보내기/가져오기 왕복과 형식 검증", () => {
  const raw = buildExport({ game: stateA, comments: { stock1: [] }, exportedAt: 42 });
  const parsed = parseExport(raw);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.game, stateA);
  assert.equal(parseExport("not json").ok, false);
  assert.equal(parseExport(JSON.stringify({ format: "other", game: {} })).ok, false);
  assert.equal(parseExport(JSON.stringify({ format: "rankjang-export", game: null })).ok, false);
});

test("빈 저장소와 양쪽 다 깨진 경우", () => {
  assert.equal(readWithFallback(fakeStorage()).source, "none");
  const s = fakeStorage();
  s.map.set(PRIMARY_KEY, "깨짐1"); s.map.set(BACKUP_KEY, "깨짐2");
  const read = readWithFallback(s);
  assert.equal(read.envelope, null);
  assert.ok(read.corruptRaw);
});
