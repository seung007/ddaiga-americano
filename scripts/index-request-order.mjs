#!/usr/bin/env node
/**
 * 구글 색인 요청 순서 파일 만들기 (2026-12-17) — 요청은 하지 않는다. 순서만 만든다
 *
 * 왜: 서치콘솔 미색인이 220(2026-12-17 캡처), 사유는 「발견됨 — 현재 색인이 생성되지 않음」. 구글은 IndexNow 에 참여하지 않아
 *   수집기·ship 의 알림이 닿지 않는다. 사람이(또는 예약 작업이) 서치콘솔 URL 검사의 「색인 생성 요청」을 하루 몇 개씩 누른다.
 *   하루 한도는 구글이 공개하지 않는다(2026-09-06 /courses 요청은 됐고 이어서 /shoe-finder 가 「일일 할당량 초과」로 실패한 기록뿐 — 설정_안내.md).
 *
 * 입력(둘 다 선택)
 *   --not-indexed <파일>  서치콘솔 「페이지 → 색인이 생성되지 않음」 목록을 내보낸 주소들(한 줄에 하나, CSV 면 첫 칸). 없으면 사이트맵 전체를 대상으로
 *   --indexed <파일>      색인된 주소 목록. 있으면 뺀다
 *   --requested <파일>    이미 요청한 주소 기록(예약 작업이 덧붙이는 파일). 있으면 뺀다
 * 순서: ① 현행·공식몰 확인 신발 → ② 가이드 글 → ③ 비교 → ④ 나머지 신발(이전 세대·판매처 값 등) → ⑤ 그 밖(도구·대회 등) → ⑥ 단종 신발 맨 뒤
 *   같은 묶음 안은 사이트맵 순서. [자리에 없어 이렇게 정함] ①을 맨 앞에 둔 것 — 신발 찾기·목록에서 들어오는 페이지라서
 * 결과: outputs/index-request-order.txt (한 줄에 주소 하나) · 요약은 화면에
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const readList = (f) => {
  if (!f) return null;
  if (!existsSync(f)) { console.error(`파일 없음: ${f}`); process.exit(1); }
  return new Set(readFileSync(f, "utf8").split(/\r?\n/).map((l) => l.split(",")[0].replace(/^"|"$/g, "").trim()).filter((l) => /^https?:\/\//.test(l)));
};
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const sitemap = (await jiti.import(path.join(ROOT, "app/sitemap.ts"))).default;
const { SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { officialOf } = await jiti.import(path.join(ROOT, "lib/shoes/official.ts"));
const { isDiscontinued } = await jiti.import(path.join(ROOT, "lib/shoes/market.ts"));
const { isPrevGen } = await jiti.import(path.join(ROOT, "lib/shoes/recommend.ts"));

const all = (await sitemap()).map((e) => e.url);
const notIndexed = readList(arg("--not-indexed"));
const indexed = readList(arg("--indexed")) ?? new Set();
const requested = readList(arg("--requested")) ?? new Set();
const base = notIndexed ? all.filter((u) => notIndexed.has(u)) : all;
const targets = base.filter((u) => !indexed.has(u) && !requested.has(u));

const byId = new Map(SHOES.map((s) => [s.id, s]));
function group(u) {
  const p = new URL(u).pathname;
  const m = /^\/shoes\/([^/]+)$/.exec(p);
  if (m) {
    const id = m[1];
    if (isDiscontinued(id)) return 6;
    const s = byId.get(id);
    const o = officialOf(id);
    if (s && !isPrevGen(s) && o?.listed && o.priceKrw) return 1;
    return 4;
  }
  if (p.startsWith("/injury/")) return 2;
  if (p.startsWith("/compare/")) return 3;
  return 5;
}
const NAME = { 1: "현행·공식몰 확인 신발", 2: "가이드 글", 3: "비교", 4: "나머지 신발", 5: "그 밖", 6: "단종 신발" };
const ordered = targets.map((u, i) => [u, group(u), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]);
mkdirSync(path.join(ROOT, "outputs"), { recursive: true });
writeFileSync(path.join(ROOT, "outputs/index-request-order.txt"), ordered.map((x) => x[0]).join("\n") + "\n");
const counts = Object.fromEntries(Object.entries(NAME).map(([k, v]) => [v, ordered.filter((x) => x[1] === Number(k)).length]));
console.log(JSON.stringify({
  기준: notIndexed ? "서치콘솔 미색인 목록" : "사이트맵 전체(미색인 목록을 주지 않음)",
  사이트맵주소: all.length,
  뺀것: { 색인됨: base.length - base.filter((u) => !indexed.has(u)).length, 이미요청: base.filter((u) => !indexed.has(u) && requested.has(u)).length },
  요청순서: ordered.length,
  묶음별: counts,
}, null, 1));
