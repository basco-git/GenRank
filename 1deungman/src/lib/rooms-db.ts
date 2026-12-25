import { neon } from "@neondatabase/serverless";
import { createDeals } from "./deal.mjs";
import { createDuels } from "./duels.mjs";
import type { FamilyDeal, ParentDeal } from "./deal-types";
import { createRooms } from "./rooms.mjs";

export interface Room { grp: string; who: string; code: string | null; bought: string | null; bought_at: string | Date | null; after: string | null }
interface Rooms { create(grp: string, who: string): Promise<string | null>; get(id: string): Promise<Room | null>; answer(id: string, code: string): Promise<boolean>; buy(id: string, product: string | null, days?: number): Promise<boolean>; say(id: string, word: string): Promise<boolean> }
export interface Score { hits: number; picks: number; score: number }
interface Duels { open(d: { room: string; grp: string; who: string; code: string; first: Score | null }): Promise<string>; get(id: string): Promise<{ grp: string; who: string; code: string; first: Score | null } | null>; play(id: string, result: Score): Promise<void>; plays(room: string): Promise<Score[]> }
type Deal = ParentDeal | FamilyDeal;
interface Deals {
  create(input: { grp: string; who: string; code: string; items: { id: string; name: string }[]; key: string }): Promise<string | null>;
  get(id: string, key?: string | null): Promise<Deal | null>;
  act(id: string, body: object, key: string | null): Promise<{ deal?: Deal; reason?: string }>;
}
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = url ? neon(url) : null;
// 저장소가 없으면 null. 화면은 예전처럼 링크로 답을 주고받는다.
export const rooms = sql ? (createRooms(sql) as unknown as Rooms) : null;
export const deals = sql ? (createDeals(sql) as unknown as Deals) : null;
export const duels = sql ? (createDuels(sql) as unknown as Duels) : null;
