import { LISTED_SHOES } from "./data";
import type { Shoe } from "./types";
import { predecessorOf } from "./lineage";
import { isDiscontinued } from "./market";
import { priceKrwOf, shownPrice, thicknessOf } from "./labels";
import { isPrevGen } from "./recommend";
import { koModelOf } from "./aliases";
import { josa } from "../josa";

/**
 * 신발 상세의 「비슷한 신발」·「이전 세대와 달라진 점」 (2026-12-17)
 *
 * 왜: 서치콘솔 미색인 사유가 전부 「발견됨 — 현재 색인이 생성되지 않음」(2026-11-02 색인 22 / 미색인 227).
 *   스펙 표만 있는 신발 페이지가 서로 비슷했다(scripts/shoe-page-overlap.mjs — 12-17 측정: 가장 닮은 페이지와의 겹침 중앙값 0.502).
 *   구글 리뷰 작성 가이드의 「대안 비교 · 이전 모델과 차이」를 원장 값만으로 채운다. 새 문장·새 숫자·새 주장은 만들지 않는다.
 * 숫자는 전부 원장 값 그대로이거나 두 원장 값의 차이다. 검사: scripts/check-related.mjs(「신발관련블록」)
 */

/** 같은 계열(이전·다음 세대, 여성판)인가 — 이미 다른 상자로 이어지므로 비슷한 신발에서 뺀다 */
function sameLine(a: Shoe, b: Shoe): boolean {
  if (a.brand !== b.brand) return false;
  return a.successor === b.model || b.successor === a.model || a.variantOf === b.id || b.variantOf === a.id;
}

/**
 * 비슷한 신발 — 같은 용도가 하나 이상이고 밑창 두께 구간(얇은 편·중간·두꺼운 편)이 같은 현행 신발.
 *   · 푹신함: 둘 다 값이 있고 다르면 뺀다. 같으면 앞으로. 한쪽이라도 모르면 남기되 뒤로(원장 248켤레 중 푹신함 값이 있는 신발이 적어서다 —
 *     12-17 측정: 푹신함까지 같아야만 고르면 75켤레만 블록을 받았다). 화면에는 「같은 용도 · 같은 밑창 두께 구간」만 말하고 푹신함은 각 신발의 값만 보인다
 *   · 후보에서 뺌: 자기 자신 · 같은 계열 · 여성판 · 단종(isDiscontinued) · 이전 세대(isPrevGen) · 국내 정가 미확인 · 도로/트레일이 다름
 *   · 자기 신발의 밑창 두께 값이 없으면 블록을 만들지 않는다 — 비슷하다는 근거가 모자란다
 *   · 순서: 푹신함이 같음 → 겹치는 용도 수 → 안정성이 같음 → 카본 여부가 같음 → 무게 차이가 작음(같은 사이즈로 잰 것끼리만, 아니면 뒤) → 밑창 두께 차이(mm)가 작음 → id
 *     (12-17 화면 확인: 무게 순서가 없을 때 킨바라 16(220g대)에 358g 신발이 붙었다)
 *   · 브랜드마다 한 켤레 — 같은 브랜드만 나오지 않게. 2켤레 미만이면 블록을 만들지 않는다
 * [자리에 없어 이렇게 정함] 고르는 기준(조건·순서·3켤레). 바꾸면 check-related.mjs 단언도 같이 바꾼다
 */
