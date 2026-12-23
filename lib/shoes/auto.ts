import AUTO_JSON from "./auto.json";
import AUTO_CLASS_JSON from "./auto-class.json";
import type { Shoe, ShoeUse, StabilityType, WidthOption } from "./types";
import { SPECS } from "./specs";

/**
 * 공식몰 자동 확인으로 들어온 새 신발 (2026-11-10)
 *
 * `auto.json` 은 비공개 저장소 ddaiga-pipeline 의 신발 수집기만 쓴다. 사람이 고치지 않는다 —
 * 사람이 같은 신발을 data.ts 에 넣으면 수집기가 다음 회차에 auto.json 에서 지운다.
 *
 * 들어오는 조건(수집기 README 「자동 승인 규칙」): 한국 공식몰 러닝 목록 · 이름·가격·상품 주소·사진·무게·드롭이 다 있음 ·
 * 무게 150~400g · 드롭 0~14mm · 서로 다른 날 2번 같은 값. 검사는 scripts/check-official.mjs 가 마지막으로 한다.
 *
 * 두 갈래
 *   nextGen   이미 있는 신발의 다음 세대. 쿠션·안정성·용도·폭·스택은 이전 세대 값을 **물려받고 화면에 「이전 세대 기준」이라고 적는다.**
 *             무게·드롭·가격·사진·구매처는 공식몰에서 읽은 값. 그래서 목록·상세·추천에 들어간다
 *   newFamily 아는 계열 어디에도 안 붙는 새 이름. 분류할 근거가 없으니 **추천에는 넣지 않는다.**
 *             2026-12-02 hyun 님 결정으로 목록·상세(/shoes/<id>, components/NewFamilyDetail)·신발 수에는 넣는다(11-10 결정은 「목록에만」).
 *             비교(/compare/a-vs-b)는 쿠션·안정성 칸이 비어 아직 넣지 않았다 — 빈 칸을 어떻게 보일지 정해야 한다
 *
 * 2026-12-03 hyun 님 결정
 *   · 빈 칸 허용 — 무게·드롭은 칸이 없어도 들어온다. 가격·사진은 newFamily 만 칸이 없어도 된다. 화면은 「—」·줄 빼기·사진 없음으로 보인다
 *   · KREAM 은 정보만 — kream.co.kr/products/<숫자> 상품 주소만 받고, KREAM 사진은 쓰지 않는다
 *   · 트레일 포함 — category "trail" 은 목록·상세에 「트레일」로 보이고 신발 찾기 추천에는 넣지 않는다
 *   · 새 브랜드 허용 — 브랜드 목록으로 막지 않는다(BRAND_KO 에 없으면 영문 이름 그대로)
 *   그래서 nextGen 이라도 추천에 넣을 수 없는 것(트레일 · 무게 없음 · KREAM 주소)은 다음 세대로 만들지 않고 분류 전 목록(NEW_FAMILIES)에 둔다
 *
 * 왜 이전 세대 분류를 물려받나 — 사용자 결정(2026-11-10 「먼저 파악하면 자동 승인」). 다음 세대는 보통 같은 용도·구조로 나오지만
 * 바뀌는 경우도 있다. 그래서 물려받은 값임을 숨기지 않는다(AGENTS.md 「모르면 모른다고 적는다」).
 */
export interface AutoEntry {
  kind: "nextGen" | "newFamily";
  brand: string;
  model: string;
  gender: "male" | "female" | "unisex";
  basedOn?: string;
  /** newFamily 는 없을 수 있다(2026-12-03). nextGen 은 검사기가 필수로 막는다 */
  priceKrw?: number;
  /** 공식몰 상품 주소 또는 kream.co.kr/products/<숫자> */
  url: string;
  /** newFamily 는 없을 수 있다(2026-12-03) */
  imageUrl?: string;
  /** 없을 수 있다(2026-12-03) */
  weightG?: number;
  /** 공식몰이 적은 무게 기준(「UK 8 / 270mm 기준」「남성」). 없으면 공식몰이 기준을 안 적은 것 */
  weightBasis?: string;
  /** "image" = 사양 그림(미즈노)에서 읽은 무게 */
  weightSource?: "image";
  /** 없을 수 있다(2026-12-03) */
  dropMm?: number;
  /** 없으면 road */
  category?: "road" | "trail";
  checkedAt: string;
  checkedBy: "수집기";
  /** 2026-12-17 false 면 공식몰 목록에서 안 보임 — 수집기가 항목을 지우는 대신 적는다(소프트 딜리트). 없으면 보이는 것 */
  listed?: boolean;
  listedCheckedAt?: string;
}

