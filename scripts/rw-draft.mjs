#!/usr/bin/env node
/**
 * Running Warehouse 상품 페이지 원문 → 원장 초안 (2026-12-14)
 *
 * 입력은 상품 페이지에서 사실 칸만 옮겨 적은 JSON 이다(읽는 일은 사람이·WebFetch 가 한다. 이 스크립트는 네트워크를 쓰지 않는다).
 *   { url, title, modelNumber, prices[], bestUseTop[], surfaceTop[], stabilityTop[], stabilityMarker,
 *     specs{ Weight, Heel Stack, Forefoot Stack, Heel-Toe Offset }, widths[] ("Men's Shoe Widths: D"), carbonPlate[] }
 *   bestUseTop · surfaceTop · stabilityTop 은 페이지 위쪽 칸(그 신발 값)만. 아래 「Learn More」 설명 목록은 넣지 않는다.
 *
 * 분류 규칙은 새로 만들지 않는다 — scripts/check-auto-class.mjs 의 RW_USE · RW_STAB · RW_SURFACE · rwUsesOf · rwWidthsOf ·
 * rwCarbonOf 를 그대로 쓴다. 규칙에 없는 말이 나오면 그 신발은 「멈춤」으로 내고 종료 코드 2.
 * 안정성 칸은 WebFetch 글자로는 「Neutral」「Stable」 두 칸이 다 나오고 어느 칸인지 표시가 없다(2026-12-14 15켤레 전부).
 * 그래서 WebFetch 로 읽지 않는다(2026-12-14 hyun 님) — 화면(hyun 님 크롬)에서 읽은 값을 따로 받는다(--stability 파일:
 * { "<상품 주소>": { "quote": "Neutral" | "Stable", "readAt": "화면에서 읽음 · YYYY-MM-DD" } }). 없으면 그 칸은 「화면 확인 전」.
 * 표시된 칸은 class pill active 로 읽는다. WebFetch 글자에는 class 가 없다.
 * 숫자 칸(2026-12-14 hyun 님): Weight 의 g 값 → weight.g(sizeMm 270, 남성판 기준) · Heel Stack → stack.mm · Heel-Toe Offset → drop.mm
 *   (소수 그대로). Forefoot Stack 은 quote 에만. 판매가는 할인·CLEARANCE 표시가 없을 때만 priceUsd — 있으면 그 신발은 넣지 않는다.
 *   Weight · Heel Stack 은 Running Warehouse 가 잰 값이고(페이지 「We measure every shoe in-house …」) Heel-Toe Offset 은 브랜드 값이다
 *   (「We use the number given to us by the brand.」) — quote 에 그대로 남긴다. 성능 % 값(충격 흡수·에너지 반환)은 받지 않는다.
 *   --draft 는 specs.json 에 넣을 모양(from "retailer")도 같이 낸다 — 확인한 날은 --date YYYY-MM-DD
 *
 *   node scripts/rw-draft.mjs --verify 1차.json 2차.json                     auto-class.json 의 runningwarehouse 15켤레와 맞대기
 *   node scripts/rw-draft.mjs --draft 1차.json 2차.json --date YYYY-MM-DD [--stability 파일]
 *                                                                             새 신발 초안(두 번 읽은 값이 같은 칸만). 입력에 id·brand·model
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { RW_STAB, RW_SURFACE, rwUsesOf, rwWidthsOf, rwCarbonOf } from "./check-auto-class.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const readJson = (p) => JSON.parse(readFileSync(path.resolve(p), "utf8"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 페이지 제목의 성별 — 「Men's Shoes」 「Women's Shoes」 「Unisex Shoes」 */
export function genderOf(title) {
  if (/\bWomen's Shoes\b/.test(title)) return "female";
  if (/\bMen's Shoes\b/.test(title)) return "male";
  if (/\bUnisex Shoes\b/.test(title)) return "unisex";
  return null;
}

/** 「10.3 oz | 292 g」 → 292. 페이지가 적은 g 을 쓴다(환산하지 않는다) */
const gramsOf = (s) => (s && /\|\s*(\d+)\s*g\b/.exec(s) ? Number(/\|\s*(\d+)\s*g\b/.exec(s)[1]) : null);
const mmOf = (s) => (s && /^(\d+(?:\.\d+)?)\s*mm$/.exec(s.trim()) ? Number(/^(\d+(?:\.\d+)?)/.exec(s.trim())[1]) : null);
const specOf = (specs, label) => {
  const k = Object.keys(specs ?? {}).find((x) => x.toLowerCase() === label.toLowerCase());
  return k ? specs[k] : undefined;
};

/**
 * 한 페이지 → 칸 값. 칸마다 { value, quote } 또는 { value: null, why }. 모르는 말은 stop 에 모은다
 * 무게 사이즈: 페이지 「How We Measure」 문장 — 남성·공용은 남성 US 9, 여성은 여성 US 8. mm 는 specs.json 과 같은 짝(270 · 250)
 */
// 페이지 「How We Measure Our Shoe Specs」 문장 그대로
const MEASURED = "We measure every shoe in-house to provide accurate and consistent details.";
const BRAND_OFFSET = "We use the number given to us by the brand.";

/** WebFetch 가 위쪽 칸을 「_Daily Trainers_Daily Trainers」처럼 두 번 붙여 내는 때가 있다(2026-12-14 새 신발 6켤레) → 한 번으로 */
const unwrap = (xs) => (xs ?? []).map((x) => x.replace(/^_(.+)_\1$/, "$1"));

export function readPage(p0) {
  const p = { ...p0, bestUseTop: unwrap(p0.bestUseTop), surfaceTop: unwrap(p0.surfaceTop) };
  const stop = [];
  const out = {};
  const gender = genderOf(p.title ?? "");
  if (!gender) stop.push(`제목에서 성별을 못 읽음: ${JSON.stringify(p.title)}`);

  // Surface → terrain
  for (const x of p.surfaceTop) if (!RW_SURFACE[x]) stop.push(`Surface 규칙에 없는 말: ${x}`);
  if (p.surfaceTop.length !== 1) out.terrain = { value: null, why: `Surface 칸이 한 줄이 아니다: ${JSON.stringify(p.surfaceTop)}` };
  else if (RW_SURFACE[p.surfaceTop[0]]) out.terrain = { value: RW_SURFACE[p.surfaceTop[0]], quote: p.surfaceTop[0] };

  // Best Use → uses
  const useQuote = (p.bestUseTop ?? []).join(", ");
  const u = rwUsesOf(useQuote);
  if (!useQuote) out.uses = { value: null, why: "Best Use 칸이 없다" };
  else if (u.unknown.length) stop.push(`Best Use 규칙에 없는 말: ${u.unknown.join(", ")}`);
  else out.uses = { value: u.value, quote: useQuote };

  // Stability → stability: WebFetch 로 읽지 않는다(머리 주석). 화면에서 읽은 값은 screenStability() 로 따로
  out.stability = { value: null, why: "WebFetch 로는 안정성 눈금을 대조 못 함 — 화면에서 읽는다" };

  // Widths → widthOptions(「Men's Shoe Widths: D」 → 「Men's D」, check-auto-class 와 같은 quote 모양)
  const wParts = (p.widths ?? []).flatMap((w) => {
    const m = /^((?:Men|Women)'s) Shoe Widths:\s*(.+)$/.exec(w);
    if (!m) { stop.push(`폭 줄 모양이 다르다: ${w}`); return []; }
    return m[2].split(",").map((c) => `${m[1]} ${c.trim()}`);
  });
  if (!wParts.length) out.widthOptions = { value: null, why: "폭 칸(「Men's Shoe Widths」)이 없다" };
  else {
    const q = wParts.join(", ");
    const ww = rwWidthsOf(q, gender);
    if (ww.unknown.length) stop.push(`폭 규칙에 없는 값: ${ww.unknown.join(", ")}`);
    else out.widthOptions = { value: ww.value, quote: q };
  }

  // Plate → hasCarbon(carbon · plate 가 함께 있는 그 신발 설명 문장. 없으면 비운다 — false 로 적지 않는다)
  const plate = (p.carbonPlate ?? []).find((s) => rwCarbonOf(s));
  out.hasCarbon = plate ? { value: true, quote: plate } : { value: null, why: "상품 설명에 carbon · plate 가 함께 든 문장 없음" };

  // 숫자 칸 — specs.json 모양
  const wq = specOf(p.specs, "Weight");
  const g = gramsOf(wq);
  // 남성판 기준 270mm(페이지 「Men's and unisex styles are based on a men's size 9」). 여성판은 이 틀로 넣지 않는다
  if (gender === "female") stop.push("여성판 페이지 — 이 틀은 남성·공용판만 받는다");
  out.weight = g === null ? { value: null, why: `Weight 칸을 못 읽음: ${JSON.stringify(wq)}` }
    : { value: { g, sizeMm: 270 }, quote: `Weight: ${wq} (Men's and unisex styles are based on a men's size 9) · ${MEASURED}` };
  const hq = specOf(p.specs, "Heel Stack");
  const fq0 = specOf(p.specs, "Forefoot Stack");
  const heel = mmOf(hq);
  out.stack = heel === null ? { value: null, why: `Heel Stack 칸을 못 읽음: ${JSON.stringify(hq)}` } : { value: heel, quote: `Heel Stack: ${hq}${fq0 ? ` · Forefoot Stack: ${fq0}` : ""} · ${MEASURED}` };
  const oq = specOf(p.specs, "Heel-Toe Offset");
  const off = mmOf(oq);
  out.drop = off === null ? { value: null, why: `Heel-Toe Offset 칸을 못 읽음: ${JSON.stringify(oq)}` } : { value: off, quote: `Heel-Toe Offset: ${oq} · ${BRAND_OFFSET}` };

  // 판매가 — 할인·CLEARANCE 표시가 없고 한 값일 때만. 표시가 있으면 그 신발은 넣지 않는다(discounted)
  const tags = (p.discountTags ?? []).filter(Boolean);
  out.discounted = tags.length > 0 ? tags : null;
  out.priceUsd = tags.length ? { value: null, why: `할인 표시: ${tags.join(" · ")}` }
    : (p.prices ?? []).length === 1 && /^\$\d+(\.\d+)?$/.test(p.prices[0])
      ? { value: Number(p.prices[0].slice(1)), quote: `Price: ${p.prices[0]}` } : { value: null, why: `판매가가 한 값이 아니다: ${JSON.stringify(p.prices)}` };

  out.gender = gender;
  out.modelNumber = p.modelNumber ?? null;
  return { out, stop };
}

/**
 * 두 번 읽은 값이 같은 칸만 남긴다. 값은 그대로 맞대고, 원문 한 줄은 읽을 때마다 발췌 길이가 다를 수 있어
 * (2026-12-14 15켤레 2차: 같은 문장을 「…」로 잘라 옴 5건) 한쪽이 다른 쪽 안에 들어 있으면 같은 문장으로 본다 — 긴 쪽을 남긴다
 */
const clip = (q) => String(q ?? "").replace(/…/g, "").replace(/\s+/g, " ").trim();
const sameQuote = (x, y) => clip(x).includes(clip(y)) || clip(y).includes(clip(x));
export function agree(a, b) {
  const r = {};
  for (const k of Object.keys(a)) {
    if (k === "gender" || k === "modelNumber" || k === "discounted") { r[k] = same(a[k], b[k]) ? a[k] : null; continue; }
    const x = a[k], y = b[k];
    if (same(x, y)) { r[k] = x; continue; }
    if (x?.value != null && same(x.value, y?.value) && x.quote && y?.quote && sameQuote(x.quote, y.quote)) {
      r[k] = { ...x, quote: clip(x.quote).length >= clip(y.quote).length ? clip(x.quote) : clip(y.quote) };
      continue;
    }
    r[k] = { value: null, why: `두 번 읽은 값이 다르다: ${JSON.stringify(x)} / ${JSON.stringify(y)}` };
  }
  return r;
}

const CLASS_FIELDS = ["terrain", "uses", "stability", "widthOptions", "hasCarbon"];

function verify(f1, f2) {
  const cls = readJson(path.join(ROOT, "lib/shoes/auto-class.json"));
  const r1 = readJson(f1), r2 = readJson(f2);
  const byUrl = (rs, u) => rs.find((x) => x.url === u);
  const rows = [];
  let stopped = 0, diff = 0, unread = 0;
  for (const [id, c] of Object.entries(cls.shoes)) {
    const w = c.runningwarehouse;
    if (!w) continue;
    const p1 = byUrl(r1, w.url), p2 = byUrl(r2, w.url);
    if (!p1 || !p2) { rows.push(`${id}: 두 번 다 읽지 못함`); stopped++; continue; }
    const a = readPage(p1), b = readPage(p2);
    if (a.stop.length || b.stop.length) { rows.push(`${id}: 멈춤 — ${[...a.stop, ...b.stop].join(" / ")}`); stopped++; continue; }
    const g = agree(a.out, b.out);
    if (!String(g.modelNumber ?? "").startsWith(w.modelNo)) { rows.push(`${id}: Model Number ${g.modelNumber} 가 적어 둔 ${w.modelNo} 로 시작하지 않는다`); diff++; }
    for (const f of CLASS_FIELDS) {
      if (f === "stability") { rows.push(`${id}: stability — WebFetch 로는 대조 못 함 (적어 둔 값 ${JSON.stringify(c[f].value)})`); continue; }
      const mine = g[f], theirs = c[f];
      const tag = mine.value === null && theirs.value !== null ? "안 읽힘" : same(mine.value, theirs.value) ? "같음" : "다름";
      if (tag === "같음") continue;
      if (tag === "다름") diff++; else unread++;
      rows.push(`${id}: ${f} ${tag} — 지금 ${JSON.stringify(mine.value)}${mine.quote ? ` ← "${mine.quote}"` : mine.why ? ` (${mine.why})` : ""} · 적어 둔 값 ${JSON.stringify(theirs.value)}${theirs.quote ? ` ← "${theirs.quote}"` : ""}`);
    }
  }
  for (const r of rows) console.log(r);
  console.log(`Running Warehouse 15켤레 맞대기: 다름 ${diff} · 안 읽힘 ${unread} · 멈춤 ${stopped}`);
  process.exit(diff || unread || stopped ? 1 : 0);
}

/** 초안 한 줄 → specs.json 한 칸(lib/shoes/specs.ts ShoeSpec 모양). 못 읽은 칸은 null, 푹신함은 이 출처에 없어 null */
function specsOf(row, date) {
  const src = (q) => ({ from: "retailer", url: row.url, quote: q, checkedAt: date });
  return {
    stack: row.stack.value === null ? null : { mm: row.stack.value, src: src(row.stack.quote) },
    drop: row.drop.value === null ? null : { mm: row.drop.value, src: src(row.drop.quote) },
    weight: row.weight.value === null ? null : { ...row.weight.value, src: src(row.weight.quote) },
    softness: null,
  };
}

function draft(f1, f2, fs, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) { console.error("--date YYYY-MM-DD 가 필요하다"); process.exit(2); }
  const r1 = readJson(f1), r2 = readJson(f2);
  const stab = fs ? readJson(fs) : null;
  const { koNameOf } = loadAliases();
  const res = [];
  let stop = false;
  for (const p1 of r1) {
    const p2 = r2.find((x) => x.url === p1.url);
    if (!p2) { console.error(`${p1.id}: 2차 읽기 없음`); stop = true; continue; }
    const a = readPage(p1), b = readPage(p2);
    if (a.stop.length || b.stop.length) { console.error(`${p1.id}: 멈춤 — ${[...a.stop, ...b.stop].join(" / ")}`); stop = true; continue; }
    const row = { id: p1.id, brand: p1.brand, model: p1.model, url: p1.url, title: p1.title, ko: koNameOf(p1.brand, p1.model), ...agree(a.out, b.out) };
    const s = stab?.[p1.url];
    if (!s) row.stability = { value: null, why: "화면 확인 전 — 안정성은 화면(hyun 님 크롬)에서 읽는다" };
    else if (!RW_STAB[s.quote]) { console.error(`${p1.id}: 멈춤 — Stability 규칙에 없는 말: ${s.quote}`); stop = true; continue; }
    else row.stability = { value: RW_STAB[s.quote], quote: s.quote, readAt: s.readAt };
    res.push(row);
  }
  const specs = Object.fromEntries(res.map((r) => [r.id, specsOf(r, date)]));
  console.log(JSON.stringify({ rows: res, specs }, null, 1));
  process.exit(stop ? 2 : 0);
}

let aliases;
function loadAliases() {
  return aliases;
}

const [mode, f1, f2] = process.argv.slice(2);
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  if (mode === "--verify" && f1 && f2) verify(f1, f2);
  else if (mode === "--draft" && f1 && f2) {
    const { createJiti } = await import("jiti");
    const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
    aliases = await jiti.import(path.join(ROOT, "lib/shoes/aliases.ts"));
    const i = process.argv.indexOf("--stability");
    const d = process.argv.indexOf("--date");
    draft(f1, f2, i > 0 ? process.argv[i + 1] : null, d > 0 ? process.argv[d + 1] : null);
  } else {
    console.error("사용: node scripts/rw-draft.mjs --verify 1차.json 2차.json | --draft 1차.json 2차.json");
    process.exit(2);
  }
}
