// 가족 결정: 부모님의 "이걸로 / 다른 거"와 형제자매의 비용 분담 동의를 한곳에 모은다.
// 이름·연락처·계좌는 받지 않고 돈을 보내지도 않는다. 마지막으로 바뀐 날부터 180일이 지나면 읽을 수 없다.
import { KEEP_DAYS, newId, ROOM_ID } from "./rooms.mjs";
import { badTrip } from "./sequel.mjs";

export const PLACES = ["네이버 쇼핑", "다나와", "쿠팡", "제조사 공식몰", "매장", "그 밖의 곳"];
export const SEATS = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째"];
export const MIN_PRICE = 1000;
export const MAX_PRICE = 100_000_000;
const MAX_ITEMS = 3, MAX_GO = 12;
const DAILY_MAX = 5000;

export const evenParts = (n) => Array.from({ length: n }, (_, i) => Math.floor(100 / n) + (i < 100 % n ? 1 : 0));

// 비율대로 나눈 금액. 원 단위 우수리는 비율이 있는 첫 사람이 내서 합계가 값과 똑같다.
export function amounts(price, parts) {
  const out = parts.map((p) => Math.floor((price * p) / 100));
  out[Math.max(0, parts.findIndex((p) => p > 0))] += price - out.reduce((a, b) => a + b, 0);
  return out;
}
export const badOffer = (o) => {
  if (!Number.isInteger(o?.price) || o.price < MIN_PRICE || o.price > MAX_PRICE) return "price";
  if (!PLACES.includes(o.place)) return "place";
  if (!Array.isArray(o.parts) || o.parts.length < 2 || o.parts.length > SEATS.length || !o.parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 100)) return "parts";
  return o.parts.reduce((a, b) => a + b, 0) === 100 ? null : "sum";
};
export const allAgreed = (offer) => Boolean(offer) && offer.seats.every((s) => s.ok === true);

// liked: 부모님이 속말을 고른 화면에서 이어서 "좋다, 이걸로"를 누르신 제품. 있으면 다시 여쭤보지 않는다.
export const newDeal = ({ grp, who, code, items, key, room = null, liked = null }) => {
  const list = items.slice(0, MAX_ITEMS), at = list.findIndex((i) => i.id === liked);
  return { grp, who, code, items: list, key, room, pick: Math.max(0, at), parent: at < 0 ? null : "yes", offer: null, offers: 0, trip: null, trips: 0, go: {} };
};

class Refuse extends Error {}
const refuse = (why) => { throw new Refuse(why); };

// 방과 이어져 있으면 살 날과 제품을 방에도 적어야 한다. 부르는 쪽이 받아서 적는다.
const syncOf = (d) => (d.room ? { room: d.room, product: d.trip && d.parent !== "none" ? d.items[d.pick].id : null, trip: d.trip } : null);

// 부모님 답. 제품이 바뀌면 값도 달라지므로 분담 제안을 지운다.
export function parentSays(d, { pick, say }) {
  if (pick !== d.pick) refuse("changed");
  if (say === "yes") return { ...d, parent: "yes" };
  if (say === "again") return { ...d, pick: 0, parent: null, offer: null };
  if (say !== "other") refuse("bad-request");
  return d.pick + 1 < d.items.length ? { ...d, pick: d.pick + 1, parent: null, offer: null } : { ...d, parent: "none", offer: null };
}
export function familySays(d, body, key) {
  // 사러 갈 날. 날이 바뀌면 같이 간다는 답도 다시 받는다.
  if (body.do === "trip") {
    if (key !== d.key) refuse("not-owner");
    if (body.at === null) return { ...d, trip: null, go: {} };
    if (d.parent === "none" || badTrip(body) || !["store", "net"].includes(body.how)) refuse("bad-request");
    const same = d.trip && d.trip.at === body.at && d.trip.how === body.how, trips = (d.trips ?? 0) + (same ? 0 : 1);
    return { ...d, trips, trip: { v: trips, at: body.at, ask: body.ask, how: body.how }, go: same ? d.go : {} };
  }
  if (body.do === "join") {
    if (!d.trip || body.v !== d.trip.v) refuse("changed");
    const go = d.go ?? {};
    if (typeof body.ok !== "boolean" || !key || (!(key in go) && Object.keys(go).length >= MAX_GO)) refuse("bad-request");
    return { ...d, go: { ...go, [key]: body.ok } };
  }
  if (body.do === "offer") {
    if (key !== d.key) refuse("not-owner");
    if (body.pick !== d.pick) refuse("changed");
    if (d.parent === "none" || badOffer(body)) refuse("bad-request");
    // 값이나 비율이 바뀌면 앞서 받은 동의는 쓸 수 없다. 모두 다시 동의해야 한다.
    return { ...d, offers: d.offers + 1, offer: { v: d.offers + 1, price: body.price, place: body.place, seats: body.parts.map((pct) => ({ pct, ok: null, key: null })) } };
  }
  if (body.do === "vote") {
    if (!d.offer || body.v !== d.offer.v) refuse("changed");
    const seat = d.offer.seats[body.seat];
    if (!Number.isInteger(body.seat) || !seat || typeof body.ok !== "boolean") refuse("bad-request");
    if (seat.key && seat.key !== key) refuse("taken");
    // 한 브라우저는 한 자리만 맡는다. 자리를 잘못 골랐으면 옮긴다.
    const seats = d.offer.seats.map((s, i) => (i === body.seat ? { ...s, ok: body.ok, key } : s.key === key ? { ...s, ok: null, key: null } : s));
    return { ...d, offer: { ...d.offer, seats } };
  }
  return refuse("bad-request");
}

