/**
 * 러닝화 추천 도메인 타입
 *
 * 체형 8분류 기준:
 *   키 3단계(소형 ≤163 / 중형 164-177 / 대형 178+) × 체중 2-3단계
 *   → 각 분류마다 최적 신발이 다르게 설계됨
 */

/** 발볼 폭 기호 — 출처에 적힌 그대로. 뜻(보통·넓음)은 성별로 다르다: labels.ts widthLevel */
export type WidthOption = "B" | "D" | "2E" | "4E";
export type FootWidth = "narrow" | "normal" | "wide";
export type FootType = "flat" | "neutral" | "high_arch";
export type StabilityType = "neutral" | "stability" | "motion_control";
export type ShoeUse = "daily" | "long" | "tempo" | "racing";

/**
 * 체형 8분류
 * small  = 키 ≤163cm
 * mid    = 키 164-177cm
 * tall   = 키 178+cm
 * light  = 체중 ≤55kg (small) / ≤60kg (mid) / ≤70kg (tall)
 * mid_w  = 체중 56-75kg (small) / 61-80kg (mid) / 71-85kg (tall)
 * heavy  = 체중 76+kg (small) / 81+kg (mid·tall)
 */
export type BodyType =
  | "small_light"
  | "small_mid"
  | "small_heavy"
  | "mid_light"
  | "mid_mid"
  | "mid_heavy"
  | "tall_mid"
  | "tall_heavy";

export function getBodyType(heightCm: number, weightKg: number): BodyType {
  if (heightCm <= 163) {
    if (weightKg <= 55) return "small_light";
    if (weightKg <= 75) return "small_mid";
    return "small_heavy";
  }
  if (heightCm >= 178) {
    if (weightKg <= 85) return "tall_mid";
    return "tall_heavy";
  }
  if (weightKg <= 60) return "mid_light";
  if (weightKg <= 80) return "mid_mid";
  return "mid_heavy";
}

export const BODY_TYPE_LABEL: Record<BodyType, string> = {
  small_light: "키 163cm 이하, 55kg 이하",
  small_mid:   "키 163cm 이하, 56–75kg",
  small_heavy: "키 163cm 이하, 76kg 이상",
  mid_light:   "키 164–177cm, 60kg 이하",
  mid_mid:     "키 164–177cm, 61–80kg",
  mid_heavy:   "키 164–177cm, 81kg 이상",
  tall_mid:    "키 178cm 이상, 85kg 이하",
  tall_heavy:  "키 178cm 이상, 86kg 이상",
};

/**
 * 푹신함 — 밑창을 눌렀을 때 들어가는 정도(2026-11-24). RunRepeat 이 경도계로 재고 붙인 Soft·Balanced·Firm 을 그대로 쓴다.
 * 값·단위·출처는 lib/shoes/specs.json. 화면 말은 lib/shoes/labels.ts SOFT_KO
 */
export type Softness = "soft" | "balanced" | "firm";

/**
 * 성별 라스트(골격) 설계
 * Wunderlich & Cavanagh (2001, MSSE 33(4):605-611):
 *   "여성 발은 남성 발의 축소판이 아니다(should not be simply scaled-down versions)."
 *   같은 발 길이 기준 여성은 뒤꿈치가 좁고, 발등·볼 둘레가 작으며 아치가 높다.
 *
 * unisex      = 남녀 공용 라스트 (대부분 모델)
 * womens_last = 여성 전용 라스트 (좁은 힐 + 낮은 발등 볼륨 + 다른 폼 경도)
 * mens_last   = 남성 기준 라스트 (여성에겐 힐이 헐렁할 수 있음)
 */
export type GenderFit = "unisex" | "womens_last" | "mens_last";

export const GENDER_FIT_LABEL: Record<GenderFit, string> = {
  unisex: "남녀 공용 틀",
  womens_last: "여성용 틀",
  mens_last: "남성 기준 틀",
};

/** 앞볼(전족부) 핏 — 한국인 발(넓은 앞볼) 매칭용 */
export type ForefootFit = "narrow" | "standard" | "wide";

/** 발등(인스텝) 볼륨 — 한국인 발(높은 발등) 매칭용 */
export type InstepVolume = "low" | "standard" | "high";

