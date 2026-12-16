#!/usr/bin/env node
/**
 * 판매처 가격 파일 검사 — lib/shoes/market.json (2026-12-16)
 *
 * 이 파일은 비공개 저장소 ddaiga-pipeline 의 수집기만 쓴다. 수집기가 사람 확인 없이 푸시하므로 이 검사가 마지막 문이다
 * (check-official.mjs 와 같은 자리·같은 방식). 칸·출처·호스트 목록은 계약 파일 lib/shoes/market.contract.json 에서 읽는다 —
 * 수집기도 같은 파일을 읽는다. 계약 파일이 없거나 · 깨졌거나 · 모르는 version 이면 exit 1.
 *
 * 실패로 잡는 것
 *  ① 사이트에 없는 신발 id(원장 data.ts · 자동 추가 auto.json 어디에도 없음)
 *  ② 모르는 칸 · 필수 칸(required) 없음 · null·빈 글자(칸을 비우려면 칸을 뺀다)
 *  ③ source 가 계약의 sources 밖
 *  ④ url 이 https 가 아니거나 호스트가 계약의 hosts 밖(www 까지 글자 그대로)
 *  ⑤ listPriceKrw · salePriceKrw 가 양의 정수가 아님
 *  ⑥ soldOut · available 이 true/false 가 아님
 *  ⑦ firstSeen · lastSeen · checkedAt 이 YYYY-MM-DD 가 아니거나 미래(한국 날짜) · firstSeen 이 lastSeen 보다 뒤
 * 판정 함수는 실제 파일을 보기 전에 시험 사례를 먼저 돌린다(맨 아래 SELFTEST). 판정이 망가지면 그것부터 실패한다.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const KNOWN_CONTRACT_VERSIONS = [1];
function stop(msg) {
  console.error(`판매처 가격 검사 중단: ${msg}`);
  process.exit(1);
}
let C;
try {
  C = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/market.contract.json"), "utf8"));
} catch (e) {
  stop(`계약 파일을 읽지 못함 (lib/shoes/market.contract.json) — ${e.code ?? e.message}`);
}
if (!KNOWN_CONTRACT_VERSIONS.includes(C?.version)) stop(`모르는 계약 version ${C?.version} (아는 것: ${KNOWN_CONTRACT_VERSIONS.join(", ")})`);
{
  const arr = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string");
  const ok = ["fields", "required", "sources", "hosts", "prices", "booleans"].every((k) => arr(C[k])) &&
    typeof C.urlScheme === "string" && typeof C.datePattern === "string" &&
    C.required.every((k) => C.fields.includes(k)) && C.prices.every((k) => C.fields.includes(k)) && C.booleans.every((k) => C.fields.includes(k));
  if (!ok) stop("계약 파일 형식이 version 1 과 다름");
}
const FIELDS = new Set(C.fields);
const SOURCES = new Set(C.sources);
const HOSTS = new Set(C.hosts);
const DATE = new RegExp(C.datePattern);
const DATES = ["firstSeen", "lastSeen", "checkedAt"];

/** 한 항목의 문제 목록 — 비면 통과 */
export function checkEntry(id, e, { siteIds, today }) {
  const out = [];
  if (!siteIds.has(id)) out.push("사이트에 없는 신발 id");
  if (!e || typeof e !== "object" || Array.isArray(e)) return [...out, "항목이 객체가 아님"];
  for (const k of Object.keys(e)) {
    if (!FIELDS.has(k)) out.push(`모르는 칸 ${k}`);
    else if (e[k] === null || e[k] === "") out.push(`${k} 가 비어 있음 — 칸을 빼야 함`);
  }
  for (const k of C.required) if (!(k in e)) out.push(`필수 칸 ${k} 없음`);
  if ("source" in e && !SOURCES.has(e.source)) out.push(`모르는 source ${e.source}`);
  if (typeof e.url === "string") {
    try {
      const u = new URL(e.url);
      if (u.protocol !== C.urlScheme) out.push("url 이 https 가 아님");
      if (!HOSTS.has(u.hostname)) out.push(`허용 목록 밖 호스트 ${u.hostname}`);
    } catch {
      out.push("url 형식 오류");
    }
  } else if ("url" in e) out.push("url 이 글자가 아님");
  for (const k of C.prices) if (k in e && !(Number.isInteger(e[k]) && e[k] > 0)) out.push(`${k} 가 양의 정수가 아님`);
  for (const k of C.booleans) if (k in e && typeof e[k] !== "boolean") out.push(`${k} 가 true/false 가 아님`);
  for (const k of DATES) {
    if (!(k in e)) continue;
    if (typeof e[k] !== "string" || !DATE.test(e[k]) || Number.isNaN(Date.parse(e[k]))) out.push(`${k} 형식 오류`);
    else if (e[k] > today) out.push(`${k} 가 미래`);
  }
  if (typeof e.firstSeen === "string" && typeof e.lastSeen === "string" && e.firstSeen > e.lastSeen) out.push("firstSeen 이 lastSeen 보다 뒤");
  return out;
}

