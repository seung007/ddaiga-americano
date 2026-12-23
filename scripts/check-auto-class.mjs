#!/usr/bin/env node
/**
 * lib/shoes/auto-class.json 검사 (2026-12-07)
 *
 * 분류 전 신발(lib/shoes/auto.ts NEW_FAMILIES)을 RunRepeat 상품 페이지 표로 분류한 파일. RunRepeat 에 없는 신발은
 * Running Warehouse 상품 페이지로(2026-12-08, 신발 하나에 출처 하나 — runningwarehouse 칸). 이 값으로 신발이 추천에 들어간다.
 * 그래서 칸마다 표의 값 그대로(quote)와 주소가 있어야 하고, value 는 quote 에서 정해진 규칙으로만 나와야 한다.
 *
 *  ① 모양 — about · shoes, 신발마다 model · gender(읽을 당시 auto.json 값) · terrain · uses · stability · widthOptions · hasCarbon
 *  ② 채운 칸에는 quote · url(그 신발의 RunRepeat 주소) · checkedAt 이 있다. 비운 칸에는 why 가 있다
 *  ③ value 가 quote 와 규칙에서 나온 값과 같다(Pace · Arch support · Widths available · Features · Terrain).
 *     발볼(Men/Women 줄 고르기)은 이 파일에 적어 둔 gender 로 계산한다
 *  ④ 알림 — id 가 lib/shoes/auto.json 에 없다(쓰이지 않는 분류)
 *  ⑤ 알림 — auto.json category 가 "trail" 이다. 오류 — Terrain 이 Road 가 아닌데 용도·안정성·발볼이 채워져 있다
 *  ⑥ variantOf 는 사람 원장(data.ts)이나 이 파일에 있는 id
 *  ⑦ 알림 — auto.json 의 model · gender 가 적어 둔 값과 다르다(다시 분류 필요)
 *
 * ⚠️ 오류와 알림을 가르는 원칙 — 수집기가 auto.json 을 푸시하기 전에 npm run check 를 돌린다(ddaiga-pipeline daily.yml 7b).
 *   수집기는 auto.json 의 줄을 지우거나 칸 값을 바꾸지만 이 파일은 못 고친다(7a). 그래서 이 파일 안에서만 판정되는 것만
 *   오류(exit 1)로 두고, auto.json 과 맞대는 것(④ · ⑤ 의 category · ⑦)은 전부 알림(exit 0)으로 한다.
 *   어긋난 신발은 lib/shoes/auto.ts classOf 가 「분류 전」으로 되돌린다 — 사람이 이 파일을 고칠 때까지 추천에 안 들어간다
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
let CLASS, AUTO, DATA_TS;

let errors, notices;
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const GENDERS = ["male", "female", "unisex"];

export const PACE = { "Daily running": "daily", Tempo: "tempo", Competition: "racing" };
export const ARCH = { Neutral: "neutral", Stability: "stability" };
export const WIDTH = { Narrow: "B", Normal: "D", Wide: "2E", "X-Wide": "4E" };
/**
 * 여성판 (2026-12-23) — RunRepeat 페이지 데이터의 여성 폭 이름: Narrow (A) · Normal (B) · Wide (D) · X-Wide (E+).
 * 전에는 여성판도 남성 표로 바꿔 Guide 19 여성판이 D·2E·4E 로 적혔다. Narrow 는 WidthOption 에 칸(2A)이 없어 규칙에 없는 값으로 남긴다
 */
export const WIDTH_WOMEN = { Normal: "B", Wide: "D", "X-Wide": "2E" };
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
  const map = gender === "female" ? WIDTH_WOMEN : WIDTH;
  const value = order.filter((w) => parts.some((p) => map[p] === w));
  return { value, unknown: parts.filter((p) => !map[p]) };
}
export const carbonOf = (quote) => quote.split("|").map((s) => s.trim()).includes("Carbon plate");