/** 한국 구매 가능 여부 */
export type KrAvailability =
  | "kr_official"
  | "kr_parallel"
  | "direct_import";

export const KR_AVAILABILITY_LABEL: Record<KrAvailability, string> = {
  kr_official:   "🇰🇷 국내 공식 판매",
  kr_parallel:   "🛒 국내 병행수입 구매 가능",
  direct_import: "✈️ 해외 직구 권장",
};

export interface BuyLink {
  label: string;
  url: string;
  isOfficial: boolean;
}

export interface Shoe {
  id: string;
  brand: string;
  model: string;
  imageUrl: string;
  colorways: string[];
  widthOptions: WidthOption[];
  /**
   * 발볼 폭을 출처에서 확인하지 못함(2026-12-08) — widthOptions 는 빈 배열. 자동 분류 신발 중 Running Warehouse 유니섹스
   * 페이지처럼 폭 칸이 없는 경우. 추천기는 보통·좁은 발볼에는 넣고(폭 점수 0) 넓은 발볼에는 빼며, 화면에는 「—」
   */
  widthUnknown?: true;
  /**
   * ── 스펙 4칸 (2026-11-24 한 기준으로) ─────────────────────────────
   * 값은 lib/shoes/specs.json 에만 있고 lib/shoes/specs.ts withSpecs() 가 채운다. data.ts 에 적지 않는다.
   * 출처 순서: 브랜드 공식 페이지 → RunRepeat 실측 → 공식 판매처. 칸마다 원문·주소·확인한 날이 specs.json 에 있다.
   * 못 찾은 칸은 비어 있다(화면은 「—」).
   */
  /** 앞뒤 굽 차이(mm, 정수) */
  heelDropMm?: number;
  /** 뒤꿈치 밑창 두께(mm, 정수로 반올림 — 원문 소수는 출처에) */
  stackHeightMm?: number;
  /** 무게(g) — 브랜드 기준 값 */
  weightG: number;
  /** 무게를 잰 사이즈(mm). 출처가 사이즈를 적지 않았으면 비어 있다 */
  weightSizeMm?: number;
  /** 푹신함 — 출처가 없으면 비어 있다(화면은 두께 문장만) */
  softness?: Softness;
  /** 한국 정가(priceKrw)를 브랜드 공식 판매처에서 직접 읽은 날(2026-11-23). 있으면 화면이 「추산」 대신 「공식 정가 · 날짜 확인」이라고 쓴다 */
  priceCheckedAt?: string;
  /**
   * 한국 가격을 공식몰 밖에서 읽었으면 그곳 이름(예: "KREAM 발매가") — 2026-12-15. 원장 기록용이다.
   * 화면에는 출처·날짜를 쓰지 않는다(2026-12-16 hyun 님). 이전 세대는 공식몰에서 내려가 공식 정가를 읽을 수 없어서 생긴 칸이다.
   * 받는 값과 채택 조건은 docs/운영/출처_규칙.md 「공식몰 밖 출처 사다리」. 할인가·시세·환율 환산은 넣지 않는다
   */
  priceSource?: string;
  /** priceKrw 를 읽은 상품 페이지 주소 — 2026-12-23. 다음에 그 주소만 다시 읽으려고 남긴다(원장 기록용, 화면에는 쓰지 않는다) */
  priceSourceUrl?: string;
  /**
   * priceKrw 가 국내 발매가가 아니라 priceSource 가 미국 정가를 환율로 바꿔 적은 값일 때, 그 미국 정가(달러) — 2026-12-16 hyun 님.
   * 화면은 「약 N원」만 쓴다 — 출처·날짜는 원장에만(2026-12-16 hyun 님).
   * 우리가 환율을 곱해 만든 값은 넣지 않는다 — 읽은 곳이 적은 환산값만. 출처_규칙.md 7절
   */
  priceConvertedFromUsd?: number;
  /**
   * priceKrw 가 발매가가 아니라 판매처에서 지금 살 수 있는 값(KREAM 즉시구매가 등)일 때 true — 2026-12-16 hyun 님
   * 「공식 가격이 없거나 애매하면 살 수 있는 곳 가격」. 화면은 「약 N원」만. 읽은 곳·날짜·거래 수는 원장 주석에만. 출처_규칙.md 7절
   */
  priceFromSeller?: true;
  priceUsd: number;
  /**
   * 한국 정가(원). 비어 있으면 「국내 정가 미확인」(2026-12-14) — 화면은 가격 자리에 그 말을 쓰고, 가격 필터·가격순에서는
   * 맨 뒤로, 추천 후보(isRecommendable)에서는 뺀다. 값이 들어오면 따로 켜는 것 없이 후보가 된다(플래그가 아니라 값의 유무로).
   * 지어내거나 미국 가격을 환율로 바꿔 채우지 않는다 — 정가는 hyun 님이 넣거나, 국내 공식몰 상품 페이지에서 정상가를 직접 읽어
   * 넣는다(2026-12-15 hyun 님 요청 — 그때는 priceCheckedAt 과 공식몰 상품 링크를 같이 채운다). 할인가·리셀가는 쓰지 않는다
   */
  priceKrw?: number;
  /**
   * 지형(2026-12-15). 비어 있으면 도로 신발. "trail" 은 판매처 Surface 가 트레일·그래블인 신발 —
   * 목록·상세에 「트레일」로 보이고 신발 찾기 추천에서는 뺀다(isRecommendable). 추천기는 도로 달리기 기준이라서다.
   * 자동 확인 신발(lib/shoes/auto.ts category "trail")과 같은 처리
   */
  terrain?: "trail";
  /** 국내 구매 경로. 확인 못 했으면 비운다(2026-12-14 — 국내 정가 미확인 신발). 화면은 「—」 */
  krAvailability?: KrAvailability;
  buyLinks: BuyLink[];
  /** 성별 — male·female·unisex. 성별 선택 시 해당 성별 신발만 표시 */
  gender: "male" | "female" | "unisex";
  sourceUrl: string;
  stability: StabilityType;
  /**
   * ── 판단 필드 4개 (2026-09-21 부터 선택) ──────────────────────────
   *
   * ⚠️ **스펙이 아니라 우리 판단이다.** 브랜드는 무게·드롭·스택·폭 옵션은 공개하지만
   * "이 신발은 평발에 맞는다" · "체중 60~80kg 용" 은 어디에도 공개하지 않는다.
   *
   * 왜 선택으로 바꿨나 — 러닝화를 52 → 100+ 로 늘리기로 했는데, 늘리는 방법이 둘뿐이었다.
   *   ① 공개 스펙만 확인하고 판단 필드는 **그럴듯하게 채운다** → 추천 결과가 근거 없이 바뀐다.
   *      이 사이트가 파는 유일한 것이 "광고 아닌 근거 기반"인데 그 근거를 지어내는 셈이다
   *   ② 판단 필드를 **비운 채로** 목록·비교·상세에만 올리고, **추천에서는 빼 둔다**
   *
   * ②를 골랐다. 비어 있으면 `isRecommendable()` 이 false 를 내고 추천 후보에서 빠진다.
   * ⚠️ 2026-11-10 바뀜: 체중·키·체형은 점수에 안 쓰므로 후보 조건에서 뺐고, footTypes 가 비면 안정성 구조에서 정한다
   *   (아래 footTypesFromStability). 그래서 지금은 106종 전부 추천 후보다.
   * **플래그가 아니라 값의 유무로 판정한다** — 플래그는 켜는 걸 잊고, 잊으면 조용히 섞인다.
   *
   * 기존 52종은 값이 다 있으므로 동작이 달라지지 않는다.
   * 새로 넣는 신발에 이 4개를 채우려면 **채운 근거를 같이 남길 것.**
   */
  footTypes?: FootType[];
  weightRangeKg?: [number, number];
  heightRangeCm?: [number, number];
  primaryBodyTypes?: BodyType[];
  uses: ShoeUse[];
  /**
   * 카본 플레이트 여부 — 추천 점수에는 쓰지 않는다(recommend.ts 7번: 입문자 카본화 −12 는 2026-11-23 0점으로 뺐다).
   * 등급 묶음(tiers.ts) · FAQ(faq.ts) · 브랜드 글(brands.ts)이 읽는다. 자동 분류(auto-class.json)는 RunRepeat Features 에
   * 「Carbon plate」가 있을 때만 true 로 적고, 없으면 비워 둔다
   */
  hasCarbon?: boolean;
  blurb: string;
  scienceBasis: string;
  youtubeReviews: { label: string; url: string }[];

