import { CHAINS, cleanArea, cleanSpot, findStores } from "@/lib/stores.mjs";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// 위치는 주소창과 기록에 남지 않게 본문으로 받고, 매장을 찾는 데만 쓰고 저장하지 않는다.
export async function POST(req: Request) {
  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) return reply({ reason: "no-key" }, 503);
  const body = await req.json().catch(() => null);
  const chains = Array.isArray(body?.chains) ? [...new Set<string>(body.chains)].filter((c) => typeof c === "string" && Object.hasOwn(CHAINS, c)).slice(0, 3) : [];
  const area = cleanArea(body?.area);
  const where = area ? { area } : cleanSpot(body?.x, body?.y);
  if (!chains.length || !where) return reply({ reason: "bad-request" }, 400);
  try {
    return reply({ stores: await findStores(chains, where, { apiKey }) });
  } catch (e) {
    console.error("매장 찾기:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
