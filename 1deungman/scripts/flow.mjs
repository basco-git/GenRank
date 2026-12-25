// 자녀, 엄마, 동생 세 휴대폰을 띄워 처음부터 결정까지 눌러 보고, 화면마다 버튼 안쪽 여백과 가로 넘침을 잰다.
// 이 PC에서만 돈다. 답은 메모리 속 임시 저장소에 쌓이고 끝나면 사라진다(공개 사이트에 남지 않는다).
// 사용: npm run flow     코드가 바뀌었으면 먼저 빌드하므로 1분쯤 더 걸린다.
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { CHROME } from "./beat.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), NEXT = join(ROOT, "node_modules/next/dist/bin/next"), MARK = join(ROOT, ".next/flow-built");
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
// 없는 주소다. 계정 정보는 형식만 채우면 되므로 돌릴 때마다 아무 값이나 만든다.
const fake = new URL("postgres://ep-local.fakeneon.test/db");
fake.username = "flow";
fake.password = randomUUID();
const env = { ...process.env, DATABASE_URL: fake.href, NEXT_TELEMETRY_DISABLED: "1" };

const newest = (p) => { const s = statSync(p); return s.isDirectory() ? Math.max(s.mtimeMs, ...readdirSync(p).map((f) => newest(join(p, f)))) : s.mtimeMs; };
function build() {
  const at = Math.max(...["src", "public", "package.json", "next.config.ts"].map((p) => newest(join(ROOT, p))));
  if (existsSync(MARK) && Number(readFileSync(MARK, "utf8")) >= at) return;
  execFileSync(process.execPath, [NEXT, "build"], { cwd: ROOT, env, stdio: "pipe" });
  writeFileSync(MARK, String(at));
}

// Neon의 HTTP 응답을 PGlite로 흉내 낸다.
async function database() {
  const db = new PGlite();
  await db.query("select 1");
  const server = http.createServer((req, res) => {
    let b = "";
    req.on("data", (d) => { b += d; });
    req.on("end", async () => {
      res.setHeader("content-type", "application/json");
      try {
        const { query, params = [] } = JSON.parse(b);
        const x = await db.query(query, params, { rowMode: "array", parsers: new Proxy({}, { get: () => (v) => v, has: () => true }) });
        res.end(JSON.stringify({ fields: x.fields, rows: x.rows.map((r) => r.map((v) => (v == null ? null : v instanceof Date ? v.toISOString() : String(v)))), command: query.trim().split(/\s/)[0].toUpperCase(), rowCount: x.affectedRows ?? x.rows.length, rowAsArray: true }));
      } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ message: e.message })); }
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { port: server.address().port, close: () => server.close() };
}

async function freePort() {
  const s = http.createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return port;
}

// 테두리나 바탕이 있는 버튼에서 글씨와 테두리 사이를 잰다. 좌우 14px, 위아래 5px보다 좁으면 알린다.
const LOOK = `(()=>{const o=[];const over=document.documentElement.scrollWidth-innerWidth;if(over>0)o.push('가로로 '+over+'px 넘침 '+location.pathname);
for(const e of document.querySelectorAll('button,a,summary,label')){if(!e.offsetParent||!e.innerText.trim())continue;const c=getComputedStyle(e),n=(k)=>parseFloat(c[k]);
if(!(n('borderLeftWidth')>0||c.backgroundColor!=='rgba(0, 0, 0, 0)'))continue;const b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);const t=[...r.getClientRects()].filter(x=>x.width>1);if(!t.length)continue;
const side=Math.min(Math.min(...t.map(x=>x.left))-b.left-n('borderLeftWidth'),b.right-n('borderRightWidth')-Math.max(...t.map(x=>x.right))),up=Math.min(Math.min(...t.map(x=>x.top))-b.top-n('borderTopWidth'),b.bottom-n('borderBottomWidth')-Math.max(...t.map(x=>x.bottom)));
if(side<13.5||up<5)o.push('여백 좁은 버튼 “'+e.innerText.trim().replace(/\\s+/g,' ').slice(0,22)+'” 좌우 '+Math.round(side)+'px 위아래 '+Math.round(up)+'px')}return o})()`;
const PAGES = ["/", "/ask/vacuum?who=m", "/ask/phone?who=f", "/answer/vacuum?who=m&w=0200000", "/answer/tv?who=p&w=2000", "/vacuum", "/again/example", "/how", "/picks"];