  // ── 성별·한국 발 매칭 필드 (선택) ─────────────────────────────
  /**
   * 같은 모델의 남녀 공용판 id — 이 신발이 그 모델의 **여성판**일 때만 적는다 (2026-11-23).
   * 목록에는 공용판 한 카드만 보이고, 추천은 여성을 고른 사람에게 이 여성판을 보여 준다(recommend.ts isGenderEligible).
   * 상세 주소(/shoes/<여성판 id>)는 그대로 열린다.
   */
  variantOf?: string;
  /** 성별 라스트 설계. 미지정 시 unisex로 간주 */
  genderFit?: GenderFit;
  /** 여성 버전에서 제공되는 폭 옵션 (예: Brooks는 여성 B·D·2E 제공) */
  womensWidths?: WidthOption[];
  /** 앞볼 핏 — 한국인 넓은 앞볼 매칭. 미지정 시 폭 옵션으로 추론 */
  forefootFit?: ForefootFit;
  /** 발등 볼륨 — 한국인 높은 발등 매칭 */
  instepVolume?: InstepVolume;
  /** 성별/라스트 관련 추가 근거 설명 (상세 카드에 노출) */
  genderNote?: string;

  /**
   * 후속 모델이 출시된 경우 그 이름 (예: "Ghost 18").
   *
   * DB를 즉시 최신 모델로 갈아엎는 대신, 구형임을 사용자에게 알리는 쪽을 택했다.
   * 후속작이 나왔다고 이 신발이 나쁜 건 아니고 오히려 재고 할인이 붙지만,
   * 그 사실을 숨기면 "논문 기반 중립 추천"이라는 이 사이트의 유일한 주장이 무너진다.
   * 값이 있으면 추천 결과 카드에 안내가 노출된다.
   */
  successor?: string;

