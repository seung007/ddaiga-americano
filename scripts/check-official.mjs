#!/usr/bin/env node
/**
 * 공식몰 자동 확인 검사 — lib/shoes/official.json (2026-11-02)
 *
 * 이 파일은 비공개 저장소 ddaiga-pipeline 의 신발 수집기만 쓴다. 수집기가 사람 확인 없이 푸시하므로
 * 이 검사가 마지막 문이다. 하나라도 어긋나면 실패하고, 수집기 워크플로는 푸시하지 않는다.
 *
 * 실패로 잡는 것
 *  ① data.ts 에 없는 신발 id — 지운 신발의 기록이 남으면 안 된다
 *  ② checkedBy 가 "수집기" 가 아님 — 이 파일은 수집기 전용이다
 *  ③ checkedAt 형식 오류·미래 날짜
 *  ④ listed 가 true/false 가 아님. listed=true 인데 priceKrw 없음
 *  ⑤ priceKrw 가 정수가 아니거나 1만~200만 원 밖 — 자릿수 오류 방지
 *  ⑥ url 이 https 가 아니거나 수집기가 읽는 공식몰 밖 주소 (2026-11-10 뉴발란스·온·아디다스·푸마·나이키 추가 — 파이프라인 sources.py 와 같은 목록)
 *     브랜드 공식몰을 더하려면 계약 파일(lib/shoes/auto.contract.json) officialHosts 에 한 줄 + 아래 SELFTEST 에 그 호스트의 통과·거절 사례 한 쌍
 *  ⑦ brand 가 data.ts 의 그 신발 brand 와 다름
 *  ⑧ 알 수 없는 필드
 *
 * 2026-11-10 lib/shoes/auto.json (수집기가 자동 추가한 새 신발)도 같이 본다
 *  ⑨ data.ts 와 id 가 겹침 · 같은 브랜드에 같은 모델이 data.ts 에 이미 있음(사람이 넣었으면 수집기가 지워야 한다)
 *  ⑩ kind 가 nextGen/newFamily 가 아님 · nextGen 인데 이전 세대(basedOn)가 data.ts·auto.json 어디에도 없거나 브랜드가 다름
 *  ⑪ 필수값(이름·가격·공식몰 주소·https 사진·무게·드롭) 없음 · 무게 150~400g · 드롭 0~14mm 밖 · checkedBy·checkedAt 형식
 *
 * 2026-12-03 hyun 님 지시로 auto.json 조건을 바꿨다(검사를 없앤 게 아니라 빈 칸을 받는 자리를 정했다)
 *  · weightG·dropMm — 칸이 없으면 통과. 있으면 범위 그대로(150~400g · 0~14mm)
 *  · priceKrw·imageUrl — newFamily 만 칸이 없어도 통과. nextGen 은 그대로 필수. 있으면 검사 그대로
 *  · 빈 칸은 「칸 없음」만 뜻한다. null·빈 문자열은 거절 — 수집기가 값 자리를 지우는 대신 칸을 뺀다
 *  · 상품 주소에 kream.co.kr 추가 — https://kream.co.kr/products/<숫자> 만. 다른 경로·쿼리는 거절. official.json 에는 넣지 않았다(그 파일은 공식몰 정가)
 *  · category — "road" | "trail" 만. 없으면 road
 *  · weightSource — "image"(미즈노 사양 그림 판독) 만. weightG 없이 혼자 있으면 거절
 * 판정 함수(checkAuto)는 실제 파일을 보기 전에 시험 사례를 먼저 돌린다(맨 아래 SELFTEST). 판정이 망가지면 그것부터 실패한다.
 *
 * 2026-12-04 계약 파일 — 공식몰 목록·칸 목록·필수 여부·범위·허용값은 lib/shoes/auto.contract.json 에서 읽는다.
 *   수집기(ddaiga-pipeline)도 같은 파일을 읽는다. 전에는 이 파일 안에만 있어서 수집기가 검사기 글을 보고 짐작했다.
 *   옮기면서 판정 결과는 바꾸지 않았다(SELFTEST 전부 그대로 통과). 파일이 없거나 · 깨졌거나 · 모르는 version 이면 exit 1.
 *   계약 파일에 없는 규칙(코드에 남음): id 형식 · checkedAt 형식과 미래 날짜 · model 빈 글자 · data.ts 와 겹침 ·
 *   이전 세대 브랜드 일치 · weightSource 는 weightG 가 있을 때만 · official.json 의 칸·listed 규칙
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

// ── 계약 파일 ─────────────────────────────────────────────────────
/** 이 검사기가 아는 계약 version. 계약 규칙을 바꾸면 version 을 올리고 여기도 같이 고친다 */
const KNOWN_CONTRACT_VERSIONS = [1];
const CONTRACT_PATH = path.join(ROOT, "lib/shoes/auto.contract.json");
function stop(msg) {
  console.error(`공식몰 자동 확인 검사 중단: ${msg}`);
  process.exit(1);
}
let C;
try {
  C = JSON.parse(await readFile(CONTRACT_PATH, "utf8"));
} catch (e) {
  stop(`계약 파일을 읽지 못함 (lib/shoes/auto.contract.json) — ${e.code ?? e.message}`);
}
if (!KNOWN_CONTRACT_VERSIONS.includes(C?.version)) stop(`모르는 계약 version ${C?.version} (아는 것: ${KNOWN_CONTRACT_VERSIONS.join(", ")})`);
{
  const arr = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
  const range = (r) => r && typeof r.min === "number" && typeof r.max === "number" && typeof r.integer === "boolean";
  const shapeOk =
    arr(C.officialHosts) && arr(C.fields) && arr(C.required) && arr(C.optionalForNewFamily) &&
    C.kream && typeof C.kream.host === "string" && typeof C.kream.pathPattern === "string" &&
    typeof C.kream.allowQuery === "boolean" && typeof C.kream.allowFragment === "boolean" &&
    typeof C.urlScheme === "string" && typeof C.imageUrlScheme === "string" &&
    ["priceKrw", "weightG", "dropMm"].every((k) => range(C.ranges?.[k])) &&
    ["kind", "gender", "category", "weightSource", "checkedBy"].every((k) => arr(C.enums?.[k]));
  if (!shapeOk) stop("계약 파일 형식이 version 1 과 다름");
}
const HOSTS = new Set(C.officialHosts);
const KREAM_PATH = new RegExp(C.kream.pathPattern);
const AUTO_FIELDS = new Set(C.fields);
const RANGES = C.ranges;
const ENUMS = C.enums;
/** 범위 안인가 — integer 면 정수만, 아니면 숫자면 됨 */
const inRange = (v, r) => (r.integer ? Number.isInteger(v) : typeof v === "number") && v >= r.min && v <= r.max;
const FIELDS = new Set(["brand", "priceKrw", "listed", "url", "widths", "newerModel", "checkedAt", "checkedBy"]);

