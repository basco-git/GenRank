// 제2화: 제품을 산 날부터 2주 뒤에 "써 보니까 어떠세요?"를 여쭤본다.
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
