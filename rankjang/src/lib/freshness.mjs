// 데이터 신선도 판정. 측정 주는 일요일(KST) 시작, 새 측정은 다음 일요일에 시작된다.
// 새 측정 주 시작 후 유예 기간(기본 2일)이 지나도 화면 데이터가 이전 주면 "갱신 지연"으로 본다.
// 주간 자동 갱신(GitHub Actions)이 실패하거나 늦어질 때 화면이 스스로 알리는 장치다.
export const STALE_GRACE_DAYS = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateOnly(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function formatDateOnly(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

// 현재 시각을 KST 날짜(YYYY-MM-DD 기준 자정 UTC ms)로 바꾼다.
export function kstDateMs(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")));
}

export function dataFreshness(weekStart, now = new Date(), graceDays = STALE_GRACE_DAYS) {
  const weekMs = parseDateOnly(weekStart);
  if (weekMs === null) {
    return { stale: true, ageDays: null, nextWeekStart: null, staleSince: null };
  }
  const todayMs = kstDateMs(now);
  const ageDays = Math.round((todayMs - weekMs) / DAY_MS);
  const nextWeekMs = weekMs + 7 * DAY_MS;
  const staleSinceMs = nextWeekMs + graceDays * DAY_MS;
  return {
    stale: todayMs >= staleSinceMs,
    ageDays,
    nextWeekStart: formatDateOnly(nextWeekMs),
    staleSince: formatDateOnly(staleSinceMs),
  };
}
