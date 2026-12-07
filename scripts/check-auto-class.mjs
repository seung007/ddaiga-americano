#!/usr/bin/env node
/**
 * lib/shoes/auto-class.json 검사 (2026-12-07)
 *
 * 분류 전 신발(lib/shoes/auto.ts NEW_FAMILIES)을 RunRepeat 상품 페이지 표로 분류한 파일. 이 값으로 신발이 추천에 들어간다.
 * 그래서 칸마다 표의 값 그대로(quote)와 주소가 있어야 하고, value 는 quote 에서 정해진 규칙으로만 나와야 한다.
 *
 *  ① 모양 — about · shoes, 신발마다 terrain · uses · stability · widthOptions · hasCarbon
 *  ② 채운 칸에는 quote · url(그 신발의 RunRepeat 주소) · checkedAt 이 있다. 비운 칸에는 why 가 있다
 *  ③ value 가 quote 와 규칙에서 나온 값과 같다(Pace · Arch support · Widths available · Features · Terrain)
 *  ④ id 가 lib/shoes/auto.json 에 있다
 *  ⑤ 트레일이 들어가지 않았다 — auto.json category "trail" 은 이 파일에 없고, Terrain 이 Road 가 아닌 신발은 용도·안정성·발볼이 비어 있다
 *  ⑥ variantOf 는 사람 원장(data.ts)이나 이 파일에 있는 id
 *
 * ⚠️ ④ 는 수집기 회차에도 걸린다 — 수집기가 auto.json 을 푸시하기 전에 npm run check 를 돌린다(ddaiga-pipeline daily.yml 7b).
 *   수집기가 auto.json 에서 신발을 지우면 이 파일에서도 같이 지워야 한다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
let CLASS, AUTO, DATA_TS;

const errors = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);

export const PACE = { "Daily running": "daily", Tempo: "tempo", Competition: "racing" };
export const ARCH = { Neutral: "neutral", Stability: "stability" };
export const WIDTH = { Narrow: "B", Normal: "D", Wide: "2E", "X-Wide": "4E" };
export const TERRAIN = { Road: "road", Trail: "trail" };
const FIELDS = ["terrain", "uses", "stability", "widthOptions", "hasCarbon"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Pace 칸 → uses. 규칙에 없는 값은 버리지 않고 돌려준다(보고용) */
export function usesOf(quote) {
  const parts = quote.split(",").map((s) => s.trim()).filter(Boolean);
  const order = ["daily", "long", "tempo", "racing"]; // 원장(types.ts ShoeUse)과 같은 순서 — 표에 적힌 순서와 상관없이
  return { value: order.filter((u) => parts.some((p) => PACE[p] === u)), unknown: parts.filter((p) => !PACE[p]) };
}
/** Widths available 칸 → widthOptions. Men/Women 이 따로 있으면 공용·남성판은 Men 줄, 여성판은 Women 줄 */
export function widthsOf(quote, gender) {
  let line = quote;
  if (/(^|\| )(Men|Women):/.test(quote)) {
    const want = gender === "female" ? "Women" : "Men";
    const part = quote.split("|").map((s) => s.trim()).find((s) => s.startsWith(`${want}:`));
    if (!part) return { value: [], unknown: [`${want} 줄 없음`] };
    line = part.slice(want.length + 1);
  }
  const parts = line.split(",").map((s) => s.trim()).filter(Boolean);
  const order = ["B", "D", "2E", "4E"];
  const value = order.filter((w) => parts.some((p) => WIDTH[p] === w));
  return { value, unknown: parts.filter((p) => !WIDTH[p]) };
}
export const carbonOf = (quote) => quote.split("|").map((s) => s.trim()).includes("Carbon plate");

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkShoe(id, c) {
  const e = AUTO[id];
  if (!e) { err(id, "lib/shoes/auto.json 에 없는 id"); return; }
  if (e.category === "trail") err(id, "auto.json 에서 트레일인 신발이 들어 있다");
  if (c.runrepeat !== null) {
    const r = c.runrepeat;
    if (!r || typeof r.url !== "string" || !r.url.startsWith("https://runrepeat.com/")) err(id, "runrepeat.url 이 runrepeat.com 주소가 아니다");
    if (!r || typeof r.title !== "string" || !r.title) err(id, "runrepeat.title(페이지 제목) 이 없다");
    if (!r || !Array.isArray(r.reads) || r.reads.length < 2 || !r.reads.every((d) => typeof d === "string" && d)) err(id, "runrepeat.reads 에 두 번 읽은 시각이 없다");
  } else if (!c.why) err(id, "RunRepeat 페이지가 없는데 why 가 없다");
  for (const f of FIELDS) {
    const x = c[f];
    if (!x || typeof x !== "object" || !("value" in x)) { err(id, `${f} 칸이 없거나 value 가 없다`); continue; }
    if (x.value === null) { if (!x.why) err(id, `${f}: 비운 칸에 why 가 없다`); continue; }
    if (typeof x.quote !== "string" || !x.quote) err(id, `${f}: quote 가 없다`);
    if (!c.runrepeat || x.url !== c.runrepeat.url) err(id, `${f}: url 이 그 신발의 RunRepeat 주소와 다르다`);
    if (typeof x.checkedAt !== "string" || !DAY.test(x.checkedAt)) err(id, `${f}: checkedAt 이 YYYY-MM-DD 가 아니다`);
    if (typeof x.quote !== "string") continue;
    if (f === "terrain" && x.value !== TERRAIN[x.quote]) err(id, `terrain: "${x.quote}" → ${x.value}`);
    if (f === "stability" && x.value !== ARCH[x.quote]) err(id, `stability: "${x.quote}" → ${x.value}`);
    if (f === "hasCarbon" && (x.value !== true || !carbonOf(x.quote))) err(id, `hasCarbon: true 는 Features 에 「Carbon plate」가 있을 때만`);
    if (f === "uses") {
      const u = usesOf(x.quote);
      if (!same(u.value, x.value)) err(id, `uses: "${x.quote}" → ${JSON.stringify(u.value)} 인데 ${JSON.stringify(x.value)}`);
      if (u.unknown.length && !same(x.unmapped ?? [], u.unknown)) err(id, `uses: 규칙에 없는 Pace 값 ${JSON.stringify(u.unknown)} 을 unmapped 로 남기지 않았다`);
    }
    if (f === "widthOptions") {
      const w = widthsOf(x.quote, e.gender);
      if (w.unknown.length) err(id, `widthOptions: 규칙에 없는 값 ${JSON.stringify(w.unknown)}`);
      if (!same(w.value, x.value)) err(id, `widthOptions: "${x.quote}"(${e.gender}) → ${JSON.stringify(w.value)} 인데 ${JSON.stringify(x.value)}`);
    }
  }
  if (c.hasCarbon?.value === false) err(id, "hasCarbon 은 false 로 적지 않는다(없으면 비운다)");
  if (c.terrain?.value !== "road") {
    for (const f of ["uses", "stability", "widthOptions"]) if (c[f]?.value !== null) err(id, `Terrain 이 Road 가 아닌데 ${f} 가 채워져 있다`);
  }
  if (c.variantOf !== undefined && !DATA_TS.includes(`id: "${c.variantOf}"`) && !CLASS.shoes[c.variantOf]) err(id, `variantOf ${c.variantOf} 가 원장·이 파일에 없다`);
}

