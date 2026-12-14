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
 * 안정성 칸은 WebFetch 글자로는 「Neutral」「Stable」 두 칸이 다 나오고 어느 칸인지 표시가 없다(2026-12-14 15켤레 전부) —
 * 표시(stabilityMarker)가 있거나 한 칸만 나올 때만 값을 쓰고, 아니면 「안 읽힘」.
 *
 *   node scripts/rw-draft.mjs --verify 1차.json 2차.json   auto-class.json 의 runningwarehouse 15켤레와 맞대기
 *   node scripts/rw-draft.mjs --draft 1차.json 2차.json    새 신발 초안(두 번 읽은 값이 같은 칸만) — 입력에 id·brand·model 을 적는다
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
export function readPage(p) {
  const stop = [];
  const out = {};
  const gender = genderOf(p.title ?? "");
  if (!gender) stop.push(`제목에서 성별을 못 읽음: ${JSON.stringify(p.title)}`);

  // Surface → terrain
  if ((p.surfaceTop ?? []).length !== 1) out.terrain = { value: null, why: `Surface 칸이 한 줄이 아니다: ${JSON.stringify(p.surfaceTop)}` };
  else if (!RW_SURFACE[p.surfaceTop[0]]) stop.push(`Surface 규칙에 없는 말: ${p.surfaceTop[0]}`);
  else out.terrain = { value: RW_SURFACE[p.surfaceTop[0]], quote: p.surfaceTop[0] };

  // Best Use → uses
  const useQuote = (p.bestUseTop ?? []).join(", ");
  const u = rwUsesOf(useQuote);
  if (!useQuote) out.uses = { value: null, why: "Best Use 칸이 없다" };
  else if (u.unknown.length) stop.push(`Best Use 규칙에 없는 말: ${u.unknown.join(", ")}`);
  else out.uses = { value: u.value, quote: useQuote };

  // Stability → stability
  const st = p.stabilityTop ?? [];
  const stQuote = p.stabilityMarker ?? (st.length === 1 ? st[0] : null);
  if (!stQuote) out.stability = { value: null, why: `안정성 눈금이 글자로 안 읽힘(${JSON.stringify(st)} — 어느 칸인지 표시 없음)` };
  else if (!RW_STAB[stQuote]) stop.push(`Stability 규칙에 없는 말: ${stQuote}`);
  else out.stability = { value: RW_STAB[stQuote], quote: stQuote };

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
  out.weight = g === null ? { value: null, why: `Weight 칸을 못 읽음: ${JSON.stringify(wq)}` }
    : { value: { g, sizeMm: gender === "female" ? 250 : gender ? 270 : null }, quote: `Weight: ${wq}` };
  const hq = specOf(p.specs, "Heel Stack");
  const heel = mmOf(hq);
  out.stack = heel === null ? { value: null, why: `Heel Stack 칸을 못 읽음: ${JSON.stringify(hq)}` } : { value: Math.round(heel), quote: `Heel Stack: ${hq}` };
  const oq = specOf(p.specs, "Heel-Toe Offset");
  const off = mmOf(oq);
  out.drop = off === null ? { value: null, why: `Heel-Toe Offset 칸을 못 읽음: ${JSON.stringify(oq)}` } : { value: Math.round(off), quote: `Heel-Toe Offset: ${oq}` };
  const fq = specOf(p.specs, "Forefoot Stack");
  out.forefoot = mmOf(fq) === null ? { value: null, why: "Forefoot Stack 칸 없음" } : { value: mmOf(fq), quote: `Forefoot Stack: ${fq}` };

  // 판매가 — 한 값이고 할인 표시가 없을 때만(정가가 아닐 수 있어 priceUsd 로는 쓰지 않는다 — 원문만 남긴다)
  out.priceUsd = (p.prices ?? []).length === 1 && /^\$\d+(\.\d+)?$/.test(p.prices[0])
    ? { value: Number(p.prices[0].slice(1)), quote: p.prices[0] } : { value: null, why: `판매가가 한 값이 아니다: ${JSON.stringify(p.prices)}` };

  out.gender = gender;
  out.modelNumber = p.modelNumber ?? null;
  return { out, stop };
}

/** 두 번 읽은 값이 같은 칸만 남긴다 */
export function agree(a, b) {
  const r = {};
  for (const k of Object.keys(a)) {
    if (k === "gender" || k === "modelNumber") { r[k] = same(a[k], b[k]) ? a[k] : null; continue; }
    r[k] = same(a[k], b[k]) ? a[k] : { value: null, why: `두 번 읽은 값이 다르다: ${JSON.stringify(a[k])} / ${JSON.stringify(b[k])}` };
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
      const mine = g[f], theirs = c[f];
      const tag = mine.value === null && theirs.value !== null ? "안 읽힘" : same(mine.value, theirs.value) ? "같음" : "다름";
      if (tag === "같음") continue;
      if (tag === "다름") diff++; else unread++;
      rows.push(`${id}: ${f} ${tag} — 지금 ${JSON.stringify(mine.value)}${mine.quote ? ` ← "${mine.quote}"` : mine.why ? ` (${mine.why})` : ""} · 적어 둔 값 ${JSON.stringify(theirs.value)}${theirs.quote ? ` ← "${theirs.quote}"` : ""}`);
    }
  }
  for (const r of rows) console.log(r);
  console.log(`Running Warehouse 15켤레 맞대기: 다름 ${diff} · 안 읽힘 ${unread} · 멈춤 ${stopped}`);
  process.exit(diff || stopped ? 1 : 0);
}

function draft(f1, f2) {
  const r1 = readJson(f1), r2 = readJson(f2);
  const { koNameOf } = loadAliases();
  const res = [];
  let stop = false;
  for (const p1 of r1) {
    const p2 = r2.find((x) => x.url === p1.url);
    if (!p2) { console.error(`${p1.id}: 2차 읽기 없음`); stop = true; continue; }
    const a = readPage(p1), b = readPage(p2);
    if (a.stop.length || b.stop.length) { console.error(`${p1.id}: 멈춤 — ${[...a.stop, ...b.stop].join(" / ")}`); stop = true; continue; }
    res.push({ id: p1.id, brand: p1.brand, model: p1.model, url: p1.url, title: p1.title, ko: koNameOf(p1.brand, p1.model), ...agree(a.out, b.out) });
  }
  console.log(JSON.stringify(res, null, 1));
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
    draft(f1, f2);
  } else {
    console.error("사용: node scripts/rw-draft.mjs --verify 1차.json 2차.json | --draft 1차.json 2차.json");
    process.exit(2);
  }
}
