#!/usr/bin/env node
/**
 * compare-v1.mjs — 證明 115-1 舊頁沒有被動到：把兩份 out/ 的舊頁剝掉建置雜湊與腳本後逐頁比對。
 *
 * 用法：node scripts/compare-v1.mjs <基準的 out> <這次的 out>
 * 基準＝同一個 BASE_PATH 下 origin/main 的 next build 產物。
 * 比什麼：11501 各課程頁與場次頁、/about/、/courses/、/score/、/、404.html 的 <head> 與 <body>，
 *         以及樣式檔合起來的內容。退出碼 0＝都一樣（或只差列出的那些）；1＝有不同。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const [A, B] = process.argv.slice(2).map((p) => path.resolve(p));
const pages = (root) => readdirSync(root, { recursive: true }).map((p) => String(p).split(path.sep).join('/'))
  .filter((p) => /^(index|404)\.html$|^(about|courses|score)\/(.*\/)?index\.html$/.test(p) && !p.includes('11502-'));
const css = (root, html) => [...html.matchAll(/href="([^"]+\.css)[^"]*"/g)].map((m) => m[1].replace(/^.*?\/_next\//, '_next/'))
  .filter((f, i, a) => a.indexOf(f) === i).map((f) => readFileSync(path.join(root, f), 'utf8')).join('');
const clean = (html) => html
  .replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*(?:_next\/static)[^>]*>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<meta name="next-size-adjust"[^>]*>/g, '')
  .replace(/_next\/static\/[^"')\s]+/g, '_next/…').replace(/\s?data-(?:dpl-id|precedence)="[^"]*"/g, '');

const pa = pages(A), pb = pages(B), diff = [];
for (const p of pa) {
  if (!existsSync(path.join(B, p))) { diff.push(`${p}：這次沒有這一頁`); continue; }
  const [ha, hb] = [A, B].map((r) => readFileSync(path.join(r, p), 'utf8')), [a, b] = [clean(ha), clean(hb)];
  if (a !== b) { let i = 0; while (a[i] === b[i]) i += 1; diff.push(`${p}：第 ${i} 字起不同\n    基準 …${a.slice(Math.max(0, i - 60), i + 120)}\n    這次 …${b.slice(Math.max(0, i - 60), i + 120)}`); }
  else if (css(A, ha) !== css(B, hb)) diff.push(`${p}：樣式檔內容不同`);
}
for (const p of pb) if (!pa.includes(p)) diff.push(`${p}：基準沒有、這次多出來`);
console.log(`compare-v1：比了 ${pa.length} 頁，${diff.length} 頁不同`);
diff.slice(0, 15).forEach((d) => console.log('  ' + d));
process.exit(diff.length ? 1 : 0);
