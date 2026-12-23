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
 *  ③ 검색 설명문 요약(genSummaryText, 소개가 「…의 후속 모델이에요.」뿐인 신발): generationDiff 줄이 있는데 요약이 없음 ·
 *     같은 항목이 문장에 들어감 · 문장의 숫자·방향이 generationDiff 와 다름 · 설명문이 155자 초과 · 길이를 줄일 때 문장이 중간에서 끊김
 */
import path from "node:path";
import { createJiti } from "jiti";

const ROOT = path.resolve(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url);
const { LISTED_SHOES } = await jiti.import(path.join(ROOT, "lib/shoes/data.ts"));
const { similarShoes, generationDiff, genDiffText, genSummaryText, SUCCESSOR_ONLY_BLURB } = await jiti.import(path.join(ROOT, "lib/shoes/related.ts"));
const { koNameOf, koModelOf, enNameOf } = await jiti.import(path.join(ROOT, "lib/shoes/aliases.ts"));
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

// ③ 검색 설명문 요약 — 문장을 다시 읽어 항목·숫자·방향을 generationDiff 와 맞댄다
const READ = [
  ["weight", /(?:^| )([\d,]+)g (가볍고|가벼워요|무겁고|무거워요)/, /^가/],
  ["stack", /밑창이 ([\d,]+)mm (얇고|얇아요|두껍고|두꺼워요)/, /^얇/],
  ["drop", /굽 차이는 ([\d,]+)mm (낮고|낮아요|높고|높아요)/, /^낮/],
  ["price", /(?:^| )([\d,]+)원 (싸고|싸요|비싸고|비싸요)/, /^싸/],
];
const LABEL = { weight: "무게", stack: "밑창 두께", drop: "굽 차이", price: "가격" };
function readSummary(text, prevName) {
  if (!text.startsWith(prevName)) return null;
  const body = text.slice(prevName.length);
  if (body.startsWith("보다 ")) {
    const rows = [];
    let rest = body;
    for (const [field, re, down] of READ) {
      const m = rest.match(re);
      if (!m) continue;
      rows.push(`${field}${(down.test(m[2]) ? -1 : 1) * Number(m[1].replaceAll(",", ""))}`);
      rest = rest.replace(m[0], "");
    }
    // 읽은 항목을 다 빼면 「보다 .」만 남아야 한다 — 다른 말이 섞이면 걸린다
    return /^보다\s*\.$/.test(rest) && /요\.$/.test(text) ? rows : null;
  }
  const m = body.match(/^[과와] (.+)[이가] 같아요\.$/);
  return m ? m[1].split(" · ").map((l) => `${Object.keys(LABEL).find((k) => LABEL[k] === l)}0`) : null;
}
let onlyN = 0, sumN = 0;
for (const s of LISTED_SHOES) {
  const only = SUCCESSOR_ONLY_BLURB.test(s.blurb);
  if (only) onlyN++;
  const g = generationDiff(s);
  // 설명문이 바뀌는 신발만이 아니라 이전 세대가 있는 신발 전부로 문장을 시험한다
  const ko = koNameOf(s.brand, s.model);
  const head = `${ko ? `${ko} (${enNameOf(s.brand, s.model)})` : `${s.brand} ${s.model}`}: `;
  const text = genSummaryText(s, 155 - head.length);
  if (!g?.rows.length) {
    if (text) bad.push(`${s.id}: 차이 줄이 없는데 요약이 있음 「${text}」`);
    continue;
  }
  if (!text) { bad.push(`${s.id}: 차이 줄이 있는데 요약이 없음`); continue; }
  if (only) sumN++;
  if (head.length + text.length > 155) bad.push(`${s.id}: 설명문 ${head.length + text.length}자(155 초과)`);
  const prevName = koModelOf(g.prev.brand, g.prev.model) ?? g.prev.model;
  const changed = g.rows.filter((r) => r.diff !== 0);
  const want = (changed.length ? changed : g.rows).map((r) => `${r.field}${r.diff}`);
  // 길이를 1자씩 줄여 가며 — 언제나 앞쪽 항목부터 남은 온전한 문장이거나 null
  const full = genSummaryText(s);
  for (let max = full.length; max > 0; max--) {
    const t = genSummaryText(s, max);
    if (t === null) break;
    const got = readSummary(t, prevName);
    if (t.length > max || !got?.length || got.join() !== want.slice(0, got.length).join() || (max === full.length && got.length !== want.length)) {
      bad.push(`${s.id}: 요약 「${t}」(최대 ${max}자)가 차이 ${want.join("·")} 와 다름`);
      break;
    }
  }
}
if (bad.length) {
  console.error(`신발 상세 관련 블록 오류 ${bad.length}건\n  ` + bad.slice(0, 20).join("\n  "));
  process.exit(1);
}
console.log(`신발 ${LISTED_SHOES.length}켤레 — 비슷한 신발 ${simN} · 이전 세대 차이 ${genN}(줄 ${rowN}) · 설명문 요약 ${sumN}/${onlyN} · 원장 값과 일치`);