export function similarShoes(s: Shoe, max = 3): Shoe[] {
  const t = thicknessOf(s.stackHeightMm);
  if (!t) return [];
  const trail = s.terrain === "trail";
  if (!trail && s.uses.length === 0) return [];
  const pool = LISTED_SHOES.filter(
    (x) =>
      x.id !== s.id &&
      !sameLine(s, x) &&
      !isDiscontinued(x.id) &&
      !isPrevGen(x) &&
      priceKrwOf(x) !== undefined &&
      (x.terrain === "trail") === trail &&
      thicknessOf(x.stackHeightMm) === t &&
      !(s.softness && x.softness && x.softness !== s.softness) &&
      (trail || x.uses.some((u) => s.uses.includes(u)))
  );
  const shared = (x: Shoe) => x.uses.filter((u) => s.uses.includes(u)).length;
  const weightGap = (x: Shoe) => (s.weightSizeMm != null && x.weightSizeMm === s.weightSizeMm ? Math.abs(x.weightG - s.weightG) : Number.MAX_SAFE_INTEGER);
  const soft = (x: Shoe) => Number(!!s.softness && x.softness === s.softness);
  pool.sort(
    (a, b) =>
      soft(b) - soft(a) ||
      shared(b) - shared(a) ||
      Number(b.stability === s.stability) - Number(a.stability === s.stability) ||
      Number(!!b.hasCarbon === !!s.hasCarbon) - Number(!!a.hasCarbon === !!s.hasCarbon) ||
      weightGap(a) - weightGap(b) ||
      Math.abs(a.stackHeightMm! - s.stackHeightMm!) - Math.abs(b.stackHeightMm! - s.stackHeightMm!) ||
      a.id.localeCompare(b.id)
  );
  const out: Shoe[] = [];
  const brands = new Set<string>();
  for (const x of pool) {
    if (brands.has(x.brand)) continue;
    brands.add(x.brand);
    out.push(x);
    if (out.length === max) break;
  }
  return out.length >= 2 ? out : [];
}

export type GenDiff = { field: "weight" | "stack" | "drop" | "price"; diff: number; unit: "g" | "mm" | "원"; sizeMm?: number };

/**
 * 이전 세대와 달라진 점 — 이 신발에서 이전 세대 값을 뺀 차이(양수 = 이 신발이 더 큼)
 *   · 무게: 둘 다 잰 사이즈가 있고 같을 때만
 *   · 밑창 두께: 둘 다 값이 있을 때만. 자동 추가 신발이 이전 세대 값을 물려받은 경우(stackFromBase)는 뺀다
 *   · 앞뒤 굽 차이: 둘 다 값이 있을 때만
 *   · 가격: 둘 다 화면 가격이 있고 둘 다 「약」이 아닐 때만(추정값끼리 빼지 않는다)
 * 한쪽이라도 없으면 그 줄을 뺀다. 차이가 0 이어도 「같아요」로 보인다(값이 둘 다 있으니 사실이다)
 */
export function generationDiff(s: Shoe): { prev: Shoe; rows: GenDiff[] } | null {
  const prev = predecessorOf(s);
  if (!prev) return null;
  const rows: GenDiff[] = [];
  if (s.weightSizeMm != null && s.weightSizeMm === prev.weightSizeMm) rows.push({ field: "weight", diff: s.weightG - prev.weightG, unit: "g", sizeMm: s.weightSizeMm });
  if (s.stackHeightMm != null && prev.stackHeightMm != null && !s.auto?.stackFromBase) rows.push({ field: "stack", diff: s.stackHeightMm - prev.stackHeightMm, unit: "mm" });
  if (s.heelDropMm != null && prev.heelDropMm != null) rows.push({ field: "drop", diff: s.heelDropMm - prev.heelDropMm, unit: "mm" });
  const a = shownPrice(s), b = shownPrice(prev);
  if (a.krw !== undefined && b.krw !== undefined && !a.estimated && !b.estimated) rows.push({ field: "price", diff: a.krw - b.krw, unit: "원" });
  return { prev, rows };
}

