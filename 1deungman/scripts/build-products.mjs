// .raw/의 GenRank 응답을 화면용 src/data/products.json으로 정리한다.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RULES } from "./product-rules.mjs";
import { buildGroup } from "../src/lib/build-group.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/data/products.json");

const groups = Object.entries(RULES).map(([k, r]) => buildGroup(k, r, JSON.parse(readFileSync(join(ROOT, ".raw", `${k}.json`), "utf8"))));
const weeks = new Set(groups.map((g) => g.weekStart));
if (weeks.size !== 1) throw new Error(`측정 주가 섞였습니다: ${[...weeks].join(", ")}`);
const [weekStart] = weeks;
if (process.env.EXPECTED_WEEK && process.env.EXPECTED_WEEK !== weekStart) throw new Error(`측정 주 ${weekStart}가 기대한 ${process.env.EXPECTED_WEEK}와 다릅니다`);
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, "utf8")).weekStart > weekStart) throw new Error("더 오래된 주로 덮어쓸 수 없습니다");
writeFileSync(OUT, JSON.stringify({ weekStart, generatedAt: new Date().toISOString(), groups: groups.map(({ weekStart: _w, ...g }) => g) }, null, 1) + "\n");
// 브라우저 묶음에 전체 데이터를 넣지 않으려고 측정 주만 따로 둔다.
writeFileSync(join(ROOT, "src/data/meta.json"), JSON.stringify({ weekStart }) + "\n");
for (const g of groups) {
  const withWhy = g.products.filter((p) => Object.keys(p.why).length).length;
  console.log(`${g.name}: 제품 ${g.products.length}개(이유 문장 있음 ${withWhy}), 상황 ${g.situations.length}개`);
}
