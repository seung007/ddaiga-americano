import type { Shoe, ShoeUse, Softness, StabilityType, WidthOption } from "./types";
import VERIFIED from "./verified.json";
import { officialOf, type OfficialCheck } from "./official";
import { marketOf, type MarketEntry } from "./market";

/** 러닝화 화면 공용 라벨 — `/shoes` 목록·상세가 같이 쓴다 (2026-09-16) */
export const USE_KO: Record<ShoeUse, string> = { daily: "데일리", long: "장거리", tempo: "템포", racing: "레이싱" };
export const STABILITY_KO: Record<StabilityType, string> = { neutral: "중립", stability: "안정화", motion_control: "모션컨트롤" };

/** 값을 못 찾은 칸 (2026-11-24) — 화면에는 설명 없이 「—」만 */
export const NONE = "—";

/**
 * ── 신발 스펙 말 — 화면 전체가 여기서만 가져간다 (2026-11-24 hyun 님 확정) ──────────────
 * 쓰는 말: 밑창 두께 · 푹신함 · 앞뒤 굽 차이 · 무게. 용어 통일표: docs/운영/가이드_문장_규칙.md 3절
 *
 * 밑창 두께 구간 — 35mm 이하 얇은 편 / 36~40mm 중간 / 41mm 이상 두꺼운 편
 *   35: RunRepeat 이 잰 신발 전체의 평균 뒤꿈치 두께 35.6mm(2026-11-24 확인, runrepeat.com 신발 페이지 「Heel stack … 35.6 mm」)
 *   40: 세계육상연맹 도로 경기 신발 규정 「The sole must be no thicker than 40mm」(2020-01-31,
 *       https://worldathletics.org/news/press-release/modified-rules-shoes)
 * 푹신함 — RunRepeat 의 Soft · Balanced · Firm 그대로(lib/shoes/specs.ts)
 */
export type Thickness = "thin" | "mid" | "thick";
export const THICK_KO: Record<Thickness, string> = { thin: "얇은 편", mid: "중간", thick: "두꺼운 편" };
export const SOFT_KO: Record<Softness, string> = { soft: "푹신한 편", balanced: "중간", firm: "단단한 편" };
export const THICK_ORDER: Thickness[] = ["thin", "mid", "thick"];
export const SOFT_ORDER: Softness[] = ["soft", "balanced", "firm"];

export function thicknessOf(mm?: number): Thickness | undefined {
  if (mm == null) return undefined;
  if (mm <= 35) return "thin";
  if (mm <= 40) return "mid";
  return "thick";
}

/**
 * 한 줄 문장 — 「밑창 두께는 ○○, 눌렀을 때는 △△이에요.」 둘 다 중간이면 「…, 눌렀을 때도 중간이에요.」
 * 푹신함을 모르면 「밑창 두께는 ○○이에요.」 두께도 모르면 null
 */
export function feelText(s: { stackHeightMm?: number; softness?: Softness }): string | null {
  const t = thicknessOf(s.stackHeightMm);
  if (!t) return null;
  if (!s.softness) return `밑창 두께는 ${THICK_KO[t]}이에요.`;
  if (t === "mid" && s.softness === "balanced") return "밑창 두께는 중간, 눌렀을 때도 중간이에요.";
  return `밑창 두께는 ${THICK_KO[t]}, 눌렀을 때는 ${SOFT_KO[s.softness]}이에요.`;
}

/**
 * 등록 신발 전체 중 위치 — 상세 화면 스펙 막대와 틀 문장(scripts/shoe-blurb.mjs)이 같이 쓴다 (2026-12-15)
 * 이 값보다 작은 신발이 33% 이하면 low 쪽, 67% 이상이면 high 쪽, 사이면 "mid". 견줄 값이 10개 미만이면 null.
 * 0 은 빈 값이 아니다 — 앞뒤 굽 차이 0mm 신발이 있다. 빈 값은 부르는 쪽에서 뺀다
 */
export function positionOf(value: number, all: number[]): { side: "low" | "mid" | "high"; n: number; min: number; max: number } | null {
  const xs = all.filter((v) => Number.isFinite(v) && v >= 0);
  if (xs.length < 10) return null;
  const pct = Math.round((xs.filter((v) => v < value).length / xs.length) * 100);
  return { side: pct <= 33 ? "low" : pct >= 67 ? "high" : "mid", n: xs.length, min: Math.min(...xs), max: Math.max(...xs) };
}

/** 밑창 두께 — 「38mm」, 없으면 「—」 */
export function stackText(s: { stackHeightMm?: number }): string {
  return s.stackHeightMm != null ? `${s.stackHeightMm}mm` : NONE;
}

