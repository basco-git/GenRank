// 부모님의 답을 자녀 화면에 바로 띄우려고 잠깐 맡아 두는 곳. 이름·연락처는 받지 않고 30일이 지나면 지운다.
export const ROOM_ID = /^[A-Za-z0-9_-]{16}$/;
export const CODE = /^[0-3]{1,12}$/;
// 답을 받은 뒤 제품군의 상황 수가 바뀌면 옛 답은 읽을 수 없다. 그때는 답이 없는 것으로 본다.
export const fitCode = (code, count) => (typeof code === "string" && code.length === count && CODE.test(code) && /[1-3]/.test(code) ? code : null);
const DAILY_MAX = 5000; // 장난으로 쌓이는 것을 막는 하루 한도

// 저장된 줄에서 제2화에 쓰는 것만 꺼낸다.
export const sequelOf = (room) => (room.bought ? { product: room.bought, at: new Date(room.bought_at).toISOString(), after: room.after ?? null } : null);

export const newId = () => Buffer.from(crypto.getRandomValues(new Uint8Array(12))).toString("base64url");

// sql: Neon과 같은 템플릿 함수. 결과는 행 배열이다.
export function createRooms(sql) {
  let ready;
  const init = () => (ready ??= (async () => {
    await sql`create table if not exists ask_rooms (
      id text primary key, grp text not null, who text not null, code text,
      created_at timestamptz not null default now(), answered_at timestamptz)`;
    await sql`alter table ask_rooms add column if not exists bought text, add column if not exists bought_at timestamptz, add column if not exists after text`;
  })().catch((e) => { ready = undefined; throw e; }));
  // 맡아 두는 기간은 30일. 살 날을 잡으면 그날부터 다시 30일이라 2주 뒤 안부까지 남는다.
  return {
    async create(grp, who) {
      await init();
      await sql`delete from ask_rooms where coalesce(bought_at, created_at) < now() - interval '30 days'`;
      const id = newId();
      const rows = await sql`insert into ask_rooms (id, grp, who)
        select ${id}, ${grp}, ${who} where (select count(*) from ask_rooms where created_at > now() - interval '1 day') < ${DAILY_MAX}
        returning id`;
      return rows[0]?.id ?? null;
    },
    async get(id) {
      await init();
      const rows = await sql`select grp, who, code, bought, bought_at, after from ask_rooms where id = ${id} and coalesce(bought_at, created_at) > now() - interval '30 days'`;
      return rows[0] ?? null;
    },
    // 마음이 바뀌면 다시 보낼 수 있게 덮어쓴다.
    async answer(id, code) {
      await init();
      const rows = await sql`update ask_rooms set code = ${code}, answered_at = now() where id = ${id} and coalesce(bought_at, created_at) > now() - interval '30 days' returning id`;
      return rows.length > 0;
    },
    // 답을 받은 뒤에만 살 수 있다. 살 날은 오늘부터 며칠 뒤(days)로 받고, 다시 고르면 바뀐다. null이면 취소.
    async buy(id, product, days = 0) {
      await init();
      const rows = product === null
        ? await sql`update ask_rooms set bought = null, bought_at = null, after = null where id = ${id} and created_at > now() - interval '30 days' returning id`
        : await sql`update ask_rooms set bought = ${product}, bought_at = now() + ${days} * interval '1 day', after = null where id = ${id} and code is not null and coalesce(bought_at, created_at) > now() - interval '30 days' returning id`;
      return rows.length > 0;
    },
    async say(id, word) {
      await init();
      const rows = await sql`update ask_rooms set after = ${word} where id = ${id} and bought is not null and bought_at > now() - interval '30 days' returning id`;
      return rows.length > 0;
    },
  };
}
