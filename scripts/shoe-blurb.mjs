#!/usr/bin/env node
/**
 * 신발 소개 틀 문장 — 원장에 이미 있는 확인된 값만으로 blurb 를 만든다 (2026-12-15 hyun 님 PR #77 지시)
 *
 *   node scripts/shoe-blurb.mjs                 검사: 틀 문장이 지금 원장 값과 맞나 (다르면 exit 1)
 *   node scripts/shoe-blurb.mjs --write         틀 문장 다시 쓰기
 *   node scripts/shoe-blurb.mjs --mark a,b,c    이 id 들의 blurb 를 틀 문장으로 바꾸고 표시를 단다
 *   node scripts/shoe-blurb.mjs --show          틀 문장 표시가 달린 신발과 문장을 출력
 *
 * 틀 문장 표시: data.ts 의 blurb 줄 끝 주석 「// 틀 문장 — scripts/shoe-blurb.mjs」. 표시가 없는 blurb(사람이 쓴 것)는 건드리지 않는다.
 *
 * 재료: 용도 · 안정성 · 지형 · 무게(잰 사이즈) · 밑창 두께 · 앞뒤 굽 차이 · 카본 플레이트(true 일 때만) · 발볼 옵션.
 *   판매처·브랜드 설명 글은 쓰지 않는다. 「편안하다 · 반발력」처럼 값으로 확인 안 되는 말은 틀에 없다.
 * 「가벼운 편 · 무거운 편 · 낮은 편 · 높은 편」은 상세 화면 스펙 막대와 같은 계산(lib/shoes/labels.ts positionOf, 등록 신발 중 하위·상위 33%),
 * 「얇은 편 · 두꺼운 편」은 상세 화면 문장과 같은 구간(thicknessOf, 35mm 이하 / 41mm 이상)만 쓴다.
 * 위치는 신발이 늘면 바뀐다 — 그래서 문장을 저장해 두고 이 검사가 매번 다시 계산해 맞댄다(npm run check 「신발문장」).
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "lib/shoes/data.ts");
const MARK = "// 틀 문장 — scripts/shoe-blurb.mjs";

const jiti = createJiti(import.meta.url);
const { MANUAL_SHOES, LISTED_SHOES } = await jiti.import(DATA);
const { positionOf, thicknessOf, STABILITY_KO } = await jiti.import(path.join(ROOT, "lib/shoes/labels.ts"));

const USE_SENT = { daily: "일상 달리기", long: "장거리", tempo: "빠른 훈련", racing: "대회" };
const eul = (word) => (/[g]$/.test(word) ? "이에요" : "예요"); // 단위로 끝난다: g(그램) → 이에요, mm·사이즈) → 예요

export function blurbOf(s, listed) {
  const trail = s.terrain === "trail";
  const uses = !trail && s.uses.length ? `${s.uses.map((u) => USE_SENT[u]).join("·")}용 ` : "";
  const carbon = s.hasCarbon === true ? "카본 플레이트가 든 " : "";
  const kind = trail ? "트레일 신발" : `${STABILITY_KO[s.stability]} 신발`;
  const out = [`${uses}${carbon}${kind}이에요.`];

  const nums = [s.weightSizeMm != null ? `무게 ${s.weightG}g(${s.weightSizeMm}mm 사이즈)` : `무게 ${s.weightG}g`];
  if (s.stackHeightMm != null) nums.push(`밑창 ${s.stackHeightMm}mm`);
  if (s.heelDropMm != null) nums.push(`앞뒤 굽 차이 ${s.heelDropMm}mm`);
  const last = nums[nums.length - 1];
  out.push(`${nums.join(", ")}${eul(last)}.`);

  const rel = [];
  if (s.weightSizeMm != null) {
    const p = positionOf(s.weightG, listed.filter((x) => x.weightSizeMm === s.weightSizeMm).map((x) => x.weightG));
    if (p?.side === "low") rel.push("무게는 가벼운 편");
    if (p?.side === "high") rel.push("무게는 무거운 편");
  }
  const t = thicknessOf(s.stackHeightMm);
  if (t === "thin") rel.push("밑창은 얇은 편");
  if (t === "thick") rel.push("밑창은 두꺼운 편");
  if (s.heelDropMm != null) {
    const p = positionOf(s.heelDropMm, listed.flatMap((x) => (x.heelDropMm != null ? [x.heelDropMm] : [])));
    if (p?.side === "low") rel.push("앞뒤 굽 차이는 낮은 편");
    if (p?.side === "high") rel.push("앞뒤 굽 차이는 높은 편");
  }
  if (rel.length === 1) out.push(`${rel[0]}이에요.`);
  if (rel.length === 2) out.push(`${rel[0]}이고 ${rel[1]}이에요.`);
  if (rel.length === 3) out.push(`${rel[0]}, ${rel[1]}이고 ${rel[2]}이에요.`);

  const wide = s.widthOptions.filter((w) => w === "2E" || w === "4E");
  if (wide.length) out.push(`발볼이 넓은 ${wide.join("·")} 모델도 있어요.`);
  return out.join(" ");
}

const args = process.argv.slice(2);
const markIds = args.includes("--mark") ? new Set(args[args.indexOf("--mark") + 1].split(",")) : new Set();
const write = args.includes("--write") || markIds.size > 0;
const byId = new Map(MANUAL_SHOES.map((s) => [s.id, s]));

const lines = readFileSync(DATA, "utf8").split("\n");
let id = null;
const stale = [];
const shown = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^    id: "([^"]+)",/);
  if (m) id = m[1];
  const b = lines[i].match(/^    blurb: "([^"]*)",(.*)$/);
  if (!b || !id) continue;
  const marked = b[2].includes(MARK);
  if (!marked && !markIds.has(id)) continue;
  const s = byId.get(id);
  if (!s) { stale.push(`${id}: 원장에 없음`); continue; }
  const want = blurbOf(s, LISTED_SHOES);
  shown.push([id, want]);
  if (b[1] !== want || !marked) {
    if (write) lines[i] = `    blurb: "${want}", ${MARK}`;
    else stale.push(`${id}\n    지금: ${b[1]}\n    맞는 값: ${want}`);
  }
  markIds.delete(id);
}
if (markIds.size) { console.error(`blurb 줄을 못 찾은 id: ${[...markIds].join(", ")}`); process.exit(1); }

if (args.includes("--show")) for (const [i, w] of shown) console.log(`${i}\t${w}`);
if (write) {
  writeFileSync(DATA, lines.join("\n"));
  console.log(`틀 문장 ${shown.length}개 (다시 쓴 것 포함)`);
} else if (stale.length) {
  console.error(`✗ 틀 문장이 원장 값과 다르다 ${stale.length}건 — node scripts/shoe-blurb.mjs --write\n  ${stale.join("\n  ")}`);
  process.exit(1);
}
