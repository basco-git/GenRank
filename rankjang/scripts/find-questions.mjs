// 새 제품군을 넣기 전에 상황 질문이 충분한지 확인한다. FIND="에어컨,TV" node scripts/find-questions.mjs
const words = (process.env.FIND || "").split(",").map((w) => w.trim()).filter(Boolean);
const all = [];
for (let offset = 0, total = 1; offset < total; offset += 200) {
  const res = await fetch(`https://www.genrank.com/api/v2/categories/products/questions?language=ko&limit=200&offset=${offset}`, {
    headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`${res.status} offset ${offset}`);
  const body = await res.json();
  total = body.total;
  all.push(...body.questions.filter((q) => q.status === "active"));
  await new Promise((r) => setTimeout(r, 2500));
}
console.log(`FOUND 전체 ${all.length}개`);
for (const w of words) {
  const hit = all.filter((q) => q.text.toLowerCase().includes(w.toLowerCase()));
  console.log(`FOUND ## ${w} ${hit.length}개`);
  for (const q of hit) console.log(`FOUND ${q.text} | ${q.slug} | ${q.weeks_measured}주`);
}
