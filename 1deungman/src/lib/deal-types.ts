import type { WHO } from "./family.mjs";
export interface Seat { pct: number; ok: boolean | null; taken: boolean; mine: boolean }
export interface Offer { v: number; price: number; place: string; seats: Seat[] }
export interface ParentDeal { role: "parent"; grp: string; who: keyof typeof WHO; code: string; items: { id: string; name: string }[]; pick: number; parent: "yes" | "none" | null }
export interface Trip { v: number; at: string; ask: string; how: "store" | "net"; yes: number; no: number; mine: boolean | null }
export interface FamilyDeal extends Omit<ParentDeal, "role"> { role: "family"; pid: string; owner: boolean; trip: Trip | null; offer: Offer | null }