  /**
   * 공식몰 자동 확인으로 들어온 다음 세대 신발(lib/shoes/auto.ts). 사람 원장(data.ts)의 신발에는 없다.
   * 있으면 화면에 「이전 세대 기준」 분류임을 알린다.
   */
  auto?: { basedOn: string; basedOnModel: string; checkedAt: string; stackFromBase: boolean };
}

/**
 * 판단 필드 4개가 다 찬 신발. 추천 로직은 이것만 본다.
 *
 * 하나라도 비어 있으면 `/shoes` 목록·상세·비교에는 나오지만 **추천 결과에는 안 나온다.**
 * 스펙만 확인한 신발을 "당신에게 맞습니다"라고 말하지 않기 위한 장치다.
 */
export type RecommendableShoe = Shoe & Required<Pick<Shoe, "footTypes" | "priceKrw">>;

/**
 * 2026-11-10 — 추천 후보를 52 → 106종으로 (운영자 결정: 「안 하면 106종으로 늘린 이유가 없다」).
 *
 * 왜 바꿨나
 *   · 위 판단 필드 4개 중 **점수에 쓰이는 것은 footTypes 하나뿐**이다. 체중·키 범위·체형은 v4(2026-10-06)에서
 *     순위에서 뺐다(recommend.ts 머리말). 그런데 이 넷이 다 있어야 후보가 되는 조건은 그대로 남아,
 *     노바블라스트 6·고스트 18·GT-2000 15 같은 현행 모델 54종이 추천에서 빠지고 구형(고스트 17 등)이 추천됐다.
 *   · 기존 52종의 footTypes 는 거의 전부 **안정성 구조(공개 스펙)에서 그대로 나온다** — 2026-11-10 집계:
 *     중립 → 보통·높은 아치 38종, 안정화 → 평발·보통 11종, 예외 3종(사람이 따로 정한 값, 그대로 둔다).
 *     그래서 비어 있는 신발은 같은 규칙으로 정한다. 지어낸 판단이 아니라 이미 쓰던 규칙을 적용하는 것이다.
 *   · 화면에는 「사이트 분류(안정성 구조로 정함)」로 밝힌다. 발 모양별 신발 처방은 연구가 갈린다(recommend.ts 3·Richards 2009).
 * 사람이 footTypes 를 적은 신발은 그 값을 쓴다(덮어쓰지 않는다).
 */
export function footTypesFromStability(st: StabilityType): FootType[] {
  if (st === "motion_control") return ["flat"];
  if (st === "stability") return ["flat", "neutral"];
  return ["neutral", "high_arch"];
}

