import AUTO_JSON from "./auto.json";
import type { Shoe } from "./types";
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

/** 분류 전 신발 — 목록·상세·신발 수에만 보이고 추천에는 없다. newFamily + 추천에 못 넣는 nextGen */
export const NEW_FAMILIES: (AutoEntry & { id: string })[] = Object.entries(AUTO)
  .filter(([, e]) => !recommendable(e))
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
        weightG: sp?.weight?.g ?? e.weightG!,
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
  return out;
}
