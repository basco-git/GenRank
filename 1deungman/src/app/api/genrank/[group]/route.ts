import { unstable_cache } from "next/cache";
import { findGroup, weekStart } from "@/lib/data";
import { fetchGroup, GenrankError } from "@/lib/genrank.mjs";
import { RULES } from "../../../../../scripts/product-rules.mjs";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const DAY = 60 * 60 * 24;
const COOLDOWN_MS = 10 * 60 * 1000;
// 실패한 직후에는 방문자마다 다시 부르지 않는다.
const failed = new Map<string, { until: number; reason: string }>();

// 제품군마다 하루 한 번만 GenRank API를 부르고 계산 결과를 저장한다.
// 저장된 주(weekStart)가 바뀌어 새로 배포되면 키가 달라져 바로 다시 읽는다.
const readLive = (key: string) =>
  unstable_cache(
    async () => ({
      group: await fetchGroup(key, (RULES as Record<string, unknown>)[key], { apiKey: process.env.GENRANK_API_KEY }),
      fetchedAt: new Date().toISOString(),
    }),
    ["genrank-group", key, weekStart],
    { revalidate: DAY },
  )();

const fail = (reason: string) => Response.json({ reason }, { status: 503, headers: { "Cache-Control": "no-store" } });

export async function GET(_req: Request, { params }: { params: Promise<{ group: string }> }) {
  const stored = findGroup((await params).group);
  if (!stored) return Response.json({ reason: "unknown-group" }, { status: 404 });
  const recent = failed.get(stored.key);
  if (recent && recent.until > Date.now()) return fail(recent.reason);
  try {
    const live = await readLive(stored.key);
    failed.delete(stored.key);
    return Response.json(live, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } });
  } catch (e) {
    const reason = e instanceof GenrankError ? e.reason : "failed";
    console.error("GenRank API:", (e as Error).message);
    failed.set(stored.key, { until: Date.now() + COOLDOWN_MS, reason });
    return fail(reason);
  }
}
