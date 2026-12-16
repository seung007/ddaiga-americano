#!/usr/bin/env node
/**
 * 신발 상세 페이지끼리 본문이 얼마나 겹치나 — 낱말 5개 묶음(5-gram) 기준 (2026-12-17)
 *
 * 왜: 서치콘솔 미색인 사유가 전부 「발견됨 — 현재 색인이 생성되지 않음」(2026-11-02 기록: 색인 22 / 미색인 227).
 *   구글 리뷰 작성 가이드는 「누구에게 맞나 · 대안 비교 · 이전 모델과 차이」처럼 페이지마다 다른 내용을 권한다.
 *   스펙 표만 있는 신발 페이지 수백 쪽이 서로 비슷해 보이는지를 숫자로 잰다. 고친 뒤 같은 방법으로 다시 잰다.
 *
 * 재는 것
 *   · 페이지마다 <main> 글자만(머리말·바닥글 밖). 스크립트·스타일 빼고 태그를 지운 뒤 공백으로 낱말을 나눈다
 *   · 두 페이지의 5-gram 집합의 자카드 겹침(교집합 ÷ 합집합)
 *   · 모든 쌍의 중앙값, 페이지마다 「가장 닮은 다른 페이지와의 겹침」의 중앙값, 가장 겹치는 10쌍
 *   · 페이지마다 「다른 어떤 페이지에도 없는 5-gram 비율」(고유 비율)의 중앙값
 * 좋다·나쁘다의 선은 긋지 않는다(근거가 없다). 전후 추이로만 본다.
 *
 * 사용법 (로컬 서버가 떠 있어야 한다 — npm run dev)
 *   node scripts/shoe-page-overlap.mjs http://localhost:3000 [결과 파일 이름]
 *   결과: outputs/<결과 파일 이름>.json (기본 shoe-page-overlap)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const outName = process.argv[3] ?? "shoe-page-overlap";
const jiti = createJiti(import.meta.url);
const { LISTED_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const ids = LISTED_SHOES.map((s) => s.id);

function mainText(html) {
  const m = /<main[\s>][\s\S]*?<\/main>/i.exec(html);
  if (!m) return null;
  return m[0]
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;|&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
function grams(text, n = 5) {
  const w = text.split(" ");
  const out = new Set();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}
const median = (xs) => { const a = [...xs].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };
const r3 = (x) => Math.round(x * 1000) / 1000;

const pages = new Map();
const failed = [];
for (let i = 0; i < ids.length; i += 4) {
  await Promise.all(ids.slice(i, i + 4).map(async (id) => {
    try {
      const res = await fetch(`${base}/shoes/${id}`);
      const t = res.ok ? mainText(await res.text()) : null;
      if (t) pages.set(id, { words: t.split(" ").length, g: grams(t) }); else failed.push(`${id} ${res.status}`);
    } catch (e) {
      failed.push(`${id} ${e.cause?.code ?? e.message}`);
    }
  }));
}

const list = [...pages.entries()];
const count = new Map(); // 5-gram 이 몇 페이지에 나오나
for (const [, p] of list) for (const g of p.g) count.set(g, (count.get(g) ?? 0) + 1);
const pairs = [];
const best = new Map(list.map(([id]) => [id, 0]));
for (let i = 0; i < list.length; i++) {
  const [a, A] = list[i];
  for (let j = i + 1; j < list.length; j++) {
    const [b, B] = list[j];
    let inter = 0;
    const [small, big] = A.g.size < B.g.size ? [A.g, B.g] : [B.g, A.g];
    for (const g of small) if (big.has(g)) inter++;
    const jac = inter / (A.g.size + B.g.size - inter || 1);
    pairs.push([a, b, jac]);
    if (jac > best.get(a)) best.set(a, jac);
    if (jac > best.get(b)) best.set(b, jac);
  }
}
const unique = list.map(([id, p]) => [id, [...p.g].filter((g) => count.get(g) === 1).length / (p.g.size || 1)]);
const result = {
  measuredAt: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " "),
  base,
  pages: list.length,
  failed,
  wordsMedian: median(list.map(([, p]) => p.words)),
  pairJaccardMedian: r3(median(pairs.map((p) => p[2]))),
  nearestJaccardMedian: r3(median([...best.values()])),
  uniqueShareMedian: r3(median(unique.map((u) => u[1]))),
  topPairs: pairs.sort((x, y) => y[2] - x[2]).slice(0, 10).map(([a, b, j]) => ({ a, b, jaccard: r3(j) })),
};
mkdirSync(path.join(ROOT, "outputs"), { recursive: true });
writeFileSync(path.join(ROOT, "outputs", `${outName}.json`), JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify({ ...result, topPairs: result.topPairs.slice(0, 3) }, null, 1));