// 2026-12-08 두 번째 출처 — Running Warehouse 상품 페이지. RunRepeat 페이지가 없는 신발만(신발 하나에 출처 하나)
//   맞춤: 원장 Guide 19 · Adrenaline 25 · 1080 v15(Daily Trainers = daily), Zoom Fly 6 · Boston 13 · Rebellion Flash 3
//   (Performance Trainers = tempo 포함), Metaspeed Sky Tokyo(Race Super Shoes = racing), Adrenaline 25 Stable · 1080 v15 Neutral
export const RW_USE = { "Daily Trainers": "daily", "Performance Trainers": "tempo", "Race Super Shoes": "racing" };
export const RW_STAB = { Neutral: "neutral", Stable: "stability" };
export const RW_SURFACE = { "Roads & Pavement": "road", "Rocky & Technical Trails": "trail", "Light Trails": "trail" };
const RW_WIDTH = { B: "B", D: "D", "2E": "2E", "4E": "4E" };
export function rwUsesOf(quote) {
  const parts = quote.split(",").map((s) => s.trim()).filter(Boolean);
  const order = ["daily", "long", "tempo", "racing"];
  return { value: order.filter((u) => parts.some((p) => RW_USE[p] === u)), unknown: parts.filter((p) => !RW_USE[p]) };
}
/** 「Men's Shoe Widths: D」 줄 → widthOptions. 남성·공용판만 — 여성 폭 표기(B 가 보통)는 우리 표기와 달라 받지 않는다 */
export function rwWidthsOf(quote, gender) {
  if (gender === "female") return { value: [], unknown: ["여성 폭 표기는 받지 않음"] };
  const parts = quote.split(",").map((s) => s.trim()).filter(Boolean);
  const codes = parts.map((p) => (p.startsWith("Men's ") ? p.slice(6) : null));
  const order = ["B", "D", "2E", "4E"];
  return { value: order.filter((w) => codes.some((c) => RW_WIDTH[c] === w)), unknown: parts.filter((p, i) => !codes[i] || !RW_WIDTH[codes[i]]) };
}
/**
 * 상품 설명 문장에 carbon 과 plate 가 함께 있을 때만.
 * 2026-12-14 hyun 님: 카본을 섞은 나일론 판(「carbon-infused nylon WAVE plate」 — Hyperwarp Pro)은 카본 플레이트로 세지 않는다
 * 2026-12-14 hyun 님: 다른 신발과 견주는 문장(「Unlike other carbon-plated …」)과 판이 없다고 말하는 문장
 *   (「eliminating the need for rods or a broad plate」)도 세지 않는다 — Adios Pro 5 가 이 두 문장으로 true 가 났다
 */