/** 한 줄 말 — 「무게는 이전 세대보다 12g 가벼워요(270mm 기준)」. 용어는 docs/운영/가이드_문장_규칙.md 3절 */
export function genDiffText(r: GenDiff): string {
  const n = Math.abs(r.diff).toLocaleString("ko-KR");
  const same = r.diff === 0;
  switch (r.field) {
    case "weight":
      return same ? `무게는 이전 세대와 같아요(${r.sizeMm}mm 기준)` : `무게는 이전 세대보다 ${n}g ${r.diff < 0 ? "가벼워요" : "무거워요"}(${r.sizeMm}mm 기준)`;
    case "stack":
      return same ? "밑창 두께는 이전 세대와 같아요" : `밑창 두께는 이전 세대보다 ${n}mm ${r.diff < 0 ? "얇아요" : "두꺼워요"}`;
    case "drop":
      return same ? "앞뒤 굽 차이는 이전 세대와 같아요" : `앞뒤 굽 차이는 이전 세대보다 ${n}mm ${r.diff < 0 ? "낮아요" : "높아요"}`;
    case "price":
      return same ? "가격은 이전 세대와 같아요" : `가격은 이전 세대보다 ${n}원 ${r.diff < 0 ? "싸요" : "비싸요"}`;
  }
}

/** 소개가 「○○의 후속 모델이에요.」 한 문장뿐인가 — 검색 설명문을 아래 요약으로 바꾸는 신발(app/shoes/[id]/page.tsx) */
export const SUCCESSOR_ONLY_BLURB = /^(?:(?!\. ).)+의 후속 모델이에요\.$/;

/**
 * 검색 설명문용 한 문장 — 「트라이엄프 23보다 14g 가볍고 밑창이 1mm 두꺼워요.」 (2026-12-23)
 *
 * 왜: 설명문이 「○○의 후속 모델이에요.」뿐이던 신발에, 달라진 것만 짧게 말한다(2026-12-23 hyun 님 결정).
 *   · 값은 generationDiff 의 rows 만. 같은 항목은 쓰지 않는다. 다른 항목이 없으면 「…와 무게 · 밑창 두께가 같아요.」로 값이 있는 항목만 든다
 *   · 항목 순서는 rows 순서(무게 → 밑창 두께 → 앞뒤 굽 차이 → 가격) 고정, 크기를 비교해 고르지 않는다 [자리에 없어 이렇게 정함]
 *   · max 글자를 넘으면 문장 중간에서 자르지 않고 뒤쪽 항목부터 뺀다. 한 항목도 안 들어가면 null
 * 검사: scripts/check-related.mjs
 */
export function genSummaryText(s: Shoe, max = Infinity): string | null {
  const g = generationDiff(s);
  if (!g) return null;
  const prev = koModelOf(g.prev.brand, g.prev.model) ?? g.prev.model;
  const LABEL = { weight: "무게", stack: "밑창 두께", drop: "굽 차이", price: "가격" };
  const changed = g.rows.filter((r) => r.diff !== 0);
  const part = (r: GenDiff, last: boolean) => {
    const n = Math.abs(r.diff).toLocaleString("ko-KR");
    const say = (down: [string, string], up: [string, string]) => (r.diff < 0 ? down : up)[last ? 1 : 0];
    switch (r.field) {
      case "weight":
        return `${n}g ${say(["가볍고", "가벼워요"], ["무겁고", "무거워요"])}`;
      case "stack":
        return `밑창이 ${n}mm ${say(["얇고", "얇아요"], ["두껍고", "두꺼워요"])}`;
      case "drop":
        return `굽 차이는 ${n}mm ${say(["낮고", "낮아요"], ["높고", "높아요"])}`;
      case "price":
        return `${n}원 ${say(["싸고", "싸요"], ["비싸고", "비싸요"])}`;
    }
  };
  const sentence = (rows: GenDiff[]) =>
    changed.length
      ? `${prev}보다 ${rows.map((r, i) => part(r, i === rows.length - 1)).join(" ")}.`
      : `${josa(prev, "과", "와")} ${josa(rows.map((r) => LABEL[r.field]).join(" · "), "이", "가")} 같아요.`;
  for (let rows = changed.length ? changed : g.rows; rows.length; rows = rows.slice(0, -1)) {
    const text = sentence(rows);
    if (text.length <= max) return text;
  }
  return null;
}