export const AUTO: Record<string, AutoEntry> = AUTO_JSON as unknown as Record<string, AutoEntry>;

const BRAND_KO: Record<string, string> = {
  Asics: "아식스", Saucony: "써코니", Brooks: "브룩스", Mizuno: "미즈노",
  "New Balance": "뉴발란스", On: "온", Adidas: "아디다스", Puma: "푸마", Nike: "나이키",
};

export const isTrail = (e: AutoEntry): boolean => e.category === "trail";

function isKream(url: string): boolean {
  try {
    return new URL(url).host === "kream.co.kr";
  } catch {
    return false;
  }
}

/** 값을 읽은 곳 — 화면 문구(「공식몰 정가」「공식몰에서 보기」)를 주소에 맞춘다 */
export const sourceLabel = (e: AutoEntry): "KREAM" | "공식몰" => (isKream(e.url) ? "KREAM" : "공식몰");

/** 다음 세대로 만들어 추천에 넣을 수 있나 — 로드 · 무게·가격·사진 있음 · 공식몰 주소 */
function recommendable(e: AutoEntry): boolean {
  return (
    e.kind === "nextGen" && !isTrail(e) && e.weightG !== undefined && e.priceKrw !== undefined &&
    e.imageUrl !== undefined && !isKream(e.url)
  );
}

/**
 * 분류 전 신발의 RunRepeat 분류 (2026-12-07, lib/shoes/auto-class.json — 머리말에 규칙·출처)
 *
 * 기존 신발(data.ts sourceUrl)과 같은 출처인 RunRepeat 상품 페이지 표에서 칸 값만 받았다.
 *   Pace → uses(Daily running·Tempo·Competition 만) · Arch support → stability · Widths available → widthOptions(여성판은 여성 폭 표로) ·
 *   Features 의 「Carbon plate」 → hasCarbon(있을 때만 true) · Terrain 은 Road 만
 * 칸마다 표의 값 그대로(quote)·주소·확인한 날이 있다. 못 찾은 칸은 value 가 null 이고 이유(why)가 있다.
 * 검사: scripts/check-auto-class.mjs
 */
interface ClassField<T> {
  value: T | null;
  quote?: string;
  url?: string;
  checkedAt?: string;
  why?: string;
}
export interface AutoClass {
  /** 읽을 당시 auto.json 의 model · gender. 지금 auto.json 과 다르면 classOf 가 「분류 전」으로 되돌린다 */
  model: string;
  gender: AutoEntry["gender"];
  runrepeat: { url: string; title: string; reads: string[] } | null;
  why?: string;
  /** 2026-12-08 두 번째 출처 — RunRepeat 페이지가 없는 신발만. 신발 하나에 출처는 하나 */
  runningwarehouse?: { url: string; title: string; modelNo: string; reads: string[] };
  terrain: ClassField<"road" | "trail">;
  uses: ClassField<ShoeUse[]>;
  stability: ClassField<StabilityType>;
  widthOptions: ClassField<WidthOption[]>;
  hasCarbon: ClassField<true>;
  /** 여성판이면 같은 모델 공용판 id(brooks-ghost-17-w 와 같은 방식) */
  variantOf?: string;
}
export const AUTO_CLASS: Record<string, AutoClass> = (AUTO_CLASS_JSON as unknown as { shoes: Record<string, AutoClass> }).shoes;

/**
 * 분류 전 신발 중 추천에 넣을 수 있나 — 다음 세대 규칙(recommendable)과 같은 조건(로드 · 무게·가격·사진 있음 · 공식몰 주소)
 * + RunRepeat(없으면 Running Warehouse)에서 용도·안정성·발볼이 다 확인됐고 Terrain 이 Road. 하나라도 비면 「분류 전」 그대로
 * + 읽을 당시 적어 둔 model · gender 가 지금 auto.json 과 같다. 수집기가 바꿨으면 다시 분류할 때까지 「분류 전」
 *   (발볼 Men/Women 줄을 gender 로 골랐고, 이름이 바뀌면 같은 신발인지 다시 봐야 해서)
 */
