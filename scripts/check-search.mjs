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
 *   2. 고정 목록의 신발이 자기 이름으로 검색되는지 확인한다. 실제 목록은 알림만 낸다(수집기 회차를 세우지 않게 — 아래 FIXED 주석)
 *   3. (2026-12-07) 상세 제목·H1 의 한글 이름(koNameOf)을 고정 이름으로 확인한다. 실제 목록에서 한글 이름이 안 생기는 신발은 알림만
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
const { searchKeyOf, matchesQuery, koNameOf, koModelOf } = await jiti.import(path.join(ROOT, "lib/shoes/aliases.ts"));

const LIVE = [...SHOES, ...NEW_FAMILIES].map((s) => ({ name: `${s.brand} ${s.model}`, key: searchKeyOf(s.brand, s.model) }));

/**
 * 고정 목록 — 시험은 이 목록으로만 판정한다(2026-12-07).
 * 수집기가 auto.json 을 푸시하기 전에 npm run check 를 돌린다(ddaiga-pipeline daily.yml 7b). 실제 신발 목록으로 판정하면
 * 수집기가 신발 하나를 내리거나 새로 올린 날 이 시험이 떨어져 그날 반영이 전부 멈춘다. 그래서 규칙은 고정 이름으로 시험하고,
 * 실제 목록은 알림만 낸다(종료 코드에 영향 없음).
 */
const FIXED = [
  ["On", "Cloudsoma"], ["On", "Cloudultra 3"], ["On", "Cloudmonster 2"], ["On", "Cloudsurfer 2"],
  ["Puma", "Deviate NITRO 4"], ["Puma", "Magnify NITRO 3"], ["Puma", "Voyage NITRO 4"],
  ["Salomon", "에어로 블레이즈 4 (그래블)"], ["Salomon", "에어로 글라이드 4 (그래블)"], ["Salomon", "S/LAB 판타즘 3 (SC)"],
  ["Asics", "후지스피드 4"], ["Asics", "젤 트라부코 13"], ["Asics", "Gel-Kayano 32"], ["Asics", "Novablast 5"], ["Asics", "Superblast 2"],
  ["Mizuno", "HYPERWARP ELITE"], ["Mizuno", "HYPERWARP PRO"],
  ["Saucony", "Endorphin Trainer"], ["Saucony", "Xodus Ultra 4"], ["Saucony", "Paramount Max"], ["Saucony", "Guide 19"],
  ["New Balance", "Amaste V1"],
  ["Nike", "ZoomX Alphafly 4"], ["Nike", "ACG 제가마 트레일"], ["Nike", "Pegasus 41"],
  ["Hoka", "Clifton 10"], ["Brooks", "Ghost 17"],
].map(([brand, model]) => ({ name: `${brand} ${model}`, key: searchKeyOf(brand, model) }));

const probe = process.argv.includes("--probe");
const ALL = probe ? LIVE : FIXED;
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

