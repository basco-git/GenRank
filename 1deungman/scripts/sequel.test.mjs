import { test } from "node:test";
import assert from "node:assert/strict";
import { calendar, daysLeft, dueText } from "../src/lib/sequel.mjs";

test("2주 뒤 날짜는 한국 날짜로 센다", () => {
  assert.equal(dueText("2026-12-25T14:59:00Z"), "1월 8일"); // 한국 25일 밤 11시 59분
  assert.equal(dueText("2026-12-25T15:00:00Z"), "1월 9일"); // 한국 26일 0시
  assert.equal(daysLeft("2026-12-25T03:00:00Z", Date.parse("2026-12-25T10:00:00Z")), 14);
  assert.equal(daysLeft("2026-12-25T03:00:00Z", Date.parse("2027-01-07T15:00:00Z")), 0);
  assert.equal(daysLeft("2026-12-25T03:00:00Z", Date.parse("2027-02-01T00:00:00Z")), 0);
});
test("달력 파일은 하루 일정이고 특수 글자를 감싼다", () => {
  const ics = calendar({ id: "AAAAAAAAAAAAAAAA", at: "2026-12-25T03:00:00Z", title: "제2화, 엄마", url: "https://a.b/room/A", now: Date.parse("2026-12-25T03:00:00Z") });
  assert.match(ics, /DTSTART;VALUE=DATE:20270108\r\nDTEND;VALUE=DATE:20270109/);
  assert.match(ics, /SUMMARY:제2화\\, 엄마\r\n/);
  assert.match(ics, /DTSTAMP:20261225T030000Z/);
  assert.equal(ics.split("\r\n").every((l) => !l.includes("\n")), true);
});
