import { findGroup, findProduct } from "./data";
import { saidOf } from "./duels.mjs";
import { ASK, WHO, whoOf } from "./family.mjs";
import { fitCode, sequelOf } from "./rooms.mjs";
import { shows, type Room } from "./rooms-db";
import type { AFTER } from "./sequel.mjs";

// 제2화 화면에 넣을 것. 처음 드린 링크(/ask)와 예전 링크(/again)가 함께 쓴다.
export async function againOf(id: string, room: Room) {
  const group = findGroup(room.grp), sequel = sequelOf(room);
  if (!group || !sequel) return null;
  const says = ASK[group.slug as keyof typeof ASK].says as Record<string, string>, code = fitCode(room.code, group.situations.length);
  const keys: string[] = code ? saidOf(group.situations, code, says) : [];
  return { id, who: whoOf(room.who) as keyof typeof WHO, keys, product: findProduct(group, sequel.product)?.name ?? `새 ${group.name}`, thing: group.name, said: keys.map((k) => says[k]).join(", "), first: sequel.after as keyof typeof AFTER | null, show: (await shows?.of(id).catch(() => null)) ?? null };
}