function main() {
CLASS = read("lib/shoes/auto-class.json");
AUTO = read("lib/shoes/auto.json");
DATA_TS = readFileSync(path.join(ROOT, "lib/shoes/data.ts"), "utf8");
if (!CLASS || typeof CLASS !== "object" || !CLASS.about || !CLASS.shoes || typeof CLASS.shoes !== "object") {
  console.error("lib/shoes/auto-class.json: about · shoes 가 없다");
  process.exit(1);
}
for (const [id, c] of Object.entries(CLASS.shoes)) checkShoe(id, c);

if (process.argv.includes("--selftest")) {
  const ok = same(usesOf("Tempo, Daily running").value, ["daily", "tempo"]) &&
    same(widthsOf("Men: Narrow, Normal, Wide, X-Wide | Women: Normal, Wide, X-Wide", "unisex").value, ["B", "D", "2E", "4E"]) &&
    same(widthsOf("Men: Narrow, Normal, Wide, X-Wide | Women: Normal, Wide, X-Wide", "female").value, ["D", "2E", "4E"]) &&
    same(widthsOf("Normal, Wide", "female").value, ["D", "2E"]) &&
    carbonOf("Orthotic friendly | Cushioned | Carbon plate | Removable insole") && !carbonOf("Cushioned | Rocker") &&
    same(usesOf("Daily running, Trail").unknown, ["Trail"]);
  if (!ok) { console.error("auto-class 규칙 시험 실패"); process.exit(1); }
}

if (errors.length) {
  console.error(`lib/shoes/auto-class.json — ${errors.length}건`);
  for (const m of errors) console.error("  " + m);
  process.exit(1);
}
}

// 규칙 함수(usesOf · widthsOf · carbonOf)는 다른 스크립트가 가져다 쓸 수 있다 — 그때는 검사를 돌리지 않는다
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
