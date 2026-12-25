// 인물 SVG를 가로 1560px webp로 바꾼다. 벡터를 그대로 당기면 휴대폰이 단계마다 다시 그리느라 두, 두, 둥이 끊긴다.
// 실행: node scripts/scene-webp.mjs [크롬 경로]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = new URL("../public/scene/", import.meta.url);
const NAMES = ["mom", "calm", "true", "wish", "dad", "dad-calm", "dad-true", "dad-wish", "both", "both-calm", "both-true", "both-wish"];
const chrome = spawn(process.argv[2] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${mkdtempSync(join(tmpdir(), "webp-"))}`, "about:blank"]);
const url = await new Promise((r) => { let s = ""; chrome.stderr.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) r(m[0]); }); });
const page = (await (await fetch(`http://${new URL(url).host}/json`)).json()).find((x) => x.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
for (const n of NAMES) {
  const svg = readFileSync(new URL(`${n}.svg`, dir), "base64");
  const { result } = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async()=>{const i=new Image();i.src="data:image/svg+xml;base64,${svg}";await i.decode();const c=document.createElement("canvas");c.width=1560;c.height=1616;c.getContext("2d").drawImage(i,0,0,1560,1616);return c.toDataURL("image/webp",.86).split(",")[1]})()` });
  const out = Buffer.from(result.value, "base64"); writeFileSync(new URL(`${n}.webp`, dir), out);
  console.log(n, Math.round(out.length / 1024) + "KB");
}
ws.close(); chrome.kill(); process.exit(0);