// 한글 이름 — [브랜드, 모델, 기대값(null = 한글 이름 없음)]. 고정 이름이라 수집기가 신발을 내리거나 올려도 그대로다
const KO_NAMES = [
  ["Hoka", "Clifton 10", "호카 클리프톤 10"],
  ["Puma", "Deviate NITRO 4", "푸마 디비에이트 나이트로 4"],
  ["Salomon", "에어로 블레이즈 4", "살로몬 에어로 블레이즈 4"],          // 한국몰 한글 이름은 그대로
  ["Salomon", "S/LAB 판타즘 3 SC", "살로몬 S/LAB 판타즘 3 SC"],         // 한글이 섞였으면 영문 낱말도 손대지 않는다
  // 버전이 다른 모델과 섞이지 않는다 — 4 와 Elite 4, 버전이 박힌 별칭(Adios Pro 4)은 그 버전에만
  ["Puma", "Deviate NITRO Elite 4", "푸마 디비에이트 나이트로 엘리트 4"],
  ["Adidas", "Adizero Adios Pro 4", "아디다스 Adizero 아디오스 프로 4"],
  ["Adidas", "Adizero Adios Pro 3", "아디다스 Adizero Adios 프로 3"],   // /Adios Pro 4/ 가 3 에 붙으면 안 된다
  ["Nike", "ZoomX Alphafly 4", "나이키 줌x 알파플라이 4"],             // 별칭은 3 전용, 4 는 낱말 사전으로
  ["Saucony", "Endorphin Pro 4", "써코니 엔돌핀 프로 4"],
  ["Saucony", "Endorphin Elite 3", "써코니 엔돌핀 엘리트 3"],
  // 긴 별칭이 먼저 — 「Wave Rider」가 「Ride」에 잘리지 않는다
  ["Mizuno", "Wave Rider 29", "미즈노 웨이브 라이더 29"],
  // 사전에 없는 낱말은 영문 그대로
  ["Saucony", "ProGrid Guide 7", "써코니 ProGrid 가이드 7"],
  ["On", "Cloudboom Strike 2", "온러닝 클라우드붐 Strike 2"],
  // 괄호 안은 바꾸지 않는다
  ["Hoka", "Bondi 9 (Wide)", "호카 본디 9 (Wide)"],
  ["Brooks", "Ghost 17 (여성)", "브룩스 고스트 17 (여성)"],
  // 낱말 중간에서 끊기는 별칭(/More v/ → 「More v6」의 v)은 쓰지 않는다. 한글이 하나도 안 생기면 null
  ["New Balance", "Fresh Foam X More v6", null],
  ["New Balance", "MT410CK5", null],
  ["New Balance", "Fresh Foam X 1080 v15", null],                       // 별칭 ko 첫 값이 「1080」(한글 아님)
  ["Nobrand", "Cloudsoma", "Nobrand 클라우드소마"],                     // 모르는 브랜드는 영문 그대로
];

// H1 용 — 브랜드를 뗀 이름. [브랜드, 모델, 기대값]
const KO_MODELS = [
  ["Hoka", "Clifton 10", "클리프톤 10"],
  ["Salomon", "에어로 블레이즈 4", "에어로 블레이즈 4"],
  ["Nobrand", "Cloudsoma", "클라우드소마"],                             // 모르는 브랜드(영문 그대로 붙은 것)도 뗀다
  ["New Balance", "MT410CK5", null],
];

const fails = [];
for (const [brand, model, want] of KO_MODELS) {
  const got = koModelOf(brand, model);
  if (got !== want) fails.push(`H1 이름 「${brand} ${model}」 → ${JSON.stringify(got)} (기대 ${JSON.stringify(want)})`);
}
for (const [brand, model, want] of KO_NAMES) {
  const got = koNameOf(brand, model);
  if (got !== want) fails.push(`한글 이름 「${brand} ${model}」 → ${JSON.stringify(got)} (기대 ${JSON.stringify(want)})`);
}
for (const [q, want, never] of CASES) {
  const hit = search(q);
  for (const w of want) if (!hit.some((n) => n.startsWith(w))) fails.push(`「${q}」에 ${w} 이(가) 안 나옴`);
  for (const n of never) {
    const bad = hit.filter((h) => h.startsWith(n) || (n.endsWith(" ") ? false : h.includes(n)));
    if (bad.length) fails.push(`「${q}」에 나오면 안 되는 ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? ` 외 ${bad.length - 3}` : ""}`);
  }
}
for (const s of FIXED) {
  if (!matchesQuery(s.key, s.name, KEYS)) fails.push(`「${s.name}」이 자기 이름으로 안 찾아짐`);
}
// 실제 목록 — 알림만(수집기 회차를 세우지 않는다)
const LIVE_KEYS = LIVE.map((s) => s.key);
const lost = LIVE.filter((s) => !matchesQuery(s.key, s.name, LIVE_KEYS)).map((s) => s.name);
if (lost.length) console.log(`알림: 자기 이름으로 안 찾아지는 신발 ${lost.length}개 — ${lost.join(", ")}`);
const noKo = [...SHOES, ...NEW_FAMILIES].filter((s) => !koNameOf(s.brand, s.model)).map((s) => `${s.brand} ${s.model}`);
if (noKo.length) console.log(`알림: 한글 이름이 안 생기는 신발 ${noKo.length}개(제목은 영문 그대로) — ${noKo.join(", ")}`);
for (const f of fails) console.error(`✗ ${f}`);
if (fails.length) process.exit(1);
console.log(`검색 시험 ${CASES.length}건 + 한글 이름 ${KO_NAMES.length + KO_MODELS.length}건 + 고정 신발 ${FIXED.length}개 자기 이름 통과 (실제 목록 ${LIVE.length}개는 알림만)`);