// ── 자체 시험 ─────────────────────────────────────────────────────
const base = { source: "그랜드스테이지", url: "https://grandstage.a-rt.com/product/new?prdtNo=1", listPriceKrw: 189000, available: true, firstSeen: "2026-12-01", lastSeen: "2026-12-10", checkedAt: "2026-12-10" };
const SELFTEST = [
  ["통과: 정가만", base, true],
  ["통과: KREAM 판매가·품절", { ...base, source: "KREAM", url: "https://kream.co.kr/products/123", listPriceKrw: undefined, salePriceKrw: 159000, soldOut: true }, true],
  ["통과: 온유어마크", { ...base, source: "온유어마크", url: "https://onyourmark-running.com/product/detail.html?product_no=1" }, true],
  ["거절: www 붙은 온유어마크", { ...base, source: "온유어마크", url: "https://www.onyourmark-running.com/product/1" }, false],
  ["통과: 단종 판정(가격 없음)", { ...base, listPriceKrw: undefined, available: false }, true],
  ["거절: 사이트에 없는 id", base, false, "no-such-shoe"],
  ["거절: 모르는 칸", { ...base, popularity: 3 }, false],
  ["거절: 필수 칸 없음", { ...base, available: undefined }, false],
  ["거절: null 칸", { ...base, salePriceKrw: null }, false],
  ["거절: 모르는 출처", { ...base, source: "쿠팡" }, false],
  ["거절: http", { ...base, url: "http://grandstage.a-rt.com/x" }, false],
  ["거절: 허용 밖 호스트", { ...base, url: "https://www.lotteon.com/p/1" }, false],
  ["거절: www 빠진 무신사", { ...base, source: "무신사", url: "https://musinsa.com/products/1" }, false],
  ["거절: 소수 가격", { ...base, listPriceKrw: 189000.5 }, false],
  ["거절: 0원", { ...base, listPriceKrw: 0 }, false],
  ["거절: 글자 가격", { ...base, listPriceKrw: "189000" }, false],
  ["거절: available 글자", { ...base, available: "true" }, false],
  ["거절: 날짜 형식", { ...base, checkedAt: "2026-12-1" }, false],
  ["거절: 미래 날짜", { ...base, lastSeen: "2027-01-01", checkedAt: "2027-01-01" }, false],
  ["거절: firstSeen 이 뒤", { ...base, firstSeen: "2026-12-11" }, false],
];
{
  const strip = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
  const ctx = { siteIds: new Set(["selftest-x"]), today: "2026-12-31" };
  const fails = [];
  for (const [label, e, want, id = "selftest-x"] of SELFTEST) {
    const got = checkEntry(id, strip(e), ctx).length === 0;
    if (got !== want) fails.push(`${label}: 기대 ${want ? "통과" : "거절"}, 결과 ${got ? "통과" : "거절"}`);
  }
  if (fails.length) {
    console.error(`판매처 가격 검사기 자체 시험 실패 ${fails.length}/${SELFTEST.length}건\n  ` + fails.join("\n  "));
    process.exit(1);
  }
}

// ── 실제 파일 ─────────────────────────────────────────────────────
let market;
try {
  market = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/market.json"), "utf8"));
} catch (e) {
  stop(`market.json 을 읽지 못함 — ${e.code ?? e.message}`);
}
if (!market || typeof market !== "object" || Array.isArray(market)) stop("market.json 이 객체가 아님");
const jiti = createJiti(import.meta.url);
const { MANUAL_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const auto = JSON.parse(await readFile(path.join(ROOT, "lib/shoes/auto.json"), "utf8"));
const siteIds = new Set([...MANUAL_SHOES.map((s) => s.id), ...Object.keys(auto)]);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const bad = [];
for (const [id, e] of Object.entries(market)) for (const msg of checkEntry(id, e, { siteIds, today })) bad.push(`${id}: ${msg}`);
if (bad.length) {
  console.error(`판매처 가격 파일 오류 ${bad.length}건\n  ` + bad.slice(0, 20).join("\n  "));
  process.exit(1);
}
console.log(`판매처 가격 ${Object.keys(market).length}켤레 — 자체 시험 ${SELFTEST.length}건 통과`);
