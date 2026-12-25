// 형제 대결: 부모님 속말을 형제가 먼저 맞혀 본다. 결과 화면 주소(room)와 다른 번호를 써서, 받은 사람이 부모님 답을 바꾸거나 미리 볼 수 없다.
// 맞힌 개수만 남기고 이름은 받지 않는다. 30일이 지나면 지운다.
import { newId } from "./rooms.mjs";
export const MAX_PLAYS = 20;

export function createDuels(sql) {
  let ready;
  const init = () => (ready ??= sql`create table if not exists duels (
    id text primary key, room text not null unique, grp text not null, who text not null, code text not null,
    hits integer, plays jsonb not null default '[]', created_at timestamptz not null default now())`.catch((e) => { ready = undefined; throw e; }));
  return {
    // 같은 답이면 같은 번호를 돌려준다. 부모님이 다시 고르셨으면 문제가 바뀐 것이라 앞의 점수는 지운다.
    async open({ room, grp, who, code, hits }) {
      await init();
      await sql`delete from duels where created_at < now() - interval '30 days'`;
      const rows = await sql`insert into duels (id, room, grp, who, code, hits) values (${newId()}, ${room}, ${grp}, ${who}, ${code}, ${hits})
        on conflict (room) do update set plays = case when duels.code = excluded.code then duels.plays else '[]'::jsonb end, code = excluded.code, hits = excluded.hits returning id`;
      return rows[0].id;
    },
    async get(id) {
      await init();
      return (await sql`select grp, who, code, hits from duels where id = ${id} and created_at > now() - interval '30 days'`)[0] ?? null;
    },
    async play(id, hits) {
      await init();
      await sql`update duels set plays = plays || to_jsonb(${hits}::int) where id = ${id} and jsonb_array_length(plays) < ${MAX_PLAYS}`;
    },
    async plays(room) {
      await init();
      return (await sql`select plays from duels where room = ${room}`)[0]?.plays ?? [];
    },
  };
}
// 부모님 답에서 고르신 말의 열쇠만 꺼낸다.
export const saidOf = (situations, code, says) => situations.filter((s, i) => Number(code[i]) > 0 && says[s.key]).map((s) => s.key);