// 밖으로 내보내는 모습. 열쇠는 빼고, 부모님께는 값과 분담 얘기를 보내지 않는다.
export const parentView = (d) => ({ grp: d.grp, who: d.who, code: d.code, items: d.items, pick: d.pick, parent: d.parent });
export const familyView = (d, pid, key) => ({
  ...parentView(d), pid, owner: Boolean(key) && key === d.key,
  trip: d.trip ? { ...d.trip, yes: Object.values(d.go ?? {}).filter(Boolean).length, no: Object.values(d.go ?? {}).filter((x) => !x).length, mine: (key && d.go?.[key]) ?? null } : null,
  offer: d.offer && { v: d.offer.v, price: d.offer.price, place: d.offer.place, seats: d.offer.seats.map((s) => ({ pct: s.pct, ok: s.ok, taken: Boolean(s.key), mine: Boolean(key) && s.key === key })) },
});

// sql: Neon과 같은 템플릿 함수. 결과는 행 배열이다.
export function createDeals(sql) {
  let ready;
  const init = () => (ready ??= sql`create table if not exists family_deals (
    id text primary key, pid text not null unique, state text not null, rev integer not null default 0,
    created_at timestamptz not null default now())`.then(() => sql`alter table family_deals add column if not exists used_at timestamptz`).catch((e) => { ready = undefined; throw e; }));
  const read = async (id) => {
    await init();
    const rows = await sql`select id, pid, state, rev from family_deals where (id = ${id} or pid = ${id}) and greatest(created_at, used_at) > now() - ${KEEP_DAYS} * interval '1 day'`;
    return rows[0] ? { ...rows[0], state: JSON.parse(rows[0].state) } : null;
  };
  return {
    async create(input) {
      await init();
      await sql`delete from family_deals where greatest(created_at, used_at) < now() - ${KEEP_DAYS} * interval '1 day'`;
      const id = newId();
      const rows = await sql`insert into family_deals (id, pid, state)
        select ${id}, ${newId()}, ${JSON.stringify(newDeal(input))} where (select count(*) from family_deals where created_at > now() - interval '1 day') < ${DAILY_MAX}
        returning id`;
      return rows[0]?.id ?? null;
    },
    // 부모님 주소(pid)와 가족 주소(id)는 서로 다르고, 볼 수 있는 것과 할 수 있는 것도 다르다.
    async get(id, key) {
      const row = await read(id);
      if (!row) return null;
      return row.pid === id ? { role: "parent", ...parentView(row.state) } : { role: "family", ...familyView(row.state, row.pid, key) };
    },
    // 부모님이 말을 다시 고르셨으면 같은 화면의 제품만 새로 바꾼다. 형제에게 보낸 링크와 잡아 둔 날은 그대로다.
    // 방 번호를 아는 사람은 자녀뿐이라, 다른 브라우저에서 열어도 만든 사람으로 본다.
    async renew(id, input) {
      const row = await read(id);
      if (!row || row.id !== id) return null;
      const s = row.state, same = s.code === input.code && (!input.liked || s.parent);
      const { trip = null, trips = 0, go = {} } = s;
      const next = same ? { ...s, key: input.key } : { ...newDeal(input), offers: s.offers, trip, trips, go };
      return (await sql`update family_deals set state = ${JSON.stringify(next)}, rev = rev + 1, used_at = now() where id = ${id} and rev = ${row.rev} returning id`).length ? { sync: syncOf(next) } : null;
    },
    async act(id, body, key) {
      for (let i = 0; i < 5; i++) {
        const row = await read(id);
        if (!row) return { reason: "not-found" };
        const parent = row.pid === id;
        let next;
        try { next = parent ? parentSays(row.state, body) : familySays(row.state, body, key); } catch (e) { if (e instanceof Refuse) return { reason: e.message }; throw e; }
        // 그사이 다른 사람이 바꿨으면 새 상태에서 다시 한다.
        const done = await sql`update family_deals set state = ${JSON.stringify(next)}, rev = rev + 1, used_at = now() where id = ${row.id} and rev = ${row.rev} returning id`;
        if (done.length) return { sync: syncOf(next), deal: parent ? { role: "parent", ...parentView(next) } : { role: "family", ...familyView(next, row.pid, key) } };
      }
      return { reason: "busy" };
    },
  };
}
export const DEAL_ID = ROOM_ID;