/** 앞뒤 굽 차이 — 「8mm」, 없으면 「—」 */
export function dropText(s: { heelDropMm?: number }): string {
  return s.heelDropMm != null ? `${s.heelDropMm}mm` : NONE;
}

/** 무게 — 「275g · 270mm」. 사이즈를 모르면 「275g」 */
export function weightText(s: { weightG: number; weightSizeMm?: number }): string {
  return s.weightSizeMm != null ? `${s.weightG}g · ${s.weightSizeMm}mm` : `${s.weightG}g`;
}

/** 무게를 서로 비교해도 되나 — 같은 사이즈(mm)로 잰 값끼리만 */
export function sameWeightBasis(a: { weightSizeMm?: number }, b: { weightSizeMm?: number }): boolean {
  return a.weightSizeMm != null && a.weightSizeMm === b.weightSizeMm;
}

/**
 * ── 발볼 폭 — 기호의 뜻은 성별로 다르다. 판정과 말은 여기 한 곳 (2026-12-23) ──────────────
 *   남성 · 공용: B 좁음 · D 보통 · 2E 넓음 · 4E 아주 넓음 / 여성: (2A 좁음) · B 보통 · D 넓음 · 2E 아주 넓음
 *   근거: 브룩스 https://support.brooksrunning.com/hc/en-us/articles/360016013931-How-do-I-know-which-width-to-choose
 *         아식스 https://www.asics.com/my/en-my/shoe-width-guide
 * 전에는 여성판도 2E·4E 만 넓은 폭으로 봐서, D 폭이 있는 여성판에 「넓은 폭이 없어요」라고 답했다.
 * 2A 는 widthOptions 에 칸이 없다(WidthOption). 여성 4E 는 두 표에 없는 값이라 가장 넓은 단계로만 읽는다.
 */
type WidthShoe = Pick<Shoe, "widthOptions" | "gender">;
const WIDTH_LEVEL: Record<"men" | "women", Record<WidthOption, number>> = {
  men: { B: 0, D: 1, "2E": 2, "4E": 3 },
  women: { B: 1, D: 2, "2E": 3, "4E": 3 },
};
const WIDTH_NOUN = ["좁음", "보통", "넓음", "아주 넓음"];
const WIDTH_ADVERB = ["좁게", "보통", "넓게", "아주 넓게"];

/** 0 좁음 · 1 보통 · 2 넓음 · 3 아주 넓음 */
export function widthLevel(s: Pick<Shoe, "gender">, w: WidthOption): number {
  return WIDTH_LEVEL[s.gender === "female" ? "women" : "men"][w];
}
/** 넓은 폭(남성 2E·4E, 여성 D·2E)만 */
export function wideWidths(s: WidthShoe): WidthOption[] {
  return s.widthOptions.filter((w) => widthLevel(s, w) >= 2);
}
/** 넓은 발볼 옵션이 있나 */
export function hasWide(s: WidthShoe): boolean {
  return wideWidths(s).length > 0;
}
/** 고를 수 있는 폭을 좁은 쪽부터 말로 — adverb 「보통·넓게」(카드 태그) / noun 「보통·넓음」(비교표). `only` 로 일부만 */
export function widthWords(s: WidthShoe, form: "adverb" | "noun" = "adverb", only: WidthOption[] = s.widthOptions): string[] {
  const levels = [...new Set(only.map((w) => widthLevel(s, w)))].sort((a, b) => a - b);
  return levels.map((l) => (form === "noun" ? WIDTH_NOUN : WIDTH_ADVERB)[l]);
}
/** 기호 옆에 붙이는 뜻 한 줄 */
export function widthHelp(s: Pick<Shoe, "gender">): string {
  return s.gender === "female" ? "B 보통 · D 넓음 · 2E 아주 넓음" : "D 보통 · 2E 넓음 · 4E 아주 넓음";
}

/** 스펙을 사람이 마지막으로 확인한 날. 원장은 `verified.json` */
export function verifiedAt(id: string): string | null {
  return (VERIFIED as Record<string, string>)[id] ?? null;
}

export function won(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}

/**
 * 가격 앞에 「약」을 붙일 값인가 — 확인 날짜가 없거나(달러 추산), 미국 정가 환산값이거나, 판매처 가격일 때.
 * 2026-12-16 hyun 님: 화면에는 출처·날짜 없이 숫자만, 추정값만 「약」. 화면마다 이 함수 하나로 가른다
 */
export function isEstimatedPrice(s: Pick<Shoe, "priceCheckedAt" | "priceConvertedFromUsd" | "priceFromSeller">): boolean {
  return !s.priceCheckedAt || s.priceConvertedFromUsd !== undefined || s.priceFromSeller === true;
}

