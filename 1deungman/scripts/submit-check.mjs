// 제출 직전 확인: 내 코드 = GitHub main = 배포된 사이트 = 제출문에 적은 주소인지 본다.
// 사용: npm run submit-check            확인만
//       npm run submit-check -- --fix   제출문의 커밋 주소를 최신으로 고친 뒤 확인
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { judge, measure } from "./beat.mjs";
import { flow } from "./flow.mjs";

const SITE = "https://1deungman.vercel.app";
const REPO = "https://github.com/basco-git/GenRank/commit/";
const NOTE = process.env.SUBMIT_NOTE || fileURLToPath(new URL("../../../제출자료/제출문.md", import.meta.url));
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const json = async (path) => { const r = await fetch(SITE + path, { signal: AbortSignal.timeout(30_000) }); return { ok: r.ok, body: await r.json() }; };
let bad = 0;
const say = (ok, text, hint) => { if (!ok) bad++; console.log(`${ok ? "통과" : "문제"}  ${text}${ok ? "" : `\n      → ${hint}`}`); };

const main = git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0];
say(!git("status", "--porcelain"), "커밋하지 않은 변경 없음", "커밋하고 푸시하세요.");
say(git("rev-parse", "HEAD") === main, "내 코드가 GitHub main과 같음", "푸시하거나, 자동 갱신 커밋이 있으면 git pull 하세요.");

const live = await json("/api/version").catch(() => null);
say(live?.body.commit === main, "배포된 사이트가 GitHub main과 같음", `배포 중이거나 실패했습니다. 지금 배포된 커밋: ${live?.body.commit ?? "확인 못 함"}`);
const api = await json("/api/genrank/vacuum").catch(() => null);
say(Boolean(api?.ok), "사이트에서 GenRank API 응답을 받음", "Vercel의 GENRANK_API_KEY를 확인하세요.");

// 세 편의 박자. 크롬으로 직접 재므로 30초쯤 걸린다.
const beat = await measure(SITE).catch((e) => e);
say(!(beat instanceof Error) && judge(beat).ok, `첫 화면 세 편의 길이가 비슷함 (${beat instanceof Error ? beat.message : Object.entries(beat).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}초`).join(", ")})`, "npm run beat 로 다시 재고, 그래도 같으면 src/lib/drama.ts의 박자를 보세요.");

// 세 휴대폰 흐름과 버튼 여백. 이 PC의 임시 저장소로만 돌아 공개 사이트에는 답이 남지 않는다. 박자 재기와 겹치지 않게 뒤에 돌린다.
const steps = await flow().catch((e) => e), broke = steps instanceof Error;
say(!broke, "자녀, 엄마, 동생 휴대폰으로 처음부터 결정까지 이어짐", broke ? steps.message.slice(0, 400) : "");
if (!broke) say(!steps.narrow.length, "버튼 글씨가 꽉 차거나 화면이 옆으로 넘치는 곳 없음", steps.narrow.join("\n        "));

if (!existsSync(NOTE)) say(false, "제출문 찾기", `파일이 없습니다: ${NOTE}`);
else {
  let note = readFileSync(NOTE, "utf8");
  const re = /https:\/\/github\.com\/basco-git\/GenRank\/commit\/[0-9a-f]{40}/;
  if (process.argv.includes("--fix") && re.test(note)) { note = note.replace(re, REPO + main); writeFileSync(NOTE, note); }
  say(note.match(re)?.[0] === REPO + main, "제출문의 커밋 주소가 최신", "npm run submit-check -- --fix 로 고치세요.");
}
console.log(bad ? `\n문제 ${bad}개. 고친 뒤 제출하세요.` : `\n모두 통과. 제출 화면에 이 주소가 있는지 확인하세요:\n${REPO}${main}`);
process.exitCode = bad ? 1 : 0;
