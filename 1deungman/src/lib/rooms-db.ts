import { neon } from "@neondatabase/serverless";
import { createDeals } from "./deal.mjs";
import { createDuels } from "./duels.mjs";
import type { FamilyDeal, ParentDeal } from "./deal-types";
import { createRooms } from "./rooms.mjs";
import { createShows } from "./shows.mjs";

export interface Room { grp: string; who: string; code: string | null; bought: string | null; bought_at: string | Date | null; after: string | null; ask_at: string | Date | null; pick: string | null; deal: string | null }
interface Rooms { create(grp: string, who: string): Promise<string | null>; get(id: string): Promise<Room | null>; answer(id: string, code: string): Promise<boolean>; pick(id: string, product: string | null): Promise<boolean>; join(id: string, deal: string): Promise<void>; buy(id: string, product: string | null, at?: string, ask?: string | null): Promise<boolean>; say(id: string, word: string): Promise<boolean> }
export interface Score { hits: number; picks: number; score: number }
interface Duels { open(d: { room: string; grp: string; who: string; code: string; first: Score | null }): Promise<string>; get(id: string): Promise<{ room: string; grp: string; who: string; code: string; first: Score | null } | null>; play(id: string, result: Score): Promise<void>; plays(room: string): Promise<Score[]> }
type Deal = ParentDeal | FamilyDeal;
interface NewDeal { grp: string; who: string; code: string; items: { id: string; name: string }[]; key: string; room?: string | null; liked?: string | null }
interface Sync { room: string; product: string | null; trip: { at: string; ask: string } | null }
interface Shows { put(s: { room: string; grp: string; who: string; product: string; photo: string }): Promise<string | null>; get(id: string): Promise<{ grp: string; who: string; product: string } | null>; photo(id: string): Promise<string | null>; of(room: string): Promise<string | null>; drop(room: string): Promise<void> }
interface Deals {
  create(input: NewDeal): Promise<string | null>;
  renew(id: string, input: NewDeal): Promise<{ sync: Sync | null } | null>;
  get(id: string, key?: string | null): Promise<Deal | null>;
  act(id: string, body: object, key: string | null): Promise<{ deal?: Deal; reason?: string; sync?: Sync | null }>;
}
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = url ? neon(url) : null;
// 저장소가 없으면 null. 화면은 예전처럼 링크로 답을 주고받는다.
export const rooms = sql ? (createRooms(sql) as unknown as Rooms) : null;
export const deals = sql ? (createDeals(sql) as unknown as Deals) : null;
export const duels = sql ? (createDuels(sql) as unknown as Duels) : null;
export const shows = sql ? (createShows(sql) as unknown as Shows) : null;