export const rwCarbonOf = (quote) =>
  /carbon/i.test(quote) && /plate/i.test(quote) && !/often built with/i.test(quote) &&
  !(/carbon[- ](?:fiber[- ])?(?:infused|injected)/i.test(quote) && /nylon/i.test(quote)) &&
  !/\bunlike other\b/i.test(quote) && !/eliminating the need for[^.]*plate/i.test(quote);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkShoe(id, c) {
  // 이 파일 안에서만 판정되는 것 — 오류
  if (typeof c.model !== "string" || !c.model) err(id, "model(읽을 당시 auto.json 값)이 없다");
  if (!GENDERS.includes(c.gender)) err(id, `gender(읽을 당시 auto.json 값)가 ${GENDERS.join("·")} 가 아니다`);
  // auto.json 과 맞대는 것 — 알림. 수집기가 auto.json 을 바꿔도 회차가 멈추지 않는다
  const e = AUTO[id];
  if (!e) notices.unused.push(id);
  else {
    if (e.category === "trail") notices.trail.push(id);
    const diff = ["model", "gender"].filter((k) => e[k] !== c[k]).map((k) => `${k} ${JSON.stringify(c[k])} → ${JSON.stringify(e[k])}`);
    if (diff.length) notices.stale.push(`${id} (${diff.join(", ")})`);
  }
  const reads2 = (r) => Array.isArray(r?.reads) && r.reads.length >= 2 && r.reads.every((d) => typeof d === "string" && d);
  if (c.runrepeat !== null) {
    const r = c.runrepeat;
    if (!r || typeof r.url !== "string" || !r.url.startsWith("https://runrepeat.com/")) err(id, "runrepeat.url 이 runrepeat.com 주소가 아니다");
    if (!r || typeof r.title !== "string" || !r.title) err(id, "runrepeat.title(페이지 제목) 이 없다");
    if (!reads2(r)) err(id, "runrepeat.reads 에 두 번 읽은 시각이 없다");
    if (c.runningwarehouse) err(id, "출처는 하나 — RunRepeat 가 있으면 runningwarehouse 를 두지 않는다");
  } else if (!c.why) err(id, "RunRepeat 페이지가 없는데 why 가 없다");
  const w = c.runningwarehouse;
  if (w !== undefined && w !== null) {
    if (typeof w.url !== "string" || !w.url.startsWith("https://www.runningwarehouse.com/")) err(id, "runningwarehouse.url 이 runningwarehouse.com 주소가 아니다");
    if (typeof w.title !== "string" || !w.title) err(id, "runningwarehouse.title(페이지 제목) 이 없다");
    if (typeof w.modelNo !== "string" || !w.modelNo) err(id, "runningwarehouse.modelNo(페이지의 Model Number) 가 없다");
    if (!reads2(w)) err(id, "runningwarehouse.reads 에 두 번 읽은 시각이 없다");
  }
  const rw = !c.runrepeat && w ? w : null;
  const srcUrl = c.runrepeat?.url ?? rw?.url;
  for (const f of FIELDS) {
    const x = c[f];
    if (!x || typeof x !== "object" || !("value" in x)) { err(id, `${f} 칸이 없거나 value 가 없다`); continue; }
    if (x.value === null) { if (!x.why) err(id, `${f}: 비운 칸에 why 가 없다`); continue; }
    if (typeof x.quote !== "string" || !x.quote) err(id, `${f}: quote 가 없다`);
    if (!srcUrl || x.url !== srcUrl) err(id, `${f}: url 이 그 신발의 출처 주소(RunRepeat · Running Warehouse)와 다르다`);
    if (typeof x.checkedAt !== "string" || !DAY.test(x.checkedAt)) err(id, `${f}: checkedAt 이 YYYY-MM-DD 가 아니다`);
    if (typeof x.quote !== "string") continue;
    if (rw) {
      if (f === "terrain" && x.value !== RW_SURFACE[x.quote]) err(id, `terrain: "${x.quote}" → ${x.value}`);
      if (f === "stability" && x.value !== RW_STAB[x.quote]) err(id, `stability: "${x.quote}" → ${x.value}`);
      if (f === "hasCarbon" && (x.value !== true || !rwCarbonOf(x.quote))) err(id, "hasCarbon: true 는 상품 설명에 carbon · plate 가 함께 있을 때만");
      if (f === "uses") {
        const u = rwUsesOf(x.quote);
        if (!same(u.value, x.value)) err(id, `uses: "${x.quote}" → ${JSON.stringify(u.value)} 인데 ${JSON.stringify(x.value)}`);
        if (u.unknown.length && !same(x.unmapped ?? [], u.unknown)) err(id, `uses: 규칙에 없는 Best Use 값 ${JSON.stringify(u.unknown)} 을 unmapped 로 남기지 않았다`);
      }
      if (f === "widthOptions") {
        const ww = rwWidthsOf(x.quote, c.gender);
        if (ww.unknown.length) err(id, `widthOptions: 규칙에 없는 값 ${JSON.stringify(ww.unknown)}`);
        if (!same(ww.value, x.value)) err(id, `widthOptions: "${x.quote}"(${c.gender}) → ${JSON.stringify(ww.value)} 인데 ${JSON.stringify(x.value)}`);
      }
      continue;
    }
    if (f === "terrain" && x.value !== TERRAIN[x.quote]) err(id, `terrain: "${x.quote}" → ${x.value}`);
    if (f === "stability" && x.value !== ARCH[x.quote]) err(id, `stability: "${x.quote}" → ${x.value}`);
    if (f === "hasCarbon" && (x.value !== true || !carbonOf(x.quote))) err(id, `hasCarbon: true 는 Features 에 「Carbon plate」가 있을 때만`);
    if (f === "uses") {
      const u = usesOf(x.quote);
      if (!same(u.value, x.value)) err(id, `uses: "${x.quote}" → ${JSON.stringify(u.value)} 인데 ${JSON.stringify(x.value)}`);
      if (u.unknown.length && !same(x.unmapped ?? [], u.unknown)) err(id, `uses: 규칙에 없는 Pace 값 ${JSON.stringify(u.unknown)} 을 unmapped 로 남기지 않았다`);
    }
    if (f === "widthOptions") {
      const w = widthsOf(x.quote, c.gender);
      if (w.unknown.length) err(id, `widthOptions: 규칙에 없는 값 ${JSON.stringify(w.unknown)}`);
      if (!same(w.value, x.value)) err(id, `widthOptions: "${x.quote}"(${c.gender}) → ${JSON.stringify(w.value)} 인데 ${JSON.stringify(x.value)}`);
    }
  }
  if (c.hasCarbon?.value === false) err(id, "hasCarbon 은 false 로 적지 않는다(없으면 비운다)");
  if (c.terrain?.value !== "road") {
    for (const f of ["uses", "stability", "widthOptions"]) if (c[f]?.value !== null) err(id, `Terrain 이 Road 가 아닌데 ${f} 가 채워져 있다`);
  }
  if (c.variantOf !== undefined && !DATA_TS.includes(`id: "${c.variantOf}"`) && !CLASS.shoes[c.variantOf]) err(id, `variantOf ${c.variantOf} 가 원장·이 파일에 없다`);
}

