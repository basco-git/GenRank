import { test } from "node:test";
import assert from "node:assert/strict";
import { buyDays, calendar, daysLeft, dueText, googleCalendar } from "../src/lib/sequel.mjs";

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
test("구글 캘린더 주소는 2주 뒤 오전 10시이고 링크가 들어 있다", () => {
  const q = new URL(googleCalendar({ at: "2026-12-25T03:00:00Z", title: "제2화", url: "https://a.b/room/A" })).searchParams;
  assert.equal(q.get("dates"), "20270108T100000/20270108T103000");
  assert.match(q.get("details"), /https:\/\/a\.b\/room\/A/);
});
test("살 날은 이번 토요일까지 남은 날로 세고, 주말이면 뺀다", () => {
  assert.deepEqual(buyDays(Date.parse("2026-12-25T03:00:00Z")).map((x) => x[1]), [0, 1, 7]); // 금요일
  assert.deepEqual(buyDays(Date.parse("2026-12-26T03:00:00Z")).map((x) => x[1]), [0, 7]); // 토요일
  assert.deepEqual(buyDays(Date.parse("2026-12-27T03:00:00Z")).map((x) => x[1]), [0, 7]); // 일요일
  assert.deepEqual(buyDays(Date.parse("2026-12-27T15:00:00Z")).map((x) => x[1]), [0, 5, 7]); // 한국 월요일 0시
});
