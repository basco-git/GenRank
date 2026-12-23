export const STALE_GRACE_DAYS: number;
export function kstDateMs(now?: Date): number;
export function dataFreshness(
  weekStart: string,
  now?: Date,
  graceDays?: number,
): { stale: boolean; ageDays: number | null; nextWeekStart: string | null; staleSince: string | null };
