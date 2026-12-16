#!/usr/bin/env node
/**
 * 신발 상세 「비슷한 신발」·「이전 세대와 달라진 점」 검사 (2026-12-17, lib/shoes/related.ts)
 *
 * 블록에 나오는 숫자가 전부 원장 값이거나 두 원장 값의 차이인지, 고르는 규칙을 지키는지 본다.
 * 실패로 잡는 것
 *  ① 비슷한 신발: 자기 자신 · 같은 계열 · 여성판 · 단종 · 이전 세대 · 국내 정가 미확인 · 도로/트레일 다름 · 밑창 두께 구간 다름 ·
 *     푹신함이 둘 다 있는데 다름 · 겹치는 용도 없음(도로) · 같은 브랜드 두 켤레 · 1켤레 또는 4켤레 이상
 *  ② 이전 세대 차이: 차이 값 ≠ 두 원장 값의 뺄셈 · 무게의 잰 사이즈가 다르거나 없음 · 이전 세대 값을 물려받은 밑창 두께 ·
 *     가격이 「약」(추정)인데 차이를 냄 · 한 줄 말에 그 차이 숫자가 없음
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url);
const { LISTED_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { similarShoes, generationDiff, genDiffText } = await jiti.import(path.join(ROOT, "lib/shoes/related.ts"));
const { predecessorOf } = await jiti.import(path.join(ROOT, "lib/shoes/lineage.ts"));
const { isDiscontinued } = await jiti.import(path.join(ROOT, "lib/shoes/market.ts"));
const { isPrevGen } = await jiti.import(path.join(ROOT, "lib/shoes/recommend.ts"));
const { priceKrwOf, shownPrice, thicknessOf } = await jiti.import(path.join(ROOT, "lib/shoes/labels.ts"));

const bad = [];
let simN = 0, genN = 0, rowN = 0;
for (const s of LISTED_SHOES) {
  const sim = similarShoes(s);
  if (sim.length) simN++;
  if (sim.length === 1 || sim.length > 3) bad.push(`${s.id}: 비슷한 신발 ${sim.length}켤레`);
  const brands = new Set();
  for (const x of sim) {
    const why = [];
    if (x.id === s.id) why.push("자기 자신");
    if (x.brand === s.brand && (x.successor === s.model || s.successor === x.model)) why.push("같은 계열");
    if (x.variantOf) why.push("여성판");
    if (isDiscontinued(x.id)) why.push("단종");
    if (isPrevGen(x)) why.push("이전 세대");
    if (priceKrwOf(x) === undefined) why.push("국내 정가 미확인");
    if ((x.terrain === "trail") !== (s.terrain === "trail")) why.push("도로/트레일 다름");
    if (!thicknessOf(s.stackHeightMm) || thicknessOf(x.stackHeightMm) !== thicknessOf(s.stackHeightMm)) why.push("밑창 두께 구간 다름");
    if (s.softness && x.softness && s.softness !== x.softness) why.push("푹신함 다름");
    if (s.terrain !== "trail" && !x.uses.some((u) => s.uses.includes(u))) why.push("겹치는 용도 없음");
    if (brands.has(x.brand)) why.push("같은 브랜드 두 켤레");
    brands.add(x.brand);
    if (why.length) bad.push(`${s.id} → ${x.id}: ${why.join(" · ")}`);
  }
  const g = generationDiff(s);
  const prev = predecessorOf(s);
  if (!!g !== !!prev) bad.push(`${s.id}: 이전 세대 판정이 lineage 와 다름`);
  if (!g) continue;
  if (g.rows.length) genN++;
  for (const r of g.rows) {
    rowN++;
    const p = g.prev;
    let want;
    if (r.field === "weight") {
      if (s.weightSizeMm == null || s.weightSizeMm !== p.weightSizeMm || r.sizeMm !== s.weightSizeMm) bad.push(`${s.id}: 무게 잰 사이즈가 다름`);
      want = s.weightG - p.weightG;
    } else if (r.field === "stack") {
      if (s.auto?.stackFromBase) bad.push(`${s.id}: 물려받은 밑창 두께로 차이를 냄`);
      want = s.stackHeightMm - p.stackHeightMm;
    } else if (r.field === "drop") want = s.heelDropMm - p.heelDropMm;
    else if (r.field === "price") {
      const a = shownPrice(s), b = shownPrice(p);
      if (a.estimated || b.estimated) bad.push(`${s.id}: 추정 가격으로 차이를 냄`);
      want = a.krw - b.krw;
    }
    if (!Number.isFinite(want) || r.diff !== want) bad.push(`${s.id}: ${r.field} 차이 ${r.diff} ≠ 원장 ${want}`);
    const text = genDiffText(r);
    if (r.diff !== 0 && !text.includes(Math.abs(r.diff).toLocaleString("ko-KR"))) bad.push(`${s.id}: 「${text}」에 차이 숫자가 없음`);
  }
}
if (bad.length) {
  console.error(`신발 상세 관련 블록 오류 ${bad.length}건\n  ` + bad.slice(0, 20).join("\n  "));
  process.exit(1);
}
console.log(`신발 ${LISTED_SHOES.length}켤레 — 비슷한 신발 ${simN} · 이전 세대 차이 ${genN}(줄 ${rowN}) · 원장 값과 일치`);