/** 분류에 쓴 출처 하나 — RunRepeat 가 있으면 RunRepeat, 없으면 Running Warehouse */
function sourceOf(c: AutoClass): { url: string; name: string } | undefined {
  if (c.runrepeat) return { url: c.runrepeat.url, name: "RunRepeat 표" };
  if (c.runningwarehouse) return { url: c.runningwarehouse.url, name: "Running Warehouse 상품 페이지" };
  return undefined;
}

function classOf(id: string, e: AutoEntry): AutoClass | undefined {
  const c = AUTO_CLASS[id];
  if (!c || recommendable(e) || isTrail(e) || isKream(e.url)) return undefined;
  if (c.model !== e.model || c.gender !== e.gender) return undefined;
  // 무게는 공식몰 값이 없으면 스펙 원장(specs.json — 판매처 표, 사이즈 기준 있음) 값
  if ((e.weightG ?? SPECS[id]?.weight?.g) === undefined || e.priceKrw === undefined || e.imageUrl === undefined) return undefined;
  if (c.terrain.value !== "road" || !sourceOf(c)) return undefined;
  // 발볼은 비어도 된다(2026-12-08) — 출처에 폭 칸이 없다는 이유(why)가 있을 때만. 화면 「—」, 추천은 넓은 발볼에만 뺀다
  if (!c.uses.value?.length || !c.stability.value) return undefined;
  if (!c.widthOptions.value?.length && !(c.widthOptions.value === null && c.widthOptions.why)) return undefined;
  return c;
}

/** 분류 전 신발 — 목록·상세·신발 수에만 보이고 추천에는 없다. newFamily + 추천에 못 넣는 nextGen (RunRepeat·Running Warehouse 로 분류된 것은 뺀다) */
export const NEW_FAMILIES: (AutoEntry & { id: string })[] = Object.entries(AUTO)
  .filter(([id, e]) => !recommendable(e) && !classOf(id, e))
  .map(([id, e]) => ({ id, ...e }))
  .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt) || a.brand.localeCompare(b.brand));