/** footTypes 를 사람이 적지 않았으면 안정성 구조에서 정한 값을 채운 신발. derivedFootTypes 로 구분한다 */
export function withFootTypes(shoe: Shoe): Shoe & Required<Pick<Shoe, "footTypes">> & { derivedFootTypes: boolean } {
  const has = Array.isArray(shoe.footTypes) && shoe.footTypes.length > 0;
  return { ...shoe, footTypes: has ? shoe.footTypes! : footTypesFromStability(shoe.stability), derivedFootTypes: !has };
}

export function isRecommendable<T extends Shoe>(shoe: T): shoe is T & RecommendableShoe {
  // 국내 정가를 모르면 예산 비교·가격 설명을 못 하니 후보에서 뺀다(2026-12-14, priceKrw 머리말)
  // 트레일 신발은 도로 달리기 추천에 넣지 않는다(2026-12-15, terrain 머리말)
  return Array.isArray(shoe.footTypes) && shoe.footTypes.length > 0 && shoe.priceKrw !== undefined && shoe.terrain !== "trail";
}

export interface Recommendation {
  /** 추천 후보만 들어온다 — 국내 정가가 있는 신발(isRecommendable) */
  shoe: RecommendableShoe;
  score: number;
  reasons: string[];
  isFallback: boolean;
  bodyTypeMatch: boolean;
  /** 여성 전용 라스트 등 성별 핏이 입력 성별과 맞는지 */
  genderFitMatch?: boolean;
  /** 성별 핏 한 줄 설명 (카드 배지/툴팁용) */
  genderFitNote?: string;
}

/**
 * 성별 — 골격·생체역학 차이 기반 보정에 사용
 *  - Ferber et al. (2003): 여성은 고관절 내전·무릎 외전이 크다 → 동적 Q앵글 ↑
 *  - Taunton et al. (2002): 여성 슬개대퇴 통증(PFPS) 발생률 남성의 약 2배
 *  - Wunderlich & Cavanagh (2001): 여성 발 = 좁은 힐 + 낮은 발등 (전용 라스트 필요)
 */
export type Gender = "male" | "female";

/** 러닝 경험 (PRD F-01) — 초심자는 카본·레이싱화 제외 */
export type RunnerLevel = "beginner" | "intermediate" | "advanced";
/** 좋아하는 신발 느낌 (2026-12-16 hyun 님: 「좋아하는 신발 느낌은?」 버튼만 누르는 선택 질문) — 원장 값(푹신함·밑창 두께·무게)과 맞춰 볼 뿐, 점수에는 넣지 않는다 */
export type FeelPref = "soft" | "firm" | "light" | "thick" | "thin";

/** 주 평균 거리대 (PRD F-01) */
export type RunDistance = "short" | "mid" | "long";

/** 부상 이력 (PRD F-01 수용기준) — 복수 선택 */
export type InjuryArea = "knee" | "ankle" | "achilles" | "plantar" | "none";

export const INJURY_LABEL: Record<InjuryArea, string> = {
  knee: "무릎(슬개대퇴)",
  ankle: "발목",
  achilles: "아킬레스·종아리",
  plantar: "족저근막",
  none: "없음",
};

export interface RunnerProfile {
  /** 키·체중 — 안 골라도 된다(2026-12-26). 안 고르면 비워 둔다 */
  weightKg?: number;
  heightCm?: number;
  footWidth: FootWidth;
  footType: FootType;
  use?: ShoeUse;
  /** 성별 — 선택 사항. 입력 시 생체역학 기반 보정 점수 적용 */
  gender?: Gender;
  /** 러닝 경험 (PRD F-01) */
  level?: RunnerLevel;
  /** 주 평균 거리대 (PRD F-01) */
  distance?: RunDistance;
  /** 부상 이력 (PRD F-01 수용기준) */
  injuryHistory?: InjuryArea[];
  /** 예산 상한 (원). 초과 모델은 감점 (PRD F-01 수용기준) */
  budgetKrw?: number;
  /** 좋아하는 신발 느낌 — 같은 점수의 순서만 바꾼다(recommend.ts rankBy). 푹신·단단, 두꺼움·얇음은 함께 오지 않는다 */
  feel?: FeelPref[];
}