/** auto.json 한 줄 판정 — 어긋난 까닭 목록을 돌려준다(빈 목록 = 통과) */
function checkAuto(id, e, { brandOf, modelsOf, auto, today }) {
  const out = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(e, k);
  if (brandOf.has(id)) out.push("data.ts 와 id 가 겹침");
  if (!/^[a-z0-9-]+$/.test(id)) out.push("id 는 영문 소문자·숫자·- 만");
  for (const k of Object.keys(e)) if (!AUTO_FIELDS.has(k)) out.push(`알 수 없는 필드 ${k}`);
  // 필수 칸: required 는 늘, optionalForNewFamily 는 newFamily 가 아니면 필수
  const optionalForNew = e.kind === "newFamily";
  const requiredHere = optionalForNew ? C.required : [...C.required, ...C.optionalForNewFamily];
  for (const k of requiredHere) if (!has(k)) out.push(`필수 칸 없음 ${k}`);
  if (!ENUMS.kind.includes(e.kind)) out.push(`kind ${e.kind}`);
  if (!ENUMS.gender.includes(e.gender)) out.push(`gender ${e.gender}`);
  if (typeof e.model !== "string" || !e.model.trim()) out.push("model 없음");
  if (modelsOf.has(`${e.brand}|${e.model}`)) out.push("data.ts 에 같은 모델이 있음 — 수집기가 지워야 한다");
  if (e.kind === "nextGen") {
    const baseBrand = brandOf.get(e.basedOn) ?? auto[e.basedOn]?.brand;
    if (!baseBrand) out.push(`이전 세대 ${e.basedOn} 없음`);
    else if (baseBrand !== e.brand) out.push(`이전 세대 브랜드 불일치 ${baseBrand}`);
  }
  if (!ENUMS.checkedBy.includes(e.checkedBy)) out.push(`checkedBy 는 ${ENUMS.checkedBy.join("·")} 만`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt ?? "") || Number.isNaN(Date.parse(e.checkedAt))) out.push("checkedAt 형식");
  else if (e.checkedAt > today) out.push("checkedAt 이 미래");
  // 가격·사진: 칸이 있거나 이 항목에 필수면 값을 본다(newFamily 는 칸 없음을 받는다)
  if (has("priceKrw") || requiredHere.includes("priceKrw"))
    if (!inRange(e.priceKrw, RANGES.priceKrw)) out.push(`priceKrw 범위 밖 ${e.priceKrw}`);
  if (has("imageUrl") || requiredHere.includes("imageUrl")) {
    try {
      if (new URL(e.imageUrl).protocol !== `${C.imageUrlScheme}:`) out.push(`사진은 ${C.imageUrlScheme} 만`);
    } catch { out.push("imageUrl 형식"); }
  }
  // 무게·드롭: 칸이 없으면 통과, 있으면 범위
  if (has("weightG") && !inRange(e.weightG, RANGES.weightG)) out.push(`weightG 범위 밖 ${e.weightG}`);
  if (has("dropMm") && !inRange(e.dropMm, RANGES.dropMm)) out.push(`dropMm 범위 밖 ${e.dropMm}`);
  if (has("category") && !ENUMS.category.includes(e.category)) out.push(`category ${e.category} — ${ENUMS.category.join("·")} 만`);
  if (has("weightSource")) {
    if (!ENUMS.weightSource.includes(e.weightSource)) out.push(`weightSource ${e.weightSource} — ${ENUMS.weightSource.join("·")} 만`);
    if (!has("weightG")) out.push("weightSource 가 있는데 weightG 없음");
  }
  try {
    const u = new URL(e.url);
    if (u.protocol !== `${C.urlScheme}:`) out.push(`${C.urlScheme} 아님 ${u.protocol}`);
    else if (u.host === C.kream.host) {
      if (!KREAM_PATH.test(u.pathname) || (!C.kream.allowQuery && u.search) || (!C.kream.allowFragment && u.hash))
        out.push(`KREAM 은 ${C.kream.pathPattern} 만 ${u.pathname}${u.search}`);
    } else if (!HOSTS.has(u.host)) out.push(`허용 밖 주소 ${u.host}`);
  } catch { out.push("url 형식"); }
  return out;
}

