// 제2화: 제품을 살 날부터 2주 뒤에 "써 보니까 어떠세요?"를 여쭤본다.
export const SEQUEL_DAYS = 14;
export const AFTER = { ok: "이제 진짜 괜찮다", still: "아직 그래" };
const DAY = 86_400_000;
const KST = 9 * 3_600_000;
const dayOf = (ms) => Math.floor((ms + KST) / DAY); // 한국 날짜로 센다
export const dueDay = (at) => dayOf(Date.parse(at)) + SEQUEL_DAYS;
export const daysLeft = (at, now = Date.now()) => Math.max(0, dueDay(at) - dayOf(now));
const parts = (day) => new Date(day * DAY).toISOString().slice(0, 10).split("-");
export const dueText = (at) => { const [, m, d] = parts(dueDay(at)); return `${Number(m)}월 ${Number(d)}일`; };

// 휴대폰 달력에 넣는 파일. 부모님이 고르신 말이나 제품 이름은 달력에 적지 않는다.
const esc = (s) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
export function calendar({ id, at, title, url, now = Date.now() }) {
  const day = dueDay(at);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//1deungman//KO", "BEGIN:VEVENT", `UID:${id}@1deungman`, `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${parts(day).join("")}`, `DTEND;VALUE=DATE:${parts(day + 1).join("")}`, `SUMMARY:${esc(title)}`, `URL:${url}`, `DESCRIPTION:${esc(url)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT10H", `DESCRIPTION:${esc(title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

export const sequelTitle = (name) => `제2화: ${name}께 써 보니까 어떤지 여쭤보기`;
// 구글 캘린더의 일정 만들기 화면을 바로 연다. 파일을 내려받지 않는다.
export function googleCalendar({ at, title, url }) {
  const day = parts(dueDay(at)).join("");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${day}T100000/${day}T103000`, ctz: "Asia/Seoul", details: `이 링크를 열고 "제2화 보내기"를 누르세요.\n${url}` })}`;
}
// 살 날로 고를 수 있는 것: 오늘, 이번 토요일, 일주일 뒤 (한국 날짜 기준)
export function buyDays(now = Date.now()) {
  const week = (dayOf(now) + 4) % 7; // 0 일요일, 6 토요일
  const sat = week === 0 ? 0 : 6 - week;
  return [["오늘", 0], ...(sat ? [["이번 토요일", sat]] : []), ["다음 주쯤", 7]];
}