export async function flow() {
  const bin = CHROME.find((p) => p && existsSync(p));
  if (!bin) throw new Error("크롬을 찾지 못했습니다. CHROME에 경로를 적어 주세요.");
  build();
  const db = await database(), port = await freePort(), base = `http://localhost:${port}`;
  const hook = `const f=globalThis.fetch;globalThis.fetch=(u,o)=>String(u?.url??u).includes("fakeneon.test")?f("http://127.0.0.1:${db.port}/sql",{method:"POST",body:o.body,headers:{"content-type":"application/json"}}):f(u,o);`;
  const app = spawn(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(hook)}`, NEXT, "start", "-p", String(port)], { cwd: ROOT, env, stdio: "ignore" });
  const chrome = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${mkdtempSync(join(tmpdir(), "flow-"))}`, "--hide-scrollbars", "--mute-audio", "about:blank"]);
  const narrow = new Set(), errors = new Set();
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("90초 안에 끝나지 않았습니다.")), 90_000); });

  const work = async () => {
    const at = await new Promise((r) => { let s = ""; chrome.stderr.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) r(m[0]); }); });
    for (;;) { try { if ((await fetch(base)).ok) break; } catch { /* 아직 켜지는 중 */ } await nap(300); }
    const ws = new WebSocket(at);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0; const waiting = new Map();
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { waiting.get(d.id)?.(d.result ?? d); waiting.delete(d.id); }
      else if (d.method === "Runtime.exceptionThrown") errors.add((d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 160));
    };
    const send = (method, params = {}, sessionId) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });

    // 저장 공간이 서로 다른 휴대폰 한 대
    const phone = async (who, width = 390) => {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId: s } = await send("Target.attachToTarget", { targetId, flatten: true });
      await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, s);
      await send("Emulation.setFocusEmulationEnabled", { enabled: true }, s);
      await send("Runtime.enable", {}, s);
      const run = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s);
        if (r.exceptionDetails) throw new Error(`${who}: ${(r.exceptionDetails.exception?.description ?? "").slice(0, 200)}`);
        return r.result?.value;
      };
      const wait = async (test, what) => {
        const t = Date.now();
        while (Date.now() - t < 15_000) { try { if (await run(`!!(${test})`)) return; } catch { /* 화면이 바뀌는 중 */ } await nap(120); }
        throw new Error(`${who} 휴대폰에 “${what}”이(가) 안 나옴`);
      };
      const look = async () => { for (const x of await run(LOOK)) narrow.add(x); };
      const see = async (t) => { await wait(`document.body.innerText.replace(/\\s+/g,' ').includes(${JSON.stringify(t)})`, t); await look(); };
      return {
        run, see, look,
        go: async (p) => {
          await send("Page.navigate", { url: base + p }, s);
          await nap(300);
          await wait("document.readyState==='complete'&&[...document.querySelectorAll('main *')].some(e=>Object.keys(e).some(k=>k.startsWith('__react')))", p);
          await nap(300);
        },
        tap: async (t) => { const f = `[...document.querySelectorAll('main button,main a')].find(e=>e.innerText.replace(/\\s+/g,' ').includes(${JSON.stringify(t)})&&e.offsetParent&&!e.disabled)`; await wait(f, `단추 ${t}`); await run(`${f}.click()`); },
        // 공유 창을 가로채 보낸 링크의 경로를 얻는다
        sent: async (t, tap) => { await run("window.__s=null;Object.defineProperty(navigator,'share',{value:async d=>{window.__s=d},configurable:true})"); await tap(t); await wait("window.__s?.url", "보낸 링크"); return (await run("window.__s.url")).replace(base, ""); },
      };
    };
    const must = (ok, what) => { if (!ok) throw new Error(what); };

    const visit = async (width) => { const p = await phone("둘러보기", width); for (const path of PAGES) { await p.go(path); await p.look(); } };
    const story = async () => {
      const me = await phone("자녀"), mom = await phone("엄마"), sis = await phone("동생");
      await me.go("/"); await me.tap("엄마께 자막 받기"); await me.see("엄마 자막을 기다려요");
      const room = await me.run("location.pathname");
      const ask = await me.sent("엄마께 링크 보내기", me.tap);
      await mom.go(ask); await mom.tap("손목이 아파"); await nap(900); await mom.go(ask);
      must(await mom.run("!!document.querySelector('.ask-says [aria-pressed=true]')"), "엄마가 나갔다 오면 고른 말이 사라짐");
      await mom.tap("이 자막 보내기"); await mom.see("하나만 더요!"); await mom.tap("좋다, 이걸로"); await mom.see("자녀분께 전했어요");
      await mom.go(ask); await mom.see("자녀분께 전했어요");
      await me.see("자막이 도착했어요"); await nap(1200); await me.tap("엄마 자막 켜기"); await me.see("좋다, 이걸로");
      await me.tap("가격·매장"); await me.see("얼마고, 어디서 사요?"); await me.tap("형제 대결"); await me.see("형제가 엄마 속말을");
      const vs = await me.sent("얼마나 알아?” 보내기", me.tap);
      await sis.go(vs); await sis.tap("손목이 아파"); await sis.look(); await sis.tap("엄마 자막 켜기"); await sis.see("100점");
      await me.tap("사러 갈 날 잡기"); await me.see("사러 가요");
      const deal = await me.run("location.pathname");
      await me.tap("이번 일요일"); await me.tap("이날로 정하기"); await me.see("안부 묻는 날");
      must((await me.run("document.querySelectorAll('.when-go a[href]').length")) === 2, "캘린더에 담기가 두 개가 아님");
      must((await me.sent("형제에게 같이 가자고 보내기", me.tap)) === deal, "형제에게 가는 링크가 결정 화면이 아님");
      await sis.go(vs); await sis.tap("언제 사러 갈지 같이 정하기"); await sis.see("매장 가는 날"); await sis.tap("같이 갈게요"); await me.see("형제 중 1명 같이 가요");
      await me.tap("형제와 나눠 낼래요");
      await me.run("(()=>{const e=document.querySelector('.offer input[inputmode]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'389000');e.dispatchEvent(new Event('input',{bubbles:true}))})()");
      await me.look(); await me.tap("이렇게 나누기"); await me.see("한 번만 눌러"); await me.tap("낼게요"); await sis.see("389,000"); await sis.tap("낼게요"); await me.see("다 정해졌어요!");
      await me.go(room); await me.see("사러 가는 날까지"); await mom.go(ask); await mom.see("자녀분께 전했어요"); await sis.go(vs); await sis.see("100점"); await sis.go(deal); await sis.see("다 정해졌어요!");
      await mom.tap("말을 다시 고를래"); await mom.tap("비싼 건 싫어"); await mom.tap("이 자막 보내기"); await mom.see("하나만 더요!");
      await me.go(room); await me.tap("사러 갈 날과 비용 보기"); await me.see("매장 가는 날");
      must((await me.run("location.pathname")) === deal, "엄마가 다시 고르면 결정 화면 링크가 바뀜");
    };
    await Promise.all([story(), visit(320), visit(390)]);
    if (errors.size) throw new Error(`화면 오류: ${[...errors].join(" / ")}`);
  };
  try { await Promise.race([work(), late]); return { narrow: [...narrow] }; }
  finally { clearTimeout(timer); chrome.kill(); app.kill(); db.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await flow().catch((e) => e), failed = r instanceof Error;
  console.log(failed ? `문제  세 휴대폰 흐름: ${r.message}` : "통과  세 휴대폰 흐름");
  if (!failed) console.log(r.narrow.length ? `문제  버튼과 화면 폭\n${r.narrow.join("\n")}` : "통과  버튼 여백과 화면 폭");
  process.exit(failed || r.narrow.length ? 1 : 0);
}
