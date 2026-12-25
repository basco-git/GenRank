// 사러 갈 날과 제2화. 날을 잡으면 2주 뒤 저녁에 "써 보니까 어떠세요?"를 여쭤볼 날이 저절로 잡힌다.
export const SEQUEL_DAYS = 14, ASK_HOUR = 19; // 저녁 드신 뒤쯤
export const AFTER = { ok: "이제 진짜 괜찮다", still: "아직 그래" };
export const MAX_AHEAD = 90; // 살 날은 90일 안, 여쭤볼 날은 산 뒤 90일 안
const DAY = 86_400_000;
const KST = 9 * 3_600_000;
const ms = (t) => (typeof t === "number" ? t : Date.parse(t));
export const dayOf = (t) => Math.floor((ms(t) + KST) / DAY); // 한국 날짜로 센다
const pad = (n) => String(n).padStart(2, "0");
const kst = (t) => new Date(ms(t) + KST).toISOString();

// 화면의 날짜 칸(2026-12-27)과 시각 칸(14:00)은 언제나 한국 시각이다.
export const fromKst = (day, time) => new Date(`${day}T${time}:00+09:00`).toISOString();
export const toKst = (t) => ({ day: kst(t).slice(0, 10), time: kst(t).slice(11, 16) });
export const autoAsk = (at) => fromKst(toKst(ms(at) + SEQUEL_DAYS * DAY).day, `${ASK_HOUR}:00`);

export const daysLeft = (t, now = Date.now()) => Math.max(0, dayOf(t) - dayOf(now));
const WEEK = "일월화수목금토";
export const dayText = (t) => { const d = new Date(ms(t) + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${WEEK[d.getUTCDay()]})`; };
export function whenText(t) {
  const d = new Date(ms(t) + KST), h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${dayText(t)} ${h < 12 ? "오전" : h < 18 ? "오후" : "저녁"} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
}
// 저장해도 되는 날인지 본다. 살 날은 오늘부터, 여쭤볼 날은 살 날 뒤여야 한다.
export function badTrip({ at, ask }, now = Date.now()) {
  const a = typeof at === "string" ? Date.parse(at) : NaN, b = typeof ask === "string" ? Date.parse(ask) : NaN;
  if (!Number.isFinite(a) || dayOf(a) < dayOf(now) || a > now + MAX_AHEAD * DAY) return "at";
  return !Number.isFinite(b) || b <= a || b > a + MAX_AHEAD * DAY ? "ask" : null;
}
// 바로 고를 수 있는 날: 이번 주말과 다음 주말 (한국 날짜 기준)
export function quickDays(now = Date.now()) {
  const today = dayOf(now), week = (today + 4) % 7; // 0 일요일, 6 토요일
  const iso = (d) => new Date(d * DAY).toISOString().slice(0, 10);
  const sat = today + (6 - week);
  return [...(week === 0 ? [["오늘", iso(today)]] : week === 6 ? [["오늘", iso(today)], ["내일", iso(today + 1)]] : [["이번 토요일", iso(sat)], ["이번 일요일", iso(sat + 1)]]), ["다음 토요일", iso(week === 0 ? sat : sat + 7)]];
}

export const tripTitle = (who, thing) => `${who} ${thing} 사러 가기`;
export const askTitle = (who) => `구매하셨나요? ${who}께 “써 보니까 어떠세요?” 여쭤보기`;

// 휴대폰 달력에 넣는 파일. 부모님이 고르신 말이나 제품 이름은 달력에 적지 않는다.
const esc = (s) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
const stamp = (t) => new Date(ms(t)).toISOString().replace(/[-:]|\.\d+/g, "");
export function calendar(events, now = Date.now()) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//1deungman//KO", ...events.flatMap(({ id, at, minutes = 30, title, url, alarm }) => ["BEGIN:VEVENT", `UID:${id}@1deungman`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(at)}`, `DTEND:${stamp(ms(at) + minutes * 60_000)}`, `SUMMARY:${esc(title)}`, `URL:${url}`, `DESCRIPTION:${esc(url)}`,
    ...alarm.flatMap((a) => ["BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:${a}`, `DESCRIPTION:${esc(title)}`, "END:VALARM"]), "END:VEVENT"]), "END:VCALENDAR", ""].join("\r\n");
}
export const tripEvent = ({ id, at, who, thing, url }) => ({ id: `${id}-trip`, at, minutes: 120, title: tripTitle(who, thing), url, alarm: ["-P1D", "-PT2H"] });
export const askEvent = ({ id, ask, who, url }) => ({ id: `${id}-ask`, at: ask, title: askTitle(who), url, alarm: ["PT0S"] });
// 구글 캘린더의 일정 만들기 화면을 바로 연다. 파일을 내려받지 않는다.
export function googleCalendar({ at, minutes = 30, title, url }) {
  const local = (t) => kst(t).slice(0, 19).replace(/[-:]/g, "");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${local(at)}/${local(ms(at) + minutes * 60_000)}`, ctz: "Asia/Seoul", details: `이 링크를 열면 이어서 할 수 있어요.\n${url}` })}`;
}
// 안드로이드는 구글 캘린더 앱을 지정해 연다. 앱이 받는 주소는 www.google.com/calendar/event다(calendar.google.com은 PC 화면이 뜬다).
// 앱이 없거나 받지 못하면 휴대폰이 캘린더 파일(ics)을 대신 연다.
export function androidCalendar({ at, minutes = 30, title, url, ics }) {
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(at)}/${stamp(ms(at) + minutes * 60_000)}`, details: `이 링크를 열면 이어서 할 수 있어요.\n${url}` });
  return `intent://www.google.com/calendar/event?${String(q).replace(/\+/g, "%20")}#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=${encodeURIComponent(ics)};end`;
}
