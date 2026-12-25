// 부모님의 답을 자녀 화면에 바로 띄우려고 맡아 두는 곳. 이름·연락처는 받지 않는다.
// 부모님 링크 하나로 속말, 제품, 써 본 소감까지 이어지도록 한 줄에 모아 둔다. 마지막으로 쓴 날부터 180일이 지나면 지운다.
import { autoAsk } from "./sequel.mjs";
export const KEEP_DAYS = 180;
export const ROOM_ID = /^[A-Za-z0-9_-]{16}$/;
export const CODE = /^[0-3]{1,12}$/;
// 답을 받은 뒤 제품군의 상황 수가 바뀌면 옛 답은 읽을 수 없다. 그때는 답이 없는 것으로 본다.
export const fitCode = (code, count) => (typeof code === "string" && code.length === count && CODE.test(code) && /[1-3]/.test(code) ? code : null);
const DAILY_MAX = 5000; // 장난으로 쌓이는 것을 막는 하루 한도

// 저장된 줄에서 제2화에 쓰는 것만 꺼낸다. 여쭤볼 날을 정하지 않은 옛 줄은 2주 뒤 저녁으로 본다.
export const sequelOf = (room) => {
  if (!room.bought) return null;
  const at = new Date(room.bought_at).toISOString();
  return { product: room.bought, at, ask: room.ask_at ? new Date(room.ask_at).toISOString() : autoAsk(at), after: room.after ?? null };
};

export const newId = () => Buffer.from(crypto.getRandomValues(new Uint8Array(12))).toString("base64url");

// sql: Neon과 같은 템플릿 함수. 결과는 행 배열이다.
export function createRooms(sql) {
  let ready;
  const init = () => (ready ??= (async () => {
    await sql`create table if not exists ask_rooms (
      id text primary key, grp text not null, who text not null, code text,
      created_at timestamptz not null default now(), answered_at timestamptz)`;
    await sql`alter table ask_rooms add column if not exists bought text, add column if not exists bought_at timestamptz, add column if not exists after text,
      add column if not exists ask_at timestamptz, add column if not exists pick text, add column if not exists deal text`;
  })().catch((e) => { ready = undefined; throw e; }));
  // greatest는 빈 칸을 건너뛴다. 살 날이나 여쭤볼 날을 잡으면 그날부터 다시 센다.
  const live = async (id) => (await sql`select grp, who, code, bought, bought_at, after, ask_at, pick, deal from ask_rooms where id = ${id} and greatest(created_at, answered_at, bought_at, ask_at) > now() - ${KEEP_DAYS} * interval '1 day'`)[0] ?? null;
  return {
    async create(grp, who) {
      await init();
      await sql`delete from ask_rooms where greatest(created_at, answered_at, bought_at, ask_at) < now() - ${KEEP_DAYS} * interval '1 day'`;
      const id = newId();
      const rows = await sql`insert into ask_rooms (id, grp, who)
        select ${id}, ${grp}, ${who} where (select count(*) from ask_rooms where created_at > now() - interval '1 day') < ${DAILY_MAX}
        returning id`;
      return rows[0]?.id ?? null;
    },
    async get(id) { await init(); return live(id); },
    // 마음이 바뀌면 다시 보낼 수 있게 덮어쓴다. 말이 바뀌면 고르신 제품은 다시 여쭤본다.
    async answer(id, code) {
      await init();
      if (!(await live(id))) return false;
      return (await sql`update ask_rooms set pick = case when code = ${code} then pick else null end, code = ${code}, answered_at = now() where id = ${id} returning id`).length > 0;
    },
    // 부모님이 같은 화면에서 이어서 고르신 제품. null이면 다시 고르기.
    async pick(id, product) {
      await init();
      if (!(await live(id))) return false;
      return (await sql`update ask_rooms set pick = ${product}, answered_at = now() where id = ${id} and code is not null returning id`).length > 0;
    },
    // 방 하나에 가족 결정 화면도 하나다. 그래야 형제에게 보낸 링크가 계속 같은 곳을 가리킨다.
    async join(id, deal) { await init(); await sql`update ask_rooms set deal = ${deal} where id = ${id}`; },
    // 답을 받은 뒤에만 살 수 있다. 살 날(at)과 여쭤볼 날(ask)은 다시 고르면 바뀐다. 제품이 null이면 취소.
    async buy(id, product, at = new Date().toISOString(), ask = null) {
      await init();
      if (!(await live(id))) return false;
      const rows = product === null
        ? await sql`update ask_rooms set bought = null, bought_at = null, ask_at = null, after = null where id = ${id} returning id`
        : await sql`update ask_rooms set bought = ${product}, bought_at = ${at}::timestamptz, ask_at = ${ask ?? autoAsk(at)}::timestamptz where id = ${id} and code is not null returning id`;
      return rows.length > 0;
    },
    async say(id, word) {
      await init();
      if (!(await live(id))) return false;
      return (await sql`update ask_rooms set after = ${word} where id = ${id} and bought is not null returning id`).length > 0;
    },
  };
}
