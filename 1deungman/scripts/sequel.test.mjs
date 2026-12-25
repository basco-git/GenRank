import { test } from "node:test";
import assert from "node:assert/strict";
import { androidCalendar, askEvent, autoAsk, badTrip, calendar, daysLeft, fromKst, googleCalendar, quickDays, toKst, tripEvent, whenText } from "../src/lib/sequel.mjs";

const NOW = Date.parse("2026-12-25T03:00:00Z"); // 한국 금요일 낮 12시
test("여쭤볼 날은 산 날부터 2주 뒤 저녁 7시로 저절로 잡힌다", () => {
  assert.equal(whenText(autoAsk("2026-12-25T14:59:00Z")), "1월 8일(금) 저녁 7시"); // 한국 25일 밤 11시 59분
  assert.equal(whenText(autoAsk("2026-12-25T15:00:00Z")), "1월 9일(토) 저녁 7시"); // 한국 26일 0시
});
test("화면의 날짜와 시각은 한국 시각이고 되돌려도 같다", () => {
  assert.equal(fromKst("2026-12-27", "14:00"), "2026-12-27T05:00:00.000Z");
  assert.deepEqual(toKst("2026-12-27T05:00:00.000Z"), { day: "2026-12-27", time: "14:00" });
  assert.deepEqual([daysLeft("2026-12-27T05:00:00Z", NOW), daysLeft("2026-12-20T05:00:00Z", NOW)], [2, 0]);
});
test("지난 날, 너무 먼 날, 살 날보다 앞선 여쭤볼 날은 거른다", () => {
  const at = fromKst("2026-12-27", "14:00");
  assert.equal(badTrip({ at, ask: autoAsk(at) }, NOW), null);
  assert.equal(badTrip({ at: fromKst("2026-12-25", "10:00"), ask: autoAsk(at) }, NOW), null); // 오늘 이미 산 것도 된다
  assert.deepEqual([{ at: fromKst("2026-12-24", "20:00"), ask: at }, { at: fromKst("2027-06-01", "10:00"), ask: at }, { at: 5, ask: at }].map((t) => badTrip(t, NOW)), ["at", "at", "at"]);
  assert.deepEqual([{ at, ask: at }, { at, ask: "" }, { at, ask: fromKst("2027-08-01", "10:00") }].map((t) => badTrip(t, NOW)), ["ask", "ask", "ask"]);
});
test("바로 고를 날은 이번 주말과 다음 토요일이다", () => {
  const days = (t) => quickDays(Date.parse(t)).map((x) => x[1]);
  assert.deepEqual(days("2026-12-25T03:00:00Z"), ["2026-12-26", "2026-12-27", "2027-01-02"]); // 금요일
  assert.deepEqual(days("2026-12-26T03:00:00Z"), ["2026-12-26", "2026-12-27", "2027-01-02"]); // 토요일
  assert.deepEqual(days("2026-12-27T03:00:00Z"), ["2026-12-27", "2027-01-02"]); // 일요일
});
test("달력 파일에는 사러 가는 날과 여쭤볼 날이 함께 들어가고 특수 글자를 감싼다", () => {
  const url = "https://a.b/room/A", at = "2026-12-27T05:00:00.000Z";
  const ics = calendar([tripEvent({ id: "A", at, who: "엄마", thing: "TV, 큰 것", url }), askEvent({ id: "A", ask: autoAsk(at), who: "엄마", url })], NOW);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.match(ics, /DTSTART:20261227T050000Z\r\nDTEND:20261227T070000Z/);
  assert.match(ics, /DTSTART:20270110T100000Z/);
  assert.match(ics, /SUMMARY:엄마 TV\\, 큰 것 사러 가기\r\n/);
  assert.match(ics, /구매하셨나요\? 엄마께/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.equal(ics.split("\r\n").every((l) => !l.includes("\n")), true);
});
test("구글 캘린더 주소는 한국 시각이고 링크가 들어 있다", () => {
  const q = new URL(googleCalendar({ at: "2026-12-27T05:00:00Z", minutes: 120, title: "사러 가기", url: "https://a.b/room/A" })).searchParams;
  assert.equal(q.get("dates"), "20261227T140000/20261227T160000");
  assert.match(q.get("details"), /https:\/\/a\.b\/room\/A/);
});
test("안드로이드는 구글 캘린더 앱을 지정해 열고, 못 열면 캘린더 파일로 넘어간다", () => {
  const link = androidCalendar({ at: "2026-12-27T05:00:00Z", minutes: 120, title: "엄마 청소기 사러 가기", url: "https://a.b/room/A", ics: "https://a.b/api/room/A/calendar?only=trip" });
  const [url, intent] = link.split("#Intent;");
  const q = new URL(url.replace("intent://", "https://"));
  assert.equal(q.host + q.pathname, "www.google.com/calendar/event");
  assert.equal(q.searchParams.get("dates"), "20261227T050000Z/20261227T070000Z");
  assert.equal(q.searchParams.get("text"), "엄마 청소기 사러 가기");
  assert.ok(!url.includes("+") && !url.includes(";"));
  assert.match(intent, /^scheme=https;package=com\.google\.android\.calendar;S\.browser_fallback_url=https%3A%2F%2Fa\.b%2Fapi%2Froom%2FA%2Fcalendar%3Fonly%3Dtrip;end$/);
});