/** 검사 본체 — 파일을 읽지 않고 받은 값만 본다(셀프테스트가 auto.json 을 바꿔 넣는다) */
export function checkAll(cls, auto, dataTs) {
  CLASS = cls; AUTO = auto; DATA_TS = dataTs;
  errors = [];
  notices = { unused: [], trail: [], stale: [] };
  for (const [id, c] of Object.entries(CLASS.shoes)) checkShoe(id, c);
  return { errors, notices };
}

function noticeLines(n) {
  const out = [];
  if (n.unused.length) out.push(`쓰이지 않는 분류 ${n.unused.length}건 — lib/shoes/auto.json 에 없는 id: ${n.unused.join(", ")}`);
  if (n.trail.length) out.push(`auto.json 에서 트레일 ${n.trail.length}건 — 추천에 안 들어간다: ${n.trail.join(", ")}`);
  if (n.stale.length) out.push(`다시 분류 필요 ${n.stale.length}건 — 「분류 전」으로 돌아갔다: ${n.stale.join(" · ")}`);
  return out;
}

function selftest(cls, dataTs) {
  const fail = [];
  const rules = same(usesOf("Tempo, Daily running").value, ["daily", "tempo"]) &&
    same(widthsOf("Men: Narrow, Normal, Wide, X-Wide | Women: Normal, Wide, X-Wide", "unisex").value, ["B", "D", "2E", "4E"]) &&
    same(widthsOf("Men: Narrow, Normal, Wide, X-Wide | Women: Normal, Wide, X-Wide", "female").value, ["B", "D", "2E"]) &&
    same(widthsOf("Normal, Wide", "female").value, ["B", "D"]) && same(widthsOf("Normal, Wide", "unisex").value, ["D", "2E"]) &&
    same(widthsOf("Narrow, Normal", "female").unknown, ["Narrow"]) &&
    carbonOf("Orthotic friendly | Cushioned | Carbon plate | Removable insole") && !carbonOf("Cushioned | Rocker") &&
    same(usesOf("Daily running, Trail").unknown, ["Trail"]);
  if (!rules) fail.push("변환 규칙(usesOf · widthsOf · carbonOf)");
  const rwRules = same(rwUsesOf("Race Super Shoes").value, ["racing"]) && same(rwUsesOf("Performance Trainers").value, ["tempo"]) &&
    same(rwUsesOf("Daily Trainer Trail").unknown, ["Daily Trainer Trail"]) &&
    same(rwWidthsOf("Men's D", "unisex").value, ["D"]) && rwWidthsOf("Women's B", "female").unknown.length === 1 &&
    rwWidthsOf("Women's B", "unisex").unknown.length === 1 &&
    rwCarbonOf("a carbon PWRPLATE keeps things efficient") && !rwCarbonOf("Often built with carbon-fiber plates and cutting-edge superfoams") &&
    !rwCarbonOf("plus a carbon-infused nylon WAVE plate, the Pro encourages quick turnovers") &&
    !rwCarbonOf("Unlike other carbon-plated running shoes, this allows a full stack of pure foam underfoot") &&
    !rwCarbonOf("Carbon-infused ENERGYRIM is a full-length, U-shaped, perimeter stiffening element, eliminating the need for rods or a broad plate") &&
    RW_SURFACE["Rocky & Technical Trails"] === "trail";
  if (!rwRules) fail.push("Running Warehouse 변환 규칙(rwUsesOf · rwWidthsOf · rwCarbonOf · RW_SURFACE)");

  // 수집기가 auto.json 을 바꾼 경우 — 오류가 늘지 않고 알림 1.
  // 지금 auto.json 이 아니라 이 파일에 적어 둔 값으로 만든 auto.json 에서 시작한다 —
  // 지금 auto.json 이 이미 어긋나 있어도(수집기 회차) 시험은 같은 답을 내야 해서.
  // Men/Women 줄이 갈린 발볼이 있는 신발로 시험한다 — gender 가 바뀌면 고르는 줄이 바뀌는 자리(③)
  const ids = Object.keys(cls.shoes);
  const id = ids.find((k) => /(^|\| )(Men|Women):/.test(cls.shoes[k].widthOptions?.quote ?? "")) ?? ids[0];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const flip = { male: "female", female: "unisex", unisex: "female" };
  const cases = [
    ["auto.json 에서 id 를 지움", (a) => { delete a[id]; }, "unused"],
    ["auto.json gender 를 바꿈", (a) => { a[id].gender = flip[a[id].gender]; }, "stale"],
    ["auto.json model 을 바꿈", (a) => { a[id].model += " X"; }, "stale"],
    ["auto.json category 를 trail 로 바꿈", (a) => { a[id].category = "trail"; }, "trail"],
  ];
  const base = Object.fromEntries(Object.entries(cls.shoes).map(([k, c]) => [k, { model: c.model, gender: c.gender, category: "road" }]));
  const baseErrors = checkAll(cls, base, dataTs).errors.length;
  for (const [label, mutate, kind] of cases) {
    const a = clone(base);
    mutate(a);
    const r = checkAll(cls, a, dataTs);
    const n = r.notices[kind];
    if (r.errors.length !== baseErrors || n.length !== 1 || !n[0].startsWith(id))
      fail.push(`${label} → 오류 ${baseErrors} → ${r.errors.length}건, ${kind} 알림 ${n.length}건 (오류는 그대로 · 알림 1 이어야)`);
  }
  // 이 파일 안에서 어긋난 것은 여전히 오류
  const bad = [
    ["적어 둔 gender 가 없음", (c) => { delete c.shoes[id].gender; }],
    ["hasCarbon false", (c) => { c.shoes[id].hasCarbon = { value: false }; }],
  ];
  // Running Warehouse 로 분류한 신발이 있으면 — 출처를 둘 다 두거나, 값이 규칙과 다르면 오류
  const rwId = ids.find((k) => cls.shoes[k].runningwarehouse);
  if (rwId) {
    bad.push(["출처 둘(RunRepeat + Running Warehouse)", (c) => { c.shoes[rwId].runrepeat = { url: "https://runrepeat.com/x", title: "x", reads: ["a", "b"] }; }]);
    bad.push(["Running Warehouse 용도 값이 규칙과 다름", (c) => { c.shoes[rwId].uses.value = ["long"]; }]);
    bad.push(["Running Warehouse 두 번 읽지 않음", (c) => { c.shoes[rwId].runningwarehouse.reads = ["한 번"]; }]);
  } else fail.push("Running Warehouse 로 분류한 신발이 없어 시험 못 함");
  for (const [label, mutate] of bad) {
    const c = clone(cls);
    mutate(c);
    if (checkAll(c, base, dataTs).errors.length <= baseErrors) fail.push(`${label} → 오류가 안 났다`);
  }
  return fail;
}

function main() {
  const cls = read("lib/shoes/auto-class.json");
  const auto = read("lib/shoes/auto.json");
  const dataTs = readFileSync(path.join(ROOT, "lib/shoes/data.ts"), "utf8");
  if (!cls || typeof cls !== "object" || !cls.about || !cls.shoes || typeof cls.shoes !== "object") {
    console.error("lib/shoes/auto-class.json: about · shoes 가 없다");
    process.exit(1);
  }
  if (process.argv.includes("--selftest")) {
    const fail = selftest(cls, dataTs);
    if (fail.length) {
      console.error("auto-class 시험 실패");
      for (const m of fail) console.error("  " + m);
      process.exit(1);
    }
  }
  const r = checkAll(cls, auto, dataTs);
  for (const m of noticeLines(r.notices)) console.log("알림 " + m);
  if (r.errors.length) {
    console.error(`lib/shoes/auto-class.json — ${r.errors.length}건`);
    for (const m of r.errors) console.error("  " + m);
    process.exit(1);
  }
}

// 규칙 함수(usesOf · widthsOf · carbonOf)는 다른 스크립트가 가져다 쓸 수 있다 — 그때는 검사를 돌리지 않는다
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