/** 판정 함수 시험 — [설명, id, 항목, 통과해야 하나] */
const SELF_BASE = {
  kind: "newFamily", brand: "Mizuno", model: "Selftest X", gender: "unisex", priceKrw: 159000,
  url: "https://kor.mizuno.com/p/1", imageUrl: "https://example.com/a.png", weightG: 250, dropMm: 8,
  checkedAt: "2026-11-01", checkedBy: "수집기",
};
const nf = (over, drop = []) => {
  const e = { ...SELF_BASE, ...over };
  for (const k of drop) delete e[k];
  return e;
};
const ng = (over, drop = []) => nf({ kind: "nextGen", basedOn: "selftest-base", ...over }, drop);
const SELFTEST = [
  ["새 계열 기본값", nf({}), true],
  ["새 계열 가격·사진·무게·드롭 칸 없음", nf({}, ["priceKrw", "imageUrl", "weightG", "dropMm"]), true],
  ["다음 세대 무게·드롭 칸 없음", ng({}, ["weightG", "dropMm"]), true],
  ["다음 세대 가격 칸 없음", ng({}, ["priceKrw"]), false],
  ["다음 세대 사진 칸 없음", ng({}, ["imageUrl"]), false],
  ["가격 null", nf({ priceKrw: null }), false],
  ["사진 빈 문자열", nf({ imageUrl: "" }), false],
  ["사진 http", nf({ imageUrl: "http://example.com/a.png" }), false],
  ["가격 9999원", nf({ priceKrw: 9999 }), false],
  ["무게 149g", nf({ weightG: 149 }), false],
  ["무게 401g", nf({ weightG: 401 }), false],
  ["무게 150g", nf({ weightG: 150 }), true],
  ["무게 null", nf({ weightG: null }), false],
  ["드롭 15mm", nf({ dropMm: 15 }), false],
  ["드롭 -1mm", nf({ dropMm: -1 }), false],
  ["드롭 0mm", nf({ dropMm: 0 }), true],
  ["KREAM /products/숫자", nf({ url: "https://kream.co.kr/products/123456" }), true],
  ["KREAM /search", nf({ url: "https://kream.co.kr/search?keyword=wave" }), false],
  ["KREAM /products/문자", nf({ url: "https://kream.co.kr/products/abc" }), false],
  ["KREAM /products/숫자/더", nf({ url: "https://kream.co.kr/products/123/size" }), false],
  ["KREAM 쿼리 붙음", nf({ url: "https://kream.co.kr/products/123?x=1" }), false],
  ["KREAM /brands", nf({ url: "https://kream.co.kr/brands/mizuno" }), false],
  ["KREAM http", nf({ url: "http://kream.co.kr/products/123" }), false],
  ["KREAM 비슷한 호스트", nf({ url: "https://kream.co.kr.evil.com/products/123" }), false],
  ["허용 밖 호스트", nf({ url: "https://www.musinsa.com/products/1" }), false],
  ["살로몬 공식몰", nf({ url: "https://salomon.co.kr/product/detail.html?product_no=1" }), true],
  ["살로몬 이름을 앞에 붙인 다른 호스트", nf({ url: "https://salomon.co.kr.example.com/product/detail.html?product_no=1" }), false],
  ["category trail", nf({ category: "trail" }), true],
  ["category road", nf({ category: "road" }), true],
  ["category 모름", nf({ category: "mountain" }), false],
  ["category 빈 문자열", nf({ category: "" }), false],
  ["weightSource image", nf({ weightSource: "image" }), true],
  ["weightSource 모름", nf({ weightSource: "text" }), false],
  ["weightSource 만 있고 무게 없음", nf({ weightSource: "image" }, ["weightG"]), false],
  ["알 수 없는 칸", nf({ terrain: "trail" }), false],
];
{
  const ctx = {
    brandOf: new Map([["selftest-base", "Mizuno"]]), modelsOf: new Set(), auto: {}, today: "2026-12-31",
  };
  const fails = [];
  for (const [label, e, want] of SELFTEST) {
    const got = checkAuto("selftest-x", e, ctx);
    if ((got.length === 0) !== want) fails.push(`${label}: 기대 ${want ? "통과" : "거절"} · 결과 ${got.length ? got.join(" / ") : "통과"}`);
  }
  if (fails.length) {
    console.error(`공식몰 자동 확인 검사기 자체 시험 실패 ${fails.length}/${SELFTEST.length}건`);
    for (const f of fails) console.error("  - " + f);
    process.exit(1);
  }
}