/** 사람 원장(data.ts) + 다음 세대 자동 신발. 이전 세대에 successor 가 비어 있으면 새 세대 이름을 채운다 */
export function withAutoNextGen(manual: Shoe[]): Shoe[] {
  const out = manual.map((s) => ({ ...s }));
  const byId = new Map(out.map((s) => [s.id, s]));
  const pending = Object.entries(AUTO).filter(([, e]) => recommendable(e));
  // 이전 세대가 또 자동 신발일 수 있다(15 → 16 → 17) — 기반이 먼저 만들어지도록 몇 번 돈다
  for (let pass = 0; pass < 5 && pending.length; pass++) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const [id, e] = pending[i];
      const base = e.basedOn ? byId.get(e.basedOn) : undefined;
      if (!base) continue;
      pending.splice(i, 1);
      if (byId.has(id)) continue;
      // 2026-11-24: 스펙 원장(specs.json)에 이 세대 값이 있으면 그것을 쓴다. 없으면 무게·굽 차이는 공식몰 값,
      //   밑창 두께는 이전 세대 값(화면에 「이전 세대 기준」), 푹신함은 물려받지 않는다(재지 않은 값이라)
      // 아래 `!` 는 recommendable() 이 무게·가격·사진이 있는 것만 넘겨서다
      const sp = SPECS[id];
      const stackFromBase = !sp?.stack;
      const shoe: Shoe = {
        ...base,
        id,
        model: e.model,
        imageUrl: e.imageUrl!,
        colorways: [],
        heelDropMm: sp?.drop?.mm ?? e.dropMm,
        stackHeightMm: sp?.stack?.mm ?? base.stackHeightMm,
        weightG: sp?.weight?.g ?? e.weightG!, // classOf 가 둘 중 하나는 있는 것만 넘긴다
        weightSizeMm: sp?.weight ? (sp.weight.sizeMm ?? undefined) : undefined,
        softness: sp?.softness?.label ?? undefined,
        priceKrw: e.priceKrw!,
        krAvailability: "kr_official",
        buyLinks: [{ label: `${BRAND_KO[e.brand] ?? e.brand} 공식몰`, url: e.url, isOfficial: true }],
        sourceUrl: e.url,
        blurb: `${base.model}의 다음 세대예요. 안정성·용도·발볼${stackFromBase ? "·밑창 두께" : ""}는 이전 세대 기준이에요.`,
        scienceBasis: `이 세대는 아직 따로 분류하지 않았어요. 이전 세대(${base.model}) 기준을 따랐어요.`,
        youtubeReviews: [],
        successor: undefined,
        auto: { basedOn: base.id, basedOnModel: base.model, checkedAt: e.checkedAt, stackFromBase },
      };
      if (!base.successor) base.successor = e.model;
      out.push(shoe);
      byId.set(id, shoe);
    }
  }
  // 2026-12-07: RunRepeat 로 분류된 새 신발(classOf). 다음 세대와 같은 틀 — 무게·굽 차이·가격·사진·구매처는 공식몰 값,
  //   용도·안정성·발볼(+ 카본 플레이트)은 RunRepeat 표 값. 푹신함·밑창 두께는 스펙 원장(specs.json)에 있을 때만
  // 2026-12-08: RunRepeat 에 없는 신발은 Running Warehouse 상품 페이지 값(출처 하나). 공식몰 무게가 없으면 스펙 원장 무게
  for (const [id, e] of Object.entries(AUTO)) {
    const c = classOf(id, e);
    if (!c || byId.has(id)) continue;
    const sp = SPECS[id];
    const src = sourceOf(c)!;
    // 여성판은 같은 모델 공용판이 목록에 있을 때만 잇는다(없으면 단독 — auto.json 의 gender 를 따른다)
    const variantOf = c.variantOf && byId.has(c.variantOf) ? c.variantOf : undefined;
    const shoe: Shoe = {
      id,
      brand: e.brand,
      model: e.model,
      imageUrl: e.imageUrl!,
      colorways: [],
      widthOptions: c.widthOptions.value ?? [],
      ...(c.widthOptions.value === null ? { widthUnknown: true as const } : {}),
      heelDropMm: sp?.drop?.mm ?? e.dropMm,
      stackHeightMm: sp?.stack?.mm ?? undefined,
      weightG: sp?.weight?.g ?? e.weightG!, // classOf 가 둘 중 하나는 있는 것만 넘긴다
      weightSizeMm: sp?.weight ? (sp.weight.sizeMm ?? undefined) : undefined,
      softness: sp?.softness?.label ?? undefined,
      // 정가는 수집기가 공식몰에서 읽은 날 — 화면이 「공식 정가 · 날짜 확인」으로 쓴다(USD 추산 문구는 안 쓴다)
      priceCheckedAt: e.checkedAt,
      // 달러 정가는 읽지 않았다. priceCheckedAt 이 있으면 화면에 쓰이지 않는다(app/shoe-finder/page.tsx)
      priceUsd: Number.NaN,
      priceKrw: e.priceKrw!,
      krAvailability: "kr_official",
      buyLinks: [{ label: `${BRAND_KO[e.brand] ?? e.brand} 공식몰`, url: e.url, isOfficial: true }],
      gender: e.gender,
      sourceUrl: src.url,
      stability: c.stability.value!,
      uses: c.uses.value!,
      ...(c.hasCarbon.value === true ? { hasCarbon: true } : {}),
      // 2026-12-08 hyun 님 「RunRepeat 문구는 넣을 필요 없다」 — 화면에 출처 이름을 쓰지 않는다(출처는 auto-class.json · specs.json 에만).
      //   설계 특징 칸은 비워 둔다(빈 문자열이면 상세·추천 화면이 칸을 그리지 않는다)
      blurb: "공식몰에서 자동으로 확인한 새 모델이에요.",
      scienceBasis: "",
      youtubeReviews: [],
      // genderFit 은 붙이지 않는다 — RunRepeat 표에 여성 전용 라스트 여부가 없다. 같은 모델의 여성판이라는 것만 잇는다
      ...(variantOf ? { variantOf } : {}),
    };
    out.push(shoe);
    byId.set(id, shoe);
  }
  return out;
}
