#!/usr/bin/env node
/**
 * 신발 검색 회귀 검사 — 2026-12-07
 *
 * 왜: 「cloudsome」「clo」「클라우드」 어느 쪽으로 쳐도 Cloudsoma 가 나와야 하는데, 자동 확인 신발이 들어오면서
 * 영문 이름은 한글로, 한글 이름은 영문으로 못 찾는 신발이 65개 생겼다. 검색 규칙(lib/shoes/aliases.ts)을 고칠 때
 * 「찾아야 하는 것」만 보면 오타 허용을 넓히다 엉뚱한 신발이 딸려 오는 것을 놓친다. 그래서 두 쪽을 같이 본다.
 *
 * 하는 일
 *   1. 고정 검색어마다 반드시 나와야 하는 신발(이름 일부)과 나오면 안 되는 신발을 확인한다
 *   2. 모든 신발이 자기 영문 이름 · 브랜드+모델로 검색되는지 확인한다(이름 바꾸기 사고 방지)
 *
 *   node scripts/check-search.mjs                 검사(npm run check 에 들어감)
 *   node scripts/check-search.mjs --probe 검색어…  검색 결과를 눈으로 볼 때
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const { SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { NEW_FAMILIES } = await jiti.import(path.join(ROOT, "lib/shoes/auto.ts"));
const { searchKeyOf, matchesQuery } = await jiti.import(path.join(ROOT, "lib/shoes/aliases.ts"));

const ALL = [...SHOES, ...NEW_FAMILIES].map((s) => ({ name: `${s.brand} ${s.model}`, key: searchKeyOf(s.brand, s.model) }));
const KEYS = ALL.map((s) => s.key);
const search = (q) => ALL.filter((s) => matchesQuery(s.key, q, KEYS)).map((s) => s.name); // 화면과 같은 방식(전체 열쇠를 넘김)

if (process.argv.includes("--probe")) {
  for (const q of process.argv.slice(process.argv.indexOf("--probe") + 1)) {
    const hit = search(q);
    console.log(`[${q}] ${hit.length}: ${hit.join(" / ")}`);
  }
  process.exit(0);
}

// [검색어, 나와야 하는 이름 일부[], 나오면 안 되는 이름 일부[]]
const CASES = [
  ["clo", ["On Cloudsoma"], ["Nike", "Asics"]],
  ["클라우드", ["On Cloudsoma", "On Cloudultra 3"], ["Nike", "Asics"]],
  ["cloudsome", ["On Cloudsoma"], ["Cloudultra"]],                // 오타 한 글자
  ["클라우드소마", ["On Cloudsoma"], ["Cloudultra"]],
  ["ㅋㄹㅇㄷ", ["On Cloudsoma"], ["Nike"]],                         // 초성
  ["디비에이트", ["Puma Deviate NITRO 4"], ["Voyage"]],
  ["deviate nitro", ["Puma Deviate NITRO 4"], ["Magnify"]],
  ["나이트로", ["Puma Magnify NITRO 3", "Puma Voyage NITRO 4"], ["Nike", "On "]],
  ["aero blaze", ["Salomon 에어로 블레이즈 4"], ["에어로 글라이드"]],
  ["에어로", ["Salomon 에어로 블레이즈 4", "Salomon 에어로 글라이드 4"], ["Nike"]],
  ["phantasm", ["Salomon S/LAB 판타즘 3"], ["Nike"]],
  ["fujispeed", ["Asics 후지스피드 4"], ["Nike"]],
  ["trabuco", ["Asics 젤 트라부코 13"], ["Nike"]],
  ["하이퍼워프", ["Mizuno HYPERWARP ELITE"], ["Asics"]],
  ["엔돌핀", ["Saucony Endorphin Trainer"], ["Nike"]],
  ["xodus", ["Saucony Xodus Ultra 4"], ["Nike"]],
  ["아마스테", ["New Balance Amaste V1"], ["Nike"]],
  ["alphafly", ["Nike ZoomX Alphafly 4"], ["Asics"]],
  ["알파플라이", ["Nike ZoomX Alphafly 4"], ["Asics"]],
  ["제가마", ["Nike ACG 제가마 트레일"], ["Asics"]],
  ["카야노", [], ["Nike", "On ", "Puma"]],                         // 기존 별칭 — 다른 브랜드가 딸려 오면 안 된다
  ["nike", ["Nike ZoomX Alphafly 4"], ["Asics", "Puma"]],
  ["나이키", ["Nike ZoomX Alphafly 4"], ["Asics", "Puma"]],
  ["pro", ["Mizuno HYPERWARP PRO"], []],
  ["max", ["Saucony Paramount Max"], []],
  ["zzzzzz", [], ["Nike", "Asics", "On ", "Puma", "Mizuno"]],     // 없는 말은 아무것도 안 나와야
  ["nikee", ["Nike ZoomX Alphafly 4"], ["Asics"]],                // 짧은 오타
  ["trail", ["Nike ACG 제가마 트레일"], ["Trainer"]],               // 정확히 있는 말엔 오타 허용을 끈다
  ["glide", ["Salomon 에어로 글라이드 4"], ["Guide"]],
  ["novablst", ["Asics Novablast 5"], ["Superblast"]],
];

const fails = [];
for (const [q, want, never] of CASES) {
  const hit = search(q);
  for (const w of want) if (!hit.some((n) => n.startsWith(w))) fails.push(`「${q}」에 ${w} 이(가) 안 나옴`);
  for (const n of never) {
    const bad = hit.filter((h) => h.startsWith(n) || (n.endsWith(" ") ? false : h.includes(n)));
    if (bad.length) fails.push(`「${q}」에 나오면 안 되는 ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? ` 외 ${bad.length - 3}` : ""}`);
  }
}
// 모든 신발이 자기 이름으로 찾아지는지
for (const s of ALL) {
  if (!matchesQuery(s.key, s.name, KEYS)) fails.push(`「${s.name}」이 자기 이름으로 안 찾아짐`);
}
for (const f of fails) console.error(`✗ ${f}`);
if (fails.length) process.exit(1);
console.log(`검색 시험 ${CASES.length}건 + 신발 ${ALL.length}개 자기 이름 통과`);
