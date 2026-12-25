// 새 가전 자랑 사진. 부모님이 직접 고른 사진 한 장만 맡아 두고, 링크를 아는 사람만 본다. 언제든 지울 수 있다.
// 휴대폰에서 줄여 다시 그린 JPEG만 받는다. 다시 그리면 찍은 장소 같은 정보는 빠진다.
import { KEEP_DAYS, newId } from "./rooms.mjs";
export const MAX_BYTES = 400_000;
const DAILY_MAX = 300, TOTAL_MAX = 1000;
// 받은 글에서 JPEG만 꺼낸다. 찍은 장소가 들어갈 수 있는 Exif가 남아 있으면 받지 않는다.
export function jpegOf(text) {
  const m = typeof text === "string" && text.length < MAX_BYTES * 1.4 && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(text);
  if (!m) return null;
  const b = Buffer.from(m[1], "base64");
  return b.length > 100 && b.length <= MAX_BYTES && b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9 && !b.includes("Exif\0") ? m[1] : null;
}
export function createShows(sql) {
  let ready;
  const init = () => (ready ??= sql`create table if not exists shows (
    id text primary key, room text not null unique, grp text not null, who text not null, product text not null, photo text not null, created_at timestamptz not null default now())`.catch((e) => { ready = undefined; throw e; }));
  return {
    // 방 하나에 사진도 하나. 다시 올리면 같은 링크의 사진이 바뀐다.
    async put({ room, grp, who, product, photo }) {
      await init();
      await sql`delete from shows where created_at < now() - ${KEEP_DAYS} * interval '1 day'`;
      const rows = await sql`insert into shows (id, room, grp, who, product, photo)
        select ${newId()}, ${room}, ${grp}, ${who}, ${product}, ${photo}
        where exists (select 1 from shows where room = ${room}) or ((select count(*) from shows) < ${TOTAL_MAX} and (select count(*) from shows where created_at > now() - interval '1 day') < ${DAILY_MAX})
        on conflict (room) do update set photo = excluded.photo, product = excluded.product, created_at = now() returning id`;
      return rows[0]?.id ?? null;
    },
    async get(id) { await init(); return (await sql`select grp, who, product, created_at from shows where id = ${id} and created_at > now() - ${KEEP_DAYS} * interval '1 day'`)[0] ?? null; },
    async photo(id) { await init(); return (await sql`select photo from shows where id = ${id} and created_at > now() - ${KEEP_DAYS} * interval '1 day'`)[0]?.photo ?? null; },
    async of(room) { await init(); return (await sql`select id from shows where room = ${room}`)[0]?.id ?? null; },
    async drop(room) { await init(); await sql`delete from shows where room = ${room}`; },
  };
}
