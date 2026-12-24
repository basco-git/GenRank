import { neon } from "@neondatabase/serverless";
import { createRooms } from "./rooms.mjs";

export interface Room { grp: string; who: string; code: string | null }
interface Rooms { create(grp: string, who: string): Promise<string | null>; get(id: string): Promise<Room | null>; answer(id: string, code: string): Promise<boolean> }
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
// 저장소가 없으면 null. 화면은 예전처럼 링크로 답을 주고받는다.
export const rooms = url ? (createRooms(neon(url)) as unknown as Rooms) : null;