/** 국내 정가를 모르는 신발(priceKrw 비어 있음, 2026-12-14)의 가격 자리 말. 화면마다 같은 말을 쓴다 */
export const KRW_UNKNOWN = "국내 정가 미확인";

/** 가격 자리 — 값이 있으면 「159,000원」, 없으면 「국내 정가 미확인」 */
export function wonOr(n: number | undefined): string {
  return n === undefined ? KRW_UNKNOWN : won(n);
}

type PriceShoe = Pick<Shoe, "id" | "priceKrw" | "priceCheckedAt" | "priceConvertedFromUsd" | "priceFromSeller"> & { auto?: unknown };

/**
 * 화면에 보일 가격 — 모든 화면이 이 함수 하나로 고른다 (2026-12-16 hyun 님: 화면 간 가격 표시 통일)
 *   ① 공식몰 자동 확인 값(official.json listed && priceKrw) → 숫자만
 *   ② 공식몰 자동 추가 신발(auto) → 숫자만(값 자체가 공식몰에서 읽은 것)
 *   ③ 원장 값 → 추정이면(isEstimatedPrice) 「약」
 *   ④ 없음 → 「국내 정가 미확인」
 * 왜: 신발 찾기 카드는 ②·③만 봐서, 공식몰 확인값이 있는 59켤레가 카드에는 「약」, 상세에는 숫자만으로 달랐다(12-16 측정).
 *
 * 2026-12-16 판매처 파일(market.json, 수집기가 씀)을 끼웠다. 순서:
 *   ① 공식몰 자동 확인 값 → ② 판매처가 적은 정가(market.listPriceKrw, 숫자만) → ③ 원장 값(추정이면 「약」)
 *   → ④ 판매처 판매가(market.salePriceKrw, 「약」) → ⑤ 「국내 정가 미확인」
 *   추천 순위·예산 거르기·목록 가격 정렬도 이 값을 쓴다(priceKrwOf) — 화면 값과 계산 값이 어긋나지 않게(12-16 4켤레 사례).
 *   market.json 이 비어 있으면 전과 같은 값이다(12-16 측정: 257켤레 모두 이 값 = 원장 priceKrw).
 */
export function shownPrice(s: PriceShoe): { krw: number | undefined; estimated: boolean } {
  return pickPrice(s, officialOf(s.id), marketOf(s.id));
}

/** shownPrice 의 순서 그 자체 — 파일을 읽지 않는 순수 함수라 검사기(check-engine 10)가 시험 값으로 돌린다 */
export function pickPrice(
  s: PriceShoe,
  o: Pick<OfficialCheck, "listed" | "priceKrw"> | null,
  m: Pick<MarketEntry, "listPriceKrw" | "salePriceKrw"> | null
): { krw: number | undefined; estimated: boolean } {
  if (o?.listed && o.priceKrw) return { krw: o.priceKrw, estimated: false };
  if (m?.listPriceKrw) return { krw: m.listPriceKrw, estimated: false };
  if (s.priceKrw !== undefined) {
    if (s.auto) return { krw: s.priceKrw, estimated: false };
    return { krw: s.priceKrw, estimated: isEstimatedPrice(s) };
  }
  if (m?.salePriceKrw) return { krw: m.salePriceKrw, estimated: true };
  return { krw: undefined, estimated: false };
}

/** 계산에 쓰는 가격 — 화면에 보이는 숫자와 같은 값(shownPrice). 추천·예산·목록 정렬이 쓴다 */
export function priceKrwOf(s: PriceShoe): number | undefined {
  return shownPrice(s).krw;
}

/** 신발 가격 자리 — 「159,000원」 · 추정값은 「약 159,000원」 · 없으면 「국내 정가 미확인」(shownPrice 규칙) */
export function priceText(s: PriceShoe): string {
  const p = shownPrice(s);
  return p.krw === undefined ? KRW_UNKNOWN : `${p.estimated ? "약 " : ""}${won(p.krw)}`;
}

/** 가격순 비교 — 정가를 모르는 신발은 오름차순·내림차순 모두 맨 뒤 */
export function byShownPrice(dir: 1 | -1) {
  const cmp = byPrice(dir);
  return (a: PriceShoe, b: PriceShoe): number => cmp({ priceKrw: priceKrwOf(a) }, { priceKrw: priceKrwOf(b) });
}

export function byPrice(dir: 1 | -1) {
  return (a: { priceKrw?: number }, b: { priceKrw?: number }): number => {
    if (a.priceKrw === undefined || b.priceKrw === undefined) return (a.priceKrw === undefined ? 1 : 0) - (b.priceKrw === undefined ? 1 : 0);
    return dir * (a.priceKrw - b.priceKrw);
  };
}
