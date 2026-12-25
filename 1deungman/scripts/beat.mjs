// 첫 화면 세 편의 길이가 서로 같은지, 느린 휴대폰(CPU 6배 느리게)을 흉내 내어 잰다. PC에 깔린 크롬을 쓴다.
// 사용: npm run beat [주소]   주소를 안 적으면 배포된 사이트를 잰다.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"];
export const RULE = { min: 4500, max: 6800, spread: 500 }; // 밀리초. 너무 빠름, 너무 느림, 편끼리의 차이

export function judge(times) {
  const all = Object.values(times), spread = Math.max(...all) - Math.min(...all);
  return { spread, ok: all.length > 0 && all.every((t) => t >= RULE.min && t <= RULE.max) && spread <= RULE.spread };
}

export async function measure(url) {
  const bin = CHROME.find((p) => p && existsSync(p));
  if (!bin) throw new Error("크롬을 찾지 못했습니다. CHROME에 경로를 적어 주세요.");
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const chrome = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${mkdtempSync(join(tmpdir(), "beat-"))}`, "--mute-audio", "about:blank"]);
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("80초 안에 끝나지 않았습니다.")), 80_000); });
  const work = async () => {
    const at = await new Promise((r) => { let s = ""; chrome.stderr.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) r(m[0]); }); });
    const page = (await (await fetch(`http://${new URL(at).host}/json`)).json()).find((x) => x.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0; const wait = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
    const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
    await send("Emulation.setCPUThrottlingRate", { rate: 6 });
    const times = {};
    // 크롬을 갓 켠 첫 번은 늘 늦으므로 엄마 편을 한 번 버리고 다시 잰다.
    for (const who of ["엄마", "엄마", "아빠", "부모님"]) {
      await send("Page.navigate", { url });
      await nap(3500);
      const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async()=>{
        const b=t=>[...document.querySelectorAll('.drama button')].find(x=>x.innerText.trim()===t);
        b('${who} 편')?.click(); await new Promise(r=>setTimeout(r,900));
        const on=b('${who} 자막 켜기'); if(!on) return null;
        const t0=performance.now(); on.click();
        while(!b('자막 끄고 다시 보기')){ if(performance.now()-t0>12000) return 12000; await new Promise(requestAnimationFrame); }
        return Math.round(performance.now()-t0)})()` });
      if (r.result?.value) times[who] = r.result.value; // 새 주에 1등이 그대로인 편은 쉬므로 없을 수 있다
    }
    return times;
  };
  try { return await Promise.race([work(), late]); } finally { clearTimeout(timer); chrome.kill(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const times = await measure(process.argv[2] || "https://1deungman.vercel.app"), { ok, spread } = judge(times);
  console.log(Object.entries(times).map(([k, v]) => `${k} ${(v / 1000).toFixed(2)}초`).join(", "), `/ 차이 ${(spread / 1000).toFixed(2)}초 / ${ok ? "통과" : "문제"}`);
  process.exit(ok ? 0 : 1);
}
