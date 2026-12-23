// Vercel 파일 업로드 크기 제한 때문에 청크(.part0, .part1, ...)로 나눠 올린
// 큰 파일을 빌드 전에 원래 파일로 조립한다. 로컬 빌드에서는 청크가 없어 아무 일도 하지 않는다.
import { readdirSync, readFileSync, writeFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir) {
  for (const name of [...readdirSync(dir)]) {
    if (/\.part[1-9]\d*$/.test(name)) continue; // part0 조립 때 함께 지워진다
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "node_modules" && name !== ".next") walk(path);
    } else if (name.endsWith(".part0")) {
      const base = path.slice(0, -".part0".length);
      const parts = [];
      for (let i = 0; ; i++) {
        try { parts.push(readFileSync(`${base}.part${i}`)); } catch { break; }
      }
      writeFileSync(base, Buffer.concat(parts));
      for (let i = 0; i < parts.length; i++) rmSync(`${base}.part${i}`);
      console.log(`assembled ${base} from ${parts.length} parts`);
    }
  }
}
walk(process.cwd());