const official = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/official.json"), "utf8"));
const auto = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/auto.json"), "utf8"));
const dataTs = await readFile(path.join(ROOT, "lib/shoes/data.ts"), "utf8");
const brandOf = new Map();
const modelsOf = new Set();
for (const part of dataTs.split(/\n\s*\{\s*\n\s*id:\s*"/).slice(1)) {
  const id = part.split('"', 1)[0];
  brandOf.set(id, (part.match(/\n\s*brand:\s*"([^"]*)"/) || [])[1]);
  modelsOf.add(`${brandOf.get(id)}|${(part.match(/\n\s*model:\s*"([^"]*)"/) || [])[1]}`);
}

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const errors = [];
const bad = (id, msg) => errors.push(`${id}: ${msg}`);

if (typeof official !== "object" || Array.isArray(official) || official === null) {
  errors.push("official.json 은 { 신발id: {...} } 객체여야 합니다");
} else {
  for (const [id, e] of Object.entries(official)) {
    if (!brandOf.has(id)) { bad(id, "data.ts 에 없는 신발"); continue; }
    for (const k of Object.keys(e)) if (!FIELDS.has(k)) bad(id, `알 수 없는 필드 ${k}`);
    if (e.checkedBy !== "수집기") bad(id, 'checkedBy 는 "수집기" 만');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt ?? "") || Number.isNaN(Date.parse(e.checkedAt))) bad(id, "checkedAt 형식");
    else if (e.checkedAt > today) bad(id, "checkedAt 이 미래");
    if (typeof e.listed !== "boolean") bad(id, "listed 는 true/false");
    if (e.listed && e.priceKrw === undefined) bad(id, "listed=true 인데 priceKrw 없음");
    if (e.priceKrw !== undefined && !inRange(e.priceKrw, RANGES.priceKrw)) bad(id, `priceKrw 범위 밖 ${e.priceKrw}`);
    if (e.url !== undefined) {
      try {
        const u = new URL(e.url);
        // KREAM 은 official.json 에 받지 않는다(그 파일은 공식몰 정가) — officialHosts 만
        if (u.protocol !== `${C.urlScheme}:` || !HOSTS.has(u.host)) bad(id, `공식몰 밖 주소 ${u.host}`);
      } catch { bad(id, "url 형식"); }
    }
    if (e.brand !== brandOf.get(id)) bad(id, `brand 불일치 ${e.brand} ≠ ${brandOf.get(id)}`);
    if (e.widths !== undefined && !(Array.isArray(e.widths) && e.widths.every((w) => typeof w === "string"))) bad(id, "widths 형식");
    if (e.newerModel !== undefined && typeof e.newerModel !== "string") bad(id, "newerModel 형식");
  }
}

if (typeof auto !== "object" || Array.isArray(auto) || auto === null) {
  errors.push("auto.json 은 { 신발id: {...} } 객체여야 합니다");
} else {
  for (const [id, e] of Object.entries(auto)) {
    for (const msg of checkAuto(id, e, { brandOf, modelsOf, auto, today })) bad(`auto ${id}`, msg);
  }
}

if (errors.length) {
  console.error(`공식몰 자동 확인 검사 실패 ${errors.length}건`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`공식몰 자동 확인 ${Object.keys(official).length}종 · 자동 추가 ${Object.keys(auto).length}종 · 형식 통과`);
