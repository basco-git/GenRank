import { findGroup, findProduct, weekStart } from "@/lib/data";
import { activeKeys, decodeWeights, rerank } from "@/lib/engine.mjs";

// 수첩에 적힌 말로 이번 주 1등이 무엇인지 알려 준다.
export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const group = findGroup(q.get("g") ?? "");
  const weights = group && decodeWeights(group.situations.map((s) => s.key), q.get("w"));
  if (!group || !weights || !activeKeys(weights).length) return Response.json({ reason: "bad-request" }, { status: 400 });
  const best = findProduct(group, rerank(group.products, weights)[0].id)!;
  return Response.json({ id: best.id, name: best.name, week: weekStart });
}
