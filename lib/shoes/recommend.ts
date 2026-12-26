/**
 * 러닝화 추천 로직 v4 — 2026-10-06 체중 경로 중립화 · 2026-12-26 가벼운 체중 한 방향만 넣음
 *
 * ⚠️ 2026-12-26 hyun 님 결정 — 체중은 논문이 지지하는 한 방향만 쓴다
 *  · 고른 체중 구간이 60kg 이하면 푹신한 편(softness soft) 신발의 순위 점수를 조금 올린다(아래 softFirst · SOFT_LIFT).
 *    61kg 이상이거나 체중을 안 골랐으면 아무것도 바꾸지 않는다. 키는 순위에 쓰지 않는다.
 *  · 근거: Malisoux, Delattre, Urhausen, Theisen (2020) Am J Sports Med 48(2):473-480 (PMID 31877062, 2026-12-26 PubMed 초록 다시 확인).
 *    848명 무작위 시험. 단단한 판의 부상 위험 1.52배(1.07–2.16). 체중으로 나누면 가벼운 쪽 1.80배(1.09–2.98), 무거운 쪽 1.23배(0.75–2.03).
 *    나눈 기준은 남 78.2kg · 여 62.8kg 이라 60kg 이하 구간은 성별과 상관없이 가벼운 쪽에 든다.
 *    무거운 쪽은 구간이 1 을 지나 어느 방향으로도 말할 수 없어 규칙을 넣지 않는다.
 *  · ⚠️ 우리 단단함 값(specs.json softness)은 밑창을 경도계로 잰 값이고, 논문은 신발 전체의 단단함(61.3 · 94.9 N/mm)이다. 같은 측정이 아니다.
 *  · 아래 v4 에서 끈 틀린 방향의 점수 세 가지(무거울수록 쿠션 등급 · 권장 체중 범위 · 체형 태그)는 꺼 둔 그대로다.
 *
 * ⚠️ v4 에서 바뀐 것 (인용 전수 대조 + council 심의 → hyun 결정)
 *  · **무거울수록 쿠션을 더 주던 점수를 껐다.** Malisoux 2020(위와 같은 논문):
 *    딱딱한 신발은 부상 위험 ↑(SHR 1.52, 1.07–2.16), 체중 하나만 보면 부상 위험과 관련이 없었다(SHR 1.00, 0.99–1.01).
 *    체중 중앙값으로 나누면 쿠션의 보호 효과는 가벼운 군에서만 유의(1.80 vs 1.23 (0.75–2.03)).
 *    「무거우면 쿠션을 더」는 저자가 시험한 통념이고 지지되지 않았다. 그런데 v3 는 체중이 무거울수록
 *    최소 쿠션 등급을 올리고(등급당 −7) 권장 체중 범위(+14)·체형 태그(+25)로 같은 가정을 세 번 실었다.
 *    그리고 우리 쿠션 등급은 뒤꿈치 스택 높이 분류라 논문의 밑창 경도와 다른 변수다(data.ts 주석).
 *    → 세 경로를 모두 껐다. 체형(bodyType)은 화면 표시용으로만 남는다.
 *  · **동점 규칙을 공개한다.** 100점 상한 때문에 1위 100점이 대부분이었고 동점 순위는 신발 배열 순서가
 *    정했다(신발을 추가하면 추천이 조용히 바뀜). 이제 잘리기 전 점수 → 정가 → id 순.
 *    2026-11-23 hyun 님 결정: 예산 「상관없음」이면 정가 **높은** 순(같은 정도로 맞으면 상위 모델 먼저), 예산을 고르면 낮은 순.
 *  · 2026-11-23 hyun 님 결정: 화면에는 확실한 것만 이유로 보여 준다. 근거가 약하거나 사이트가 정한 가점은 점수에만 두고
 *    이유 문구(reasons)에 올리지 않는다 — 전에는 「사이트 기준」「근거는 약해요」를 붙여 보여 줬다. 점수 자체를 무엇으로 바꿀지는 별도 보고.
 *  · 출력 회귀 검사: scripts/check-engine.mjs (체중 불변식 + 스냅샷)
 *
 * 참고 문헌 (역할을 정확히):
 * 1. Malisoux et al. (2020) Am J Sports Med — 위 설명. 가벼운 러너와 푹신한 신발까지만. **무거운 러너에게 쿠션을 더 권하는 근거가 아니다.**
 * 2. 신장·드롭 매칭 — 자체 설계 휴리스틱 (뒷받침하는 논문 없음)
 * 3. Malisoux et al. (2016) BJSM 50(8):481-7 — 모션컨트롤화 RCT 372명. 전체 부상 HR 0.55(0.36–0.85),
 *    회내 발(Foot Posture Index) 층에서 0.34(0.13–0.84). 2026-10-06 까지 저장소에 없던 1차 RCT.
 *    Willems et al. (2021) JOSPT — 같은 계열 RCT 의 2차 분석, 회내 관련 병변 HR 0.41(0.17–0.98).
 *    (사이트가 오래 「Malisoux 2021」로 잘못 불렀다 — 제1저자는 Willems TM)
 *    ⚠️ 사용자 입력 「평발」은 자가보고(「발이 안쪽으로 쏠리는 편」)라 FPI 측정과 같지 않다.
 * 4. van Gent et al. (2007) Br J Sports Med — 러닝 부상 발생률·결정요인 체계적 고찰
 *    (이 논문은 쿠셔닝을 다루지 않는다. 부상 빈도의 배경 자료로만 인용할 것)
 *
 * ⚠️ 여기에 다시 달지 말 것 — 2026-08-27 감사에서 걸러낸 것들
 *
 *  · Richards et al. (2009) Br J Sports Med — **결론이 정반대다.**
 *    발 타입으로 회내 제어화를 처방하는 관행에 근거가 없다("not evidence-based")는 것이
 *    논지이고, 8개 DB를 뒤져 지지 연구를 한 건도 찾지 못했다고 보고했다.
 *    이 사이트는 그 논문을 오랫동안 '발 타입별 안정화 매칭'의 지지 근거로 인용해왔다.
 *    단 Richards 2009 이후 1차 RCT(Malisoux 2016)가 나왔다 — 「지지 연구 0건」은 2009년 기준이다.
 *    아래 3항의 발 타입×안정화 점수는 그 약한 지지 위에 서 있다(2026-10-06 hyun 결정: 유지).
 *
 *  · Sinclair et al. (2014) J Hum Kinet — 신장과 관절 하중을 연결한 논문이 아니다.
 *    맨발·미니멀 신발의 무릎·발목 부하를 다룬다. 신장×드롭 로직에 근거로 쓸 수 없다.
 *
 * 성별·한국 발 보정 근거 (2026-10-06 초록 재확인 — 할 수 있는 말만):
 * 6. Ferber, Davis & Williams (2003) Clin Biomech — 남녀 각 20명, 고관절·무릎만 측정. 여성의 고관절
 *    내전·내회전·무릎 외전 각도가 컸다. **회내·Q앵글·신발은 초록에 없다.** → v4 에서 성별 안정화/중립화
 *    가점(여성 +3·모션컨트롤 −3, 남성 +5)을 모두 뺐다. 점수에 쓰지 않는다.
 * 7. Taunton et al. (2002) Br J Sports Med — 「일부 부상은 한 성별에서 더 잦았다」까지. 「여성 PFPS 2배」는
 *    초록에 없고, 대조군이 다른 부상자라 발생률 비교 설계도 아니다.
 * 8. Wunderlich & Cavanagh (2001) MSSE 33(4):605-611 — 여성 발은 남성 발의 축소판이 아니고
 *    아치·발 바깥쪽·엄지·볼에서 모양이 다르다. 「좁은 뒤꿈치·낮은 발등」은 초록에 없다.
 * 9. 사이즈코리아 — 「한국인은 서양인보다 발볼이 넓다」 같은 국가 간 비교는 확인한 자료가 없다.
 *
 * ⚠️ 주의: 성별·골격 차이는 잘 입증돼 있으나, '성별 전용 신발이 부상을 예방한다'는
 *    무작위 대조시험(RCT) 근거는 제한적. 본 로직은 '핏·생체역학 적합도' 보정이며 의료 조언이 아님.
 */

import { MANUAL_SHOES, SHOES } from "./data";
import { officialOf } from "./official";
import type {
  BodyType, FootType, FootWidth, Gender, Recommendation,
  FeelPref, RecommendableShoe, RunnerProfile, Shoe, ShoeUse, WidthOption,
} from "./types";
import { getBodyType, INJURY_LABEL, isRecommendable, withFootTypes } from "./types";
import { USE_NAME } from "./profileOptions";
import { hasWide, priceKrwOf, SOFT_KO, THICK_KO, thicknessOf, weightText, widthLevel, widthWords } from "./labels";
import { isDiscontinued } from "./market";

/**
 * 추천이 보는 후보 — **`SHOES` 를 직접 쓰지 말 것.**
 *
 * 2026-09-21: 러닝화를 늘리면서 판단 필드(발 타입·권장 체중·체형)를 못 채운 신발이
 * 목록에 들어온다. 그런 신발은 **"당신에게 맞습니다"라고 말할 근거가 없다.**
 * 여기서 한 번 걸러서 `recommendShoes` 와 `rankAllShoes` 가 같은 후보를 보게 한다.
 * 두 함수가 다른 배열을 쓰면 폼 결과와 목록 정렬이 어긋난다.
 */
// 2026-11-10: 106종 전부 후보 — footTypes 가 빈 신발은 안정성 구조에서 정한다(types.ts footTypesFromStability 머리말)
// 2026-11-10: 공식몰 자동 확인 다음 세대(lib/shoes/auto.ts)도 후보다 — 이전 세대 분류를 물려받는다.
//   단 추천 엔진 회귀 검사(scripts/check-engine.mjs)는 사람 원장만 본다(ENGINE_MANUAL_ONLY=1). 자동 신발이 들어올 때마다
//   스냅샷이 바뀌어 수집기 푸시가 막히면 안 되기 때문이다. 화면(브라우저·빌드)에서는 이 값이 없어 전체를 본다
const POOL = typeof process !== "undefined" && process.env?.ENGINE_MANUAL_ONLY === "1" ? MANUAL_SHOES : SHOES;
const RECOMMENDABLE: RecommendableShoe[] = POOL.map(withFootTypes).filter(isRecommendable);
/** 추천 계산에 들어가는 신발 수 — 화면 문구(「러닝화 N종의 스펙 데이터로…」)는 이 값을 쓴다. 손으로 숫자를 적지 않는다 */
export const RECOMMENDABLE_COUNT = RECOMMENDABLE.length;

/**
 * 발볼에 맞는 폭 — 넓은 발볼은 넓음·아주 넓음, 보통·좁은 발볼은 좁음·보통.
 * 2026-12-23 기호(2E·4E) 대신 단계(labels.ts widthLevel)로 본다. 여성판은 D 가 넓은 폭이라, 전에는 D 폭이 있는 여성판이
 * 넓은 발볼 추천에서 빠졌다. 남성·공용은 전과 같은 값이 나온다
 */
function matchingWidths(shoe: Shoe, fw: FootWidth): WidthOption[] {
  return shoe.widthOptions.filter((w) => (widthLevel(shoe, w) >= 2) === (fw === "wide"));
}

/** 신발의 앞볼이 '넓은' 쪽인지 — forefootFit 우선, 없으면 폭 옵션으로 추론 */
function isWideForefoot(shoe: Shoe): boolean {
  if (shoe.forefootFit) return shoe.forefootFit === "wide";
  return hasWide(shoe);
}

/**
 * 성별 후보 (2026-11-23 hyun 님 결정 「남녀 같이 팔면 같이 보여주고, 진짜 여성 전용이면 여성만」)
 *
 * 같은 모델의 여성판(`variantOf` 가 있는 신발)과 남녀 공용판이 따로 들어 있다. 한 사람에게는 한 모델에 한 카드만 보인다.
 *  · 여성을 고르면: 여성판이 있는 모델은 여성판으로(여성 무게·폭·구매처), 공용판은 뺀다
 *  · 남성·미선택: 여성판은 뺀다
 *  · 여성판이 없는 여성 전용 모델(genderFit womens_last, variantOf 없음)은 지금처럼 여성에게만
 */
/**
 * 판매 종료 — 추천에서만 뺀다 (2026-11-23 hyun 님 결정: 「지우지 않고 숨김. 서로 다른 날 2번 안 보임 + 후속 모델이 사이트에 있음」)
 * 「2번 안 보임」은 수집기가 official.json 의 listed:false 로 적는다(official.ts — 「2일 연속 안 보였다」). 후속 모델은 이 사이트 목록에 있어야 한다.
 * 목록·상세에는 그대로 남는다. ⚠️ 2026-11-23 지금 수집기는 이름이 똑같이 맞는 신발만 기록해서 구형 모델에는 listed 기록이 없다 —
 * 그래서 지금은 이 규칙에 걸리는 신발이 0이다. 수집기 쪽 할 일은 세션 지시서 「코드 ①」.
 *
 * 2026-12-16 hyun 님(「인기 있고 출시가 되어 있는 모델들 위주로 추천」): 「후속 모델이 사이트에 있음」 조건을 추천에서는 뺀다.
 *   전: listed:false && 후속이 사이트에 있음 → 추천에서 뺌
 *   후: listed:false → 추천에서 뺌(후속이 사이트에 없어도). 목록·상세에는 그대로 남는다.
 *   왜: on-cloudboom-max 는 공식몰에서 안 보이는데(12-03) 후속이 사이트에 없어 대표 프로필 54칸에 추천됐다(engine-snapshot 실측).
 *   되돌릴 때는 git 기록의 successorOnSite(같은 브랜드·후속 이름이 POOL 에 있는지)를 다시 넣는다.
 */
// 2026-12-16 판매처 쪽 판정을 같이 본다 — 단종(isDiscontinued, lib/shoes/market.ts): 공식몰 기록이 있으면 listed:false,
//   없으면 판매처 기록(market.json)의 available:false. 추천 4켤레·더 보기에서는 빼고, 목록 순위(rankAllShoes)에서는 맨 뒤(소프트 딜리트).
/**
 * 수집기가 쓰는 파일(official.json · market.json)을 추천 계산에서 빼는 스위치 — 추천 엔진 회귀 검사의 스냅샷 전용 (2026-12-17)
 * 왜: 스냅샷이 수집기 파일에 기대면, 수집기가 신발 하나를 「안 보임」으로 적는 날 스냅샷이 어긋나 `npm run check` 가 실패한다.
 *   수집기는 푸시 전에 사이트 `npm run check` 를 돌리므로(daily.yml) 그날부터 신발·대회 반영이 통째로 멈춘다.
 *   12-17 실측: 12-16 에 처음 안 보인 이전 세대 33켤레가 listed:false 가 되면 1,136 프로필 중 84개의 상위 4켤레가 바뀐다.
 * 켜면: 단종 없음 · 가격은 원장 값 · 이전 세대는 원장 successor 만. 화면(브라우저·빌드)에는 이 값이 없어 수집기 파일을 그대로 쓴다.
 * 수집기 파일이 들어간 실제 동작은 검사 6번(단종이 추천에 없음 · 목록 맨 뒤)이 스위치 없이 따로 본다
 */
const FEED_FROZEN = typeof process !== "undefined" && process.env?.ENGINE_FREEZE_FEED === "1";
const isEnded = (shoe: Shoe): boolean => !FEED_FROZEN && isDiscontinued(shoe.id);
/** 추천이 쓰는 가격 — 화면에 보이는 숫자와 같은 값(labels.ts priceKrwOf). 후보는 모두 값이 있다(isRecommendable) */
const price = (shoe: Shoe): number => (FEED_FROZEN ? undefined : priceKrwOf(shoe)) ?? (shoe.priceKrw as number);
/**
 * 이전 세대(후속 모델이 나와 있음)
 *   · 원장 successor 칸이 있으면 이전 세대(사람이 적음 — 전과 같음)
 *   · 2026-12-16 수집기가 공식몰에서 더 새 세대를 봤으면(official.json newerModel) 그것도 이전 세대
 *     [자리에 없어 이렇게 정함] 단 새 세대가 추천 후보(RECOMMENDABLE — 같은 브랜드·모델명 글자 그대로)일 때만.
 *     새 세대가 아직 후보가 아니면(스펙 확인 전 자동 추가 상태) 이전 세대로 치지 않고 계속 추천한다 — 그 계열이 추천에서 통째로 비지 않게.
 *     successor 칸에는 이 조건을 붙이지 않았다(사람이 적은 값이라 전 동작 유지)
 */
const RECOMMENDABLE_MODELS = new Set(RECOMMENDABLE.map((s) => `${s.brand}|${s.model}`));
function newerGenOnSite(shoe: Shoe): string | null {
  if (FEED_FROZEN) return null;
  const n = officialOf(shoe.id)?.newerModel;
  return n && n !== shoe.model && RECOMMENDABLE_MODELS.has(`${shoe.brand}|${n}`) ? n : null;
}
export const isPrevGen = (shoe: Shoe): boolean => !!shoe.successor || newerGenOnSite(shoe) !== null;
const HAS_WOMENS = new Set(POOL.map((s) => s.variantOf).filter((v): v is string => !!v));
function isGenderEligible(shoe: Shoe, gender?: Gender): boolean {
  if (shoe.variantOf) return gender === "female";
  if (gender === "female" && HAS_WOMENS.has(shoe.id)) return false;
  if ((shoe.genderFit ?? "unisex") === "womens_last") return gender === "female";
  return true;
}

/*
 * 2026-10-06: getMinCushioning(체중별 최소 쿠션 등급)을 지웠다. 맨 위 v4 설명 참고.
 * 다시 넣으려면 「무거운 러너에게 쿠션이 더 이롭다」를 보인 연구부터 가져와야 한다.
 */

/**
 * 신장별 권장 드롭 범위.
 *
 * ⚠️ 논문 근거 없음 — 자체 휴리스틱이다. 이전에 Heiderscheit 2011을 달아뒀는데,
 * 그 논문은 스텝빈도 ±5/10% 조작 시 관절역학을 본 것이지 신발 드롭도 신장도 다루지 않는다.
 */
function idealDropRange(heightCm: number): [number, number] {
  if (heightCm <= 163) return [4, 8];
  if (heightCm <= 177) return [6, 10];
  return [8, 14];
}

function hasMatchingWidth(shoe: Shoe, fw: FootWidth): boolean {
  // 2026-12-08 hyun 님 「발 폭이 없어도 다른 거 비교 가능하면 넣어도 좋다」 — 폭을 모르는 신발은 넓은 발볼에만 빼고 후보에 둔다(점수는 아래에서 0)
  if (shoe.widthUnknown) return fw !== "wide";
  return matchingWidths(shoe, fw).length > 0;
}

interface Scored {
  shoe: RecommendableShoe;
  /** 화면 표시용(0~100으로 자름) */
  score: number;
  /** 정렬용 — 자르기 전 점수. 100점 동점을 줄이려고 둔다(2026-10-06) */
  rawScore: number;
  /** 이 프로필이 받을 수 있는 최고점 (화면 점수의 분모) */
  possible: number;
  reasons: string[];
  widthOk: boolean;
  useOk: boolean;
  bodyTypeMatch: boolean;
  eligible: boolean;
  genderFitMatch: boolean;
  genderFitNote?: string;
}

/**
 * 가벼운 체중 → 푹신한 편 신발을 조금 먼저 (2026-12-26 hyun 님 결정, 근거는 맨 위)
 *   · 고른 체중 구간이 60kg 이하(profileOptions.ts WEIGHT_OPTIONS 의 50 미만 · 50~55 · 50~60). 안 골랐으면 적용하지 않는다
 *   · 느낌에서 단단한 쪽을 직접 고른 사람에게는 적용하지 않는다
 *   · 푹신함 값이 없는 신발은 그대로 둔다
 * 크기 0.5 — 순위 점수(rawScore)에만 더하고 화면 적합도(score)와 만점(possible)에는 넣지 않는다. 적합도는 「고른 조건에 얼마나 맞는지」인데
 *   체중은 신발이 맞춰야 할 조건이 아니기 때문이다. 넣으면 푹신함 값이 없는 신발의 적합도까지 내려간다.
 *   다른 점수는 모두 정수(가장 작은 것이 평발 3)라 0.5 는 적합도가 같은 신발끼리의 순서만 바꾼다. 1 만 돼도 굽 차이(4)와 평발(3)이 갈린
 *   신발의 순서가 뒤집혔다(용도를 고른 1,728 프로필 중 21개에서 상위 4켤레의 적합도 합이 낮아짐, 0.5 는 0개 — 2026-12-26 실측)
 */
const LIGHT_MAX_KG = 60;
const SOFT_LIFT = 0.5;
/** 이 사람에게 푹신한 편 신발을 먼저 보여 주는가 */
export const softFirst = (p: RunnerProfile): boolean =>
  p.weightKg !== undefined && p.weightKg <= LIGHT_MAX_KG && !p.feel?.includes("firm");

// 판단 필드가 다 찬 신발만 받는다 — 타입으로 막아 둔다(2026-09-21)
function scoreShoe(shoe: RecommendableShoe, profile: RunnerProfile, bodyType: BodyType | null): Scored {
  const reasons: string[] = [];
  let score = 0;
  // 이 프로필이 받을 수 있는 최고점. 규칙마다 그 자리에서 같이 더한다 — 가점을 고치면 바로 옆 줄도 같이 고친다.
  // **프로필만 보고 정한다(신발 값을 보지 않는다).** 그래야 한 사람의 모든 신발이 같은 값으로 나뉘어 순위가 안 바뀐다.
  let possible = 0;
  // 맞춰 보지 않고 모든 신발에 똑같이 주는 점수를 화면 점수에서 빼는 자리(2026-11-18). 2026-11-23 근거 정리로
  // 그런 점수(보통 발 +4, 용도 미선택 +6)가 모두 없어져 지금은 0 이다. 같은 종류의 점수를 다시 넣으면 여기에 더한다.
  let free = 0;

  // ── 1. 체형 분류 매칭 — 2026-10-06 점수에서 뺐다 ───────────
  // 체형 태그는 키×체중 조합이고 출처 기록이 없다(types.ts 판단 필드). 키 부분만 남기는 안도 봤지만
  // tall_heavy 같은 태그가 체중 가정을 그대로 실어 나른다. 키도 2026-11-23부터 점수에 쓰지 않는다(아래 5번).
  // bodyTypeMatch 는 화면 표시와 하위 호환을 위해 false 로 둔다.
  void bodyType;
  const bodyTypeMatch = false;

  // ── 2. 발볼 (20점) ─────────────────────────────────────────
  const widthOk = hasMatchingWidth(shoe, profile.footWidth);
  // 폭을 모르는 신발은 발볼을 비교에서 뺀다 — 만점(possible)에도 넣지 않고, 아래 rawScore 에서 나머지 항목 비율로 맞춘다
  if (!shoe.widthUnknown) possible += 20;
  if (widthOk && !shoe.widthUnknown) {
    score += 20;
    // 2026-11-23 hyun 님 「카드마다 맞은 항목을 data.ts 실제 값으로」: 맞은 폭 값을 그대로 적는다
    const widths = widthWords(shoe, "adverb", matchingWidths(shoe, profile.footWidth));
    reasons.push(`${profile.footWidth === "wide" ? "넓은" : profile.footWidth === "narrow" ? "좁은" : "보통"} 발볼에 맞는 폭(${widths.join("·")})이 있어요`);
  }

  // ══ 3~9. 점수마다 근거를 붙였다 (2026-11-23, 세션 지시서 5절 가 — hyun 님 「근거 없는 점수는 근거가 되게」) ══
  //
  // 규칙: 점수마다 그 점수가 말하는 것을 한 문장으로 적고, 그 문장을 직접 시험한 논문의 초록을 읽었다(QxMD, 2026-11-23).
  //   · 근거가 있으면 근거의 세기에 맞춰 점수 크기를 정했다(여러 연구 일치 > 시험 1건 > 하위 집단 분석)
  //   · 근거가 다른 말을 하면 근거대로 바꿨다(굽 차이: 키 → 뛰는 빈도)
  //   · 찾았는데 없거나 근거가 반대면 0점. 찾은 범위를 아래에 남겼다. 화면에는 아무 말도 하지 않는다
  // 전체 점수 표: PR #26 본문(feat/recommend-evidence).
  //
  // 이 묶음 전체에 걸리는 고찰: Cochrane 2022(PMID 35993829) — 신발 종류(최소·중립·모션컨트롤·안정화·쿠션 경도)가
  //   다리 부상을 줄인다는 근거는 「대부분 없음」(확실성 매우 낮음~낮음). 「발 모양으로 신발을 처방해도 부상이 줄지 않았다」
  //   (확실성 중간, 군인 대상 시험 3건). 그래서 부상 예방을 이유로 큰 점수를 주지 않는다.

  // ── 3. 발 모양 ───────────────────────────────────────────
  // (옛) 발 모양에 맞춘 신발 +12 — 0점. 발 모양으로 신발을 고르는 것을 직접 시험한 무작위 시험(Knapik 2009 J Strength Cond Res,
  //   신병 3,062명, PMID 19387413)이 위험비 남 1.01·여 1.07 로 차이가 없었고, Cochrane 2022 도 같은 결론(확실성 중간).
  // (옛) 높은 아치 → 일반 신발 +3 / 안정화 −2 — 0점. 높은 아치만 따로 본 시험·코호트를 찾지 못했다
  //   (검색: 「high arch pes cavus runners injury risk footwear prospective cohort randomized shoe」, 2026-11-23).
  // 평발(본인이 「안쪽으로 쏠리는 편」을 고름) → 안정화 +3 — 유지. Malisoux 2016 Br J Sports Med(372명 무작위 시험, PMID 26746907):
  //   모션컨트롤화가 전체 부상 위험을 낮췄고(HR 0.55, 0.36–0.85) 회내 발 하위 집단에서 0.34(0.13–0.84, 94명 — 2차 분석).
  //   반대쪽 근거: Nielsen 2014 Br J Sports Med(초보 927명 코호트) — 중립화를 신은 회내 발이 부상이 더 많지 않았다
  //   (위험 차 −8.1%, −17.6~1.3%). 그래서 가점만 작게 두고, 평발인데 일반 신발이라고 감점하던 −2 는 뺐다.
  //   ⚠️ 사용자 입력은 자가 보고라 논문의 발 자세 측정(FPI)과 같지 않다.
  possible += profile.footType === "flat" ? 3 : 0;
  if (profile.footType === "flat" && shoe.stability !== "neutral") {
    score += 3;
    reasons.push("발이 안쪽으로 기우는 걸 잡아 주는 안정화 신발이에요");
  }

  // ── 3b. 성별 ────────────────────────────────────────────
  // (옛) 여성 전용 라스트 +12 / 남성 라스트 −5(여성) / +3(남성) — 0점. 근거로 든 Wunderlich & Cavanagh 2001(Med Sci Sports Exerc,
  //   PMID 11283437)은 남녀 발 모양이 다르다는 측정 연구이고, 신발 착용감·부상을 시험하지 않았다(초록 확인).
  //   +12 때문에 여성 입력 216개 전부에서 1위가 여성판 7종이었다(2026-11-23 실측). 대신 여성에게는 같은 모델의
  //   **여성판 자체**(여성 무게·폭·구매처)를 보여 준다 — 아래 recommendShoes 의 성별별 후보(variantOf).
  const genderFitMatch = false;
  const genderFitNote: string | undefined = undefined;

  // ── 3c. 넓은 앞볼 ───────────────────────────────────────
  // 본인이 발볼 「넓음」을 고르면 앞볼이 넓은 신발 +4. Buldt & Menz 2018 J Foot Ankle Res(체계적 검색, PMID 30065787):
  //   발 폭·길이에 안 맞는 신발을 신는 사람이 63~72%였고, 맞지 않는 신발은 발 통증·질환과 관련이 있었다(달리기만의 연구는 아님).
  // (옛) 「한국인 발」 — 보통 발볼에도 앞볼 넓은 신발 +4, 발등 높은 신발 +2 — 0점. 나라끼리 비교한 자료를 찾지 못했고,
  //   발등은 사용자에게 묻지 않는 값이라 그 사람에게 맞는지 알 수 없다. 여성 넓은 앞볼 +4 와 겹치던 것도 하나로 합쳤다.
  possible += profile.footWidth === "wide" ? 4 : 0;
  if (profile.footWidth === "wide" && isWideForefoot(shoe)) {
    score += 4;
    reasons.push(shoe.forefootFit === "wide" ? "앞쪽(앞볼)이 넉넉하게 나왔어요" : "넓은 폭이 따로 나와 앞쪽이 넉넉해요");
  }

  // ── 4. 체중 × 쿠셔닝 — 2026-10-06 삭제 ─────────────────────
  // 권장 체중 범위(+14/+7/+4)와 최소 쿠션 등급(+6/+4/+2, 미달 시 등급당 −7)을 모두 뺐다. 맨 위 v4 설명 참고.
  // 2026-12-26 가벼운 체중에 넣은 것은 여기가 아니라 맨 아래 rawScore 에 있다(softFirst).

  // ── 5. 앞뒤 굽 차이 — 키 기준 → 뛰는 빈도 기준 (2026-11-23) ──────────
  // (옛) 키별 굽 차이 10/5점 — 키와 굽 차이를 잇는 자료를 찾지 못했다.
  // Malisoux 2016 Am J Sports Med(553명 무작위 시험 6개월, 굽 차이 10·6·0mm, PMID 27501833): 전체 부상 위험은 굽 차이와 무관.
  //   하위 집단에서 「가끔 뛰는 사람」(지난 12개월 중 매주 뛴 기간 6개월 미만)은 낮은 굽(6·0mm)이 위험이 낮았고(HR 0.48, 0.23–0.98),
  //   「꾸준히 뛰는 사람」(6개월 이상)은 높았다(HR 1.67, 1.07–2.62).
  //   하위 집단 분석이고 한쪽 신뢰구간 상한이 0.98 이라 점수는 작게(4). 2026-11-23 hyun 님 결정으로 이유에 실제 굽 차이를 보여 준다
  //   (근거가 있는 점수 셋 — 넓은 발볼 · 평발 · 달려 온 기간 — 은 보여 준다). 「내 분석 결과」 문장은 「~한 편」까지만 쓴다.
  //   ⚠️ 프록시: 경험 「이제 막 시작했어요」 → 가끔 뛰는 사람, 「하프까지 뛰어 봤어요」·「기록을 줄이는 중이에요」 → 꾸준히 뛰는 사람.
  //   경험을 고르지 않으면 이 점수는 없다. 논문의 두 묶음(6mm 이하 / 10mm)에 맞춰 6mm 이하 / 8mm 이상으로 나눴다(7mm 는 어느 쪽도 아님).
  const occasional = profile.level === "beginner";
  const regular = profile.level === "intermediate" || profile.level === "advanced";
  possible += occasional || regular ? 4 : 0;
  const drop = shoe.heelDropMm; // 2026-11-24: 출처 세 곳에 값이 없는 신발은 비어 있다 — 그 신발은 이 점수를 받지 않는다
  if (occasional && drop != null && drop <= 6) { score += 4; reasons.push(`앞뒤 굽 차이가 ${shoe.heelDropMm}mm라 6mm 이하예요`); }
  if (regular && drop != null && drop >= 8) { score += 4; reasons.push(`앞뒤 굽 차이가 ${shoe.heelDropMm}mm라 8mm 이상이에요`); }

  // ── 6. 용도 (15점) — 사용자가 고른 목적에 맞는지. 건강 효과를 주장하는 점수가 아니라 선택과의 일치라 유지 ──
  let useOk = true;
  possible += profile.use ? 15 : 0;
  if (profile.use) {
    useOk = shoe.uses.includes(profile.use);
    if (useOk) { score += 15; reasons.push(`고르신 ${USE_NAME[profile.use]}에 맞아요(이 신발 용도: ${shoe.uses.map((u) => USE_NAME[u]).join("·")})`); }
    else score -= 5;
  }

  // ── 7. 경험 수준 ─────────────────────────────────────────
  // (옛) 입문자 카본화 −12 — 0점. 느린 속도에서는 효과가 없다는 전제는 틀렸다: Bolliger 2026 Sports Med Open(14명 교차 시험,
  //   PMID 41703164) — 시속 7.5~12km 에서도 산소 비용이 낮았고 차이는 속도와 무관했다. 입문자에게 해롭다는 시험은 찾지 못했다
  //   카본화 사용자 뼈 피로 손상 사례 보고(Tenforde 2023 Sports Med, doi:10.1007/s40279-023-01818-z)는 엘리트·대회 선수 5명의
  //   사례 묶음이고 저자도 원인이라고 말하지 않았다(「위험을 따져 봐야 한다」). 입문자 감점의 근거가 되지 못한다.
  //   입문자가 「일상 달리기」를 고르면 대회 전용화는 이미 용도 점수(−5)로 뒤로 간다.
  // (옛) 입문자 쿠션 있는 일상화 +4 — 0점. 쿠션 근거인 Malisoux 2020 Am J Sports Med(848명, PMID 31877062)는 밑창의 **딱딱한 정도**
  //   (61.3 vs 94.9 N/mm)를 비교했다. 우리 쿠션 단계는 밑창 **두께** 분류라 같은 변수가 아니다(data.ts 주석).
  // (옛) 고급 → 템포·레이싱 +3 — 0점. 효과를 주장할 근거가 없고 용도 질문이 같은 일을 한다.

  // ── 8. 주 평균 거리 ──────────────────────────────────────
  // (옛) 장거리 → 쿠션 4 이상 +6 / 쿠션 2 이하 −6, 단거리 → 250g 이하 +3 — 0점. 주간 거리와 쿠션·무게의 관계를 시험한 연구를
  //   찾지 못했다(검색: 「weekly running distance mileage shoe cushioning injury risk interaction study」, 2026-11-23).
  //   거리 질문은 화면에 남는다(질문 교체는 세션 ⑥에서 오픈채팅 집계를 보고 정한다).

  // ── 9. 부상 이력 ─────────────────────────────────────────
  // 무릎 · 발목 · 아킬레스 · 발바닥 이력 가점 — 모두 0점.
  //   · 무릎: 달리기 무릎 부상 예방·관리 무작위 시험 체계적 고찰(Br J Sports Med 2022, PMID 36150753) — 여러 신발이 무릎 부상
  //     위험을 바꾸지 않았다(확실성 매우 낮음~낮음)
  //   · 발목: 안정화·모션컨트롤화 효과는 불확실(Cochrane 2022)
  //   · 아킬레스: 신발 구조 체계적 고찰(J Sports Sci Med 2020, PMID 32132824) — 굽 차이는 「지침을 만들기 전에 더 연구가 필요」.
  //     흔들의자형 밑창이 아킬레스 부하를 줄인 연구(PMID 24636129, 13명)는 굽 차이가 아니라 다른 구조라 쓰지 않았다
  //   · 발바닥: 발뒤꿈치 통증 진료 지침 2023 개정(JOSPT, PMID 38037331, orthopt.org PDF 전문 확인) — 신발·쿠션·흔들의자형 밑창
  //     권고가 하나도 없다. 깔창은 단독 치료로 쓰지 말 것(B등급), 다른 치료와 함께는 쓸 수 있음(C등급)뿐이다
  //   질문은 화면에 남고 「지금 아프면 병원부터」 안내에 쓰인다.

  // ── 10. 예산 (PRD F-01 수용기준) — 하드 필터는 recommendShoes에서 처리 ──
  // 여기서는 예산 내 모델에 소폭 가점만 (초과 모델은 이미 후보에서 제외됨)
  if (profile.budgetKrw && profile.budgetKrw > 0) possible += 5;
  if (profile.budgetKrw && profile.budgetKrw > 0 && price(shoe) <= profile.budgetKrw) {
    score += 5;
    reasons.push(`정가 ${price(shoe).toLocaleString()}원으로 예산 ${profile.budgetKrw.toLocaleString()}원 안이에요`);
  }

  return {
    shoe,
    // 2026-11-18: 화면 점수 = 받을 수 있는 최고점 대비 %.
    // 이전에는 가점 합계를 그대로 보여 줬다. 근거가 약한 가점을 줄여 오면서(안정화 +8→+3, 체중 점수 삭제 등)
    // 조건이 다 맞아도 60~75 에 머물렀다(648 프로필 1위 점수: 최고 75·중앙값 66·80 이상 0건). 추천이 나빠진 게 아니라 눈금이 틀어진 것.
    // 100 은 「완벽한 신발」이 아니라 「고른 조건에 모두 맞음(사이트 기준)」이다 — 화면 문구도 그렇게 쓴다.
    // 순위는 rawScore 로 정한다(rankBy). possible·free 가 프로필 고정값이라 % 순서와 같다(폭을 모르는 신발은 아래처럼 맞춘다).
    score: Math.max(0, Math.min(100, Math.round(((score - free) / possible) * 100))),
    // 2026-12-08 폭을 모르는 신발(widthUnknown) — 발볼 20점을 뺀 나머지 항목으로만 비교한다.
    //   다른 신발과 같은 눈금에 올리려고, 나머지 항목에서 받은 비율을 발볼을 넣은 만점에 그대로 늘린다(받은 비율 = 화면 점수)
    // 2026-12-26 가벼운 체중(softFirst)은 여기에만 더한다. 위의 score(화면 적합도)와 possible 에는 넣지 않는다
    rawScore: (shoe.widthUnknown ? free + ((score - free) * (possible + 20)) / possible : score)
      + (softFirst(profile) && shoe.softness === "soft" ? SOFT_LIFT : 0),
    possible,
    reasons,
    widthOk,
    useOk,
    bodyTypeMatch,
    eligible: isGenderEligible(shoe, profile.gender),
    genderFitMatch,
    genderFitNote,
  };
}

export interface RecommendResult {
  primary: Recommendation[];
  /**
   * 「조건에 맞는 신발 더 보기」(2026-12-16 hyun 님) — 4켤레 다음 순위 4켤레. 순서는 추천과 같은 줄(현행 먼저 → 이전 세대 뒤).
   * 발볼·용도(·예산)를 통과한 후보가 2켤레 이상일 때만 채운다. 용도별 자리 표시는 붙이지 않는다
   */
  more: Recommendation[];
  usedFallback: boolean;
  fallbackNote: string;
  /** 내 분석 결과 — 맨 위 한 줄 · 근거가 있는 답의 두 문장 · 안내 · 점수에 넣지 않은 것 (2026-11-23) */
  analysis: Analysis;

  /** 체형 — 키와 체중을 둘 다 골랐을 때만. 하나라도 안 골랐으면 null (2026-12-26) */
  bodyType: BodyType | null;
}

const bodyTypeOf = (p: RunnerProfile): BodyType | null =>
  p.heightCm !== undefined && p.weightKg !== undefined ? getBodyType(p.heightCm, p.weightKg) : null;

/**
 * 공개 동점 규칙 (2026-10-06) — 잘리기 전 점수 → 정가 → id 순.
 * 2026-11-23 hyun 님 결정: 예산 「상관없음」이면 정가 높은 순(맞는 정도가 같으면 상위 모델 먼저), 예산을 고르면 정가 낮은 순.
 * 2026-12-16 hyun 님 결정: 막 시작한 단계(beginner)는 예산을 고르지 않아도 정가 낮은 순(고른 조건 점수 → 가격 낮은 순).
 *   「합리적인 가격」은 근거 있는 금액 기준이 없어 따로 두지 않았다(가운데 가격에 가까운 순과의 비교는 PR #80 본문).
 *   달러 환산 가격(priceConvertedFromUsd, 추정값)도 이 정렬에 그대로 쓰인다.
 * 2026-12-16 hyun 님 결정(「인기 있고 출시가 되어 있는 모델들 위주로 추천」): 점수가 같으면 현행 모델(successor 없음)을
 *   이전 세대보다 먼저. 점수가 더 높은 이전 세대는 그대로 위에 온다 — 빼는 게 아니라 같은 점수에서 뒤로.
 *   인기(거래 수·판매량)는 원장에 데이터가 없어 넣지 않았다. 수집기가 값을 주면 이 「현행 먼저」 다음, 가격 앞에 넣는다.
 * 약관 3항에 같은 규칙을 적는다. 바꾸면 약관도 바꿀 것.
 * 2026-12-16 hyun 님(「좋아하는 신발 느낌은?」): 현행 여부 다음에 고른 느낌에 맞는 개수(많은 순), 가벼움을 골랐으면 무게 가벼운 순.
 *   점수(rawScore)·가점은 건드리지 않는다 — 같은 점수 안에서만 순서가 바뀐다. 느낌을 고르지 않으면 이 두 단계는 0 이라 전과 같다.
 */
/** 고른 느낌 중 이 신발의 원장 값과 맞는 개수 — 푹신/단단(softness soft/firm) · 두꺼움/얇음(밑창 두께 구간). 값이 없으면 맞지 않음으로 센다 */
export function feelMatches(shoe: Shoe, feel: FeelPref[] | undefined): FeelPref[] {
  if (!feel?.length) return [];
  const t = thicknessOf(shoe.stackHeightMm);
  return feel.filter((f) => (f === "soft" && shoe.softness === "soft") || (f === "firm" && shoe.softness === "firm") || (f === "thick" && t === "thick") || (f === "thin" && t === "thin"));
}
/**
 * 가벼움 순서에 쓰는 무게 — 270mm 로 잰 값만(원장 248켤레 중 207켤레). 잰 사이즈가 다르면 무게를 견줄 수 없어(labels.ts sameWeightBasis)
 * 「값 없음」으로 보고 뒤로 보낸다. 사이즈 환산은 하지 않는다(근거 없는 계산). 「몇 g 이하가 가볍다」 같은 선도 긋지 않는다
 */
const LIGHT_BASIS_MM = 270;
const lightKey = (shoe: Shoe): number => (shoe.weightSizeMm === LIGHT_BASIS_MM ? shoe.weightG : Number.POSITIVE_INFINITY);
function rankBy(cheapFirst: boolean, feel?: FeelPref[]) {
  const light = !!feel?.includes("light");
  return (a: Scored, b: Scored): number =>
    b.rawScore - a.rawScore ||
    Number(isPrevGen(a.shoe)) - Number(isPrevGen(b.shoe)) ||
    feelMatches(b.shoe, feel).length - feelMatches(a.shoe, feel).length ||
    (light ? (lightKey(a.shoe) === lightKey(b.shoe) ? 0 : lightKey(a.shoe) < lightKey(b.shoe) ? -1 : 1) : 0) ||
    (cheapFirst ? price(a.shoe) - price(b.shoe) : price(b.shoe) - price(a.shoe)) ||
    a.shoe.id.localeCompare(b.shoe.id);
}
const cheapFirstFor = (profile: RunnerProfile, budget: number | null) => budget !== null || profile.level === "beginner";

/**
 * 상위 N개 고르기 (2026-10-06 hyun 결정)
 *
 * 체중·체형 점수를 빼자 점수 차이를 만들던 요소가 줄어 두 가지가 생겼다(648 프로필 실측).
 *  ① 평발 가점이 결정권을 가져 평발 사용자 상위 3개가 **100% 안정화**가 됐다(전 56%).
 *     근거 수준(회내 발 RCT 1건, 자가보고 ≠ FPI)에 비해 너무 세다 → **평발이면 안정화 최대 limit−1 + 중립 1**(4켤레면 3 + 1, 2026-11-23 전 3켤레일 때 2 + 1).
 *  ② 1·2위 동점이 80% — 정가 낮은 순만 쓰면 같은 브랜드 싼 모델이 줄줄이 차지한다
 *     → **상위 N개는 브랜드가 겹치지 않게**(후보가 모자라면 그때만 겹침 허용).
 * 약관 3항에 같은 규칙을 적는다(2026-11-10 화면 문구에서는 뺐다). 바꾸면 거기도 바꿀 것.
 * 2026-12-16: 용도를 고른 사람에게만 쓴다. 용도를 고르지 않으면 아래 pickBySlots(용도별 한 켤레씩)가 같은 규칙을 지키며 고른다.
 */
function pickTop(sorted: Scored[], profile: RunnerProfile, limit: number): Scored[] {
  const isNeutral = (x: Scored) => x.shoe.stability === "neutral";
  const flat = profile.footType === "flat";
  const picked: Scored[] = [];
  const brands = new Set<string>();
  const ok = (x: Scored, distinctBrand: boolean, capFlat: boolean) =>
    !picked.includes(x) &&
    (!distinctBrand || !brands.has(x.shoe.brand)) &&
    (!flat || !capFlat || isNeutral(x) || picked.filter((p) => !isNeutral(p)).length < limit - 1);
  // 조건을 점점 풀어 가며 채운다: 브랜드 구분+평발 상한 → 평발 상한만 → 아무 조건 없이(후보가 모자랄 때)
  for (const [distinctBrand, capFlat] of [[true, true], [false, true], [false, false]] as const) {
    for (const x of sorted) {
      if (picked.length >= limit) break;
      if (ok(x, distinctBrand, capFlat)) { picked.push(x); brands.add(x.shoe.brand); }
    }
  }
  // 평발인데 중립화가 하나도 안 들어갔으면(위 조건은 「안정화 최대 limit−1」만 막는다) 마지막 자리를 중립화로
  if (flat && limit >= 2 && picked.length === limit && !picked.some(isNeutral)) {
    const n = sorted.find((x) => isNeutral(x) && !picked.includes(x) && !brands.has(x.shoe.brand))
      ?? sorted.find((x) => isNeutral(x) && !picked.includes(x));
    if (n) picked[limit - 1] = n;
  }
  return picked;
}

/**
 * 용도를 고르지 않았을 때 — 용도별로 한 켤레씩 (2026-12-16 hyun 님 결정)
 *
 * 용도를 안 고르면 용도 점수(15)가 없어 대부분 동점이 되고, 동점을 가격이 풀어 성격이 같은 신발 4켤레(예: 대회화 4켤레)가 나왔다.
 * 그래서 자리를 일상 · 장거리 · 빠른 훈련 · 대회 순으로 두고, 자리마다 그 용도가 있는 신발 중 순위가 가장 높은 것을 뽑는다.
 * 막 시작한 단계는 대회 자리를 일상 한 켤레로 바꾼다(일상 2 · 장거리 1 · 빠른 훈련 1) — 2026-12-16 hyun 님 부재 중 정함,
 * 「초보에게 대회 전용화를 먼저 내밀지 않는다」(PR #80)를 잇는 것.
 * pickTop 의 규칙(브랜드 겹치지 않게 · 평발이면 안정화 최대 limit−1 + 중립 1)이 먼저다. 그 규칙 때문에 자리를 못 채우면
 * 그 자리는 전체 순위 다음 신발로 채우고 자리 표시를 하지 않는다. 약관 3항에 같은 규칙을 적는다.
 * 2026-12-16 hyun 님(「출시가 되어 있는 모델 위주」): 자리마다 현행 모델을 먼저 찾고, 그 용도의 현행 후보가 하나도 없을 때만
 *   이전 세대로 채운다(점수가 더 높아도). 고른 용도가 없어 점수 차이가 작은 자리라서 rankBy 보다 한 단계 세게 둔다.
 */
const SLOT_LABEL: Record<ShoeUse, string> = { daily: "일상 달리기용", long: "장거리용", tempo: "빠른 훈련용", racing: "대회용" };
export const SLOT_USES: Record<"beginner" | "default", ShoeUse[]> = {
  default: ["daily", "long", "tempo", "racing"],
  beginner: ["daily", "long", "tempo", "daily"],
};
function pickBySlots(sorted: Scored[], profile: RunnerProfile, limit: number): { picked: Scored[]; slot: (ShoeUse | null)[] } {
  const isNeutral = (x: Scored) => x.shoe.stability === "neutral";
  const flat = profile.footType === "flat";
  const uses = (profile.level === "beginner" ? SLOT_USES.beginner : SLOT_USES.default).slice(0, limit);
  const picked: (Scored | null)[] = uses.map(() => null);
  const brands = new Set<string>();
  const taken = () => picked.filter((p): p is Scored => p !== null);
  const ok = (x: Scored, distinctBrand: boolean) =>
    !taken().includes(x) &&
    (!distinctBrand || !brands.has(x.shoe.brand)) &&
    (!flat || isNeutral(x) || taken().filter((p) => !isNeutral(p)).length < limit - 1);
  for (const currentOnly of [true, false]) {
    for (const distinctBrand of [true, false]) {
      uses.forEach((u, i) => {
        if (picked[i]) return;
        const x = sorted.find((c) => c.shoe.uses.includes(u) && (!currentOnly || !isPrevGen(c.shoe)) && ok(c, distinctBrand));
        if (x) { picked[i] = x; brands.add(x.shoe.brand); }
      });
    }
  }
  const slot: (ShoeUse | null)[] = picked.map((p, i) => (p ? uses[i] : null));
  // 자리를 못 채운 칸 — 전체 순위 다음 신발(브랜드 구분 → 아무 조건 없이)
  for (const distinctBrand of [true, false]) {
    for (let i = 0; i < picked.length; i++) {
      if (picked[i]) continue;
      const x = sorted.find((c) => ok(c, distinctBrand));
      if (x) { picked[i] = x; brands.add(x.shoe.brand); }
    }
  }
  const out = picked.filter((p): p is Scored => p !== null);
  const outSlot = picked.map((p, i) => (p ? slot[i] : null)).filter((_, i) => picked[i] !== null);
  // 평발인데 중립화가 하나도 없으면 마지막 자리를 중립화로(pickTop 과 같은 규칙)
  if (flat && limit >= 2 && out.length === limit && !out.some(isNeutral)) {
    const n = sorted.find((x) => isNeutral(x) && !out.includes(x) && !brands.has(x.shoe.brand))
      ?? sorted.find((x) => isNeutral(x) && !out.includes(x));
    if (n) { out[limit - 1] = n; outSlot[limit - 1] = n.shoe.uses.includes(uses[limit - 1]) ? uses[limit - 1] : null; }
  }
  return { picked: out, slot: outSlot };
}

export function recommendShoes(profile: RunnerProfile, limit = 4): RecommendResult {
  const bodyType = bodyTypeOf(profile);

  // 성별 자격(여성 전용 라스트는 여성에게만) 통과한 후보만 사용
  const scoredAll = RECOMMENDABLE
    .map((shoe) => scoreShoe(shoe, profile, bodyType))
    .filter((s) => s.eligible && !isEnded(s.shoe));

  // 예산은 '하드 필터' — 선택 시 예산 초과 모델은 후보에서 제외
  const budget = profile.budgetKrw && profile.budgetKrw > 0 ? profile.budgetKrw : null;
  const scored = budget ? scoredAll.filter((s) => price(s.shoe) <= budget) : scoredAll;
  const byRank = rankBy(cheapFirstFor(profile, budget), profile.feel);

  // 1차: 발볼 + 용도 통과
  let pool = scored.filter((s) => s.widthOk && s.useOk);
  // 2026-12-16 [검토 필요] 막 시작한 사람이 용도를 고르지 않았으면 대회 전용 신발(uses 가 racing 하나뿐)은 상위에서 뺀다.
  //   왜: 용도를 안 고르면 모든 신발이 용도 점수 없이 동점이 되고, 예산 「상관없음」은 정가 높은 순으로 동점을 풀어서(rankBy)
  //   초보 486개 프로필 전부의 상위 4켤레가 대회 전용화(최고가 599,000원)였다(engine-snapshot 2026-12-16 실측).
  //   점수(근거 정리된 가점)는 건드리지 않고, 사용자가 고른 적 없는 「대회」 용도를 초보에게 먼저 내밀지 않는 거르기만 한다.
  //   남는 후보가 2켤레 미만이면 거르지 않는다. 용도를 고르면(대회 포함) 이 거르기는 없다.
  if (profile.level === "beginner" && !profile.use) {
    const raceOnly = (x: Scored) => x.shoe.uses.length > 0 && x.shoe.uses.every((u) => u === "racing");
    const rest = pool.filter((x) => !raceOnly(x));
    if (rest.length >= 2) pool = rest;
  }

  // 2026-12-16 [자리에 없어 이렇게 정함] 추천 4켤레는 현행 모델(successor 없음)로 채우고, 현행만으로 4켤레를 못 채울 때만 이전 세대를 뒤에 붙인다.
  //   왜: hyun 님 「인기 있고 출시가 되어 있는 모델들 위주로 추천」. rankBy 의 「같은 점수면 현행 먼저」는 용도를 고르면 점수가 갈려
  //   비켜 갔다 — 용도를 고른 108프로필에서 이전 세대 칸이 일상 6% · 장거리 24% · 빠른 훈련 25% · 대회 21%(12-16 측정).
  //   목록 정렬(rankAllShoes)과 목록·상세 페이지는 그대로라 이전 세대는 거기서 볼 수 있다.
  //   되돌리기: ordered 대신 pool.sort(byRank) 를 넘기면 12-16 오전(#81) 동작이다
  const current = pool.filter((x) => !isPrevGen(x.shoe)).sort(byRank);
  const fullOrder = [...current, ...pool.filter((x) => isPrevGen(x.shoe)).sort(byRank)];
  const ordered = current.length >= limit ? current : fullOrder;

  // 고른 느낌과 맞은 원장 값을 이유 줄에 — 새 숫자 없이 labels.ts 의 말 그대로(2026-12-16)
  const feelReasons = (shoe: Shoe): string[] => {
    const hit = feelMatches(shoe, profile.feel);
    const out: string[] = [];
    if (hit.includes("soft")) out.push(`고르신 푹신한 느낌이에요. 이 신발은 ${SOFT_KO.soft}이에요`);
    if (hit.includes("firm")) out.push(`고르신 단단한 느낌이에요. 이 신발은 ${SOFT_KO.firm}이에요`);
    for (const t of ["thick", "thin"] as const) {
      if (hit.includes(t)) out.push(`고르신 ${t === "thick" ? "두꺼운" : "얇은"} 밑창이에요. 이 신발은 밑창 두께가 ${THICK_KO[t]}이에요`);
    }
    if (profile.feel?.includes("light") && shoe.weightSizeMm === LIGHT_BASIS_MM) out.push(`가벼운 순으로 봤어요. 이 신발은 ${weightText(shoe)}`);
    return out;
  };
  const toRec = (s: typeof scoredAll[0], fb: boolean): Recommendation => ({
    shoe: s.shoe, score: s.score, reasons: [...feelReasons(s.shoe), ...s.reasons],
    isFallback: fb, bodyTypeMatch: s.bodyTypeMatch,
    genderFitMatch: s.genderFitMatch, genderFitNote: s.genderFitNote,
  });

  // 「살펴본 N켤레」 — 이 사람에게 보여 줄 수 있는 후보(성별·판매 종료·예산을 거른 뒤) 수. 코드가 센다(2026-11-23)
  const everyone = scoredAll.map((x) => x.shoe);
  const analysisOf = (picked: Recommendation[]) => buildProfileComment(profile, scored.length, picked.map((r) => r.shoe), everyone);

  const moreOf = (picked: Scored[]) => fullOrder.filter((x) => !picked.includes(x)).slice(0, limit).map((x) => toRec(x, false));

  if (pool.length >= 2) {
    // 2026-12-16: 용도를 고르지 않았으면 용도별로 한 켤레씩(pickBySlots). 카드 이유 첫 줄에 어느 자리인지 적는다
    if (!profile.use) {
      const { picked, slot } = pickBySlots(ordered, profile, limit);
      const primary = picked.map((s, i) => {
        const r = toRec(s, false);
        const u = slot[i];
        return u ? { ...r, reasons: [`${SLOT_LABEL[u]}으로 골랐어요`, ...r.reasons] } : r;
      });
      const analysis = analysisOf(primary);
      analysis.notes = ["용도를 고르지 않아 용도별로 한 켤레씩 보여 드려요.", ...analysis.notes];
      return { primary, more: moreOf(picked), usedFallback: false, fallbackNote: "", analysis, bodyType };
    }
    const picked = pickTop(ordered, profile, limit);
    const primary = picked.map((s) => toRec(s, false));
    return { primary, more: moreOf(picked), usedFallback: false, fallbackNote: "", analysis: analysisOf(primary), bodyType };
  }

  // 예산 내 후보가 아예 없으면 — 솔직하게 알리고 예산 초과 근접 모델을 보여줌
  if (budget && scored.length === 0) {
    const overBudget = scoredAll
      .sort((a, b) => price(a.shoe) - price(b.shoe))
      .slice(0, limit)
      .map((s) => toRec(s, true));
    const cheapest = Math.min(...scoredAll.map((s) => price(s.shoe)));
    return {
      primary: overBudget,
      more: [],
      usedFallback: true,
      fallbackNote: `${budget.toLocaleString()}원 이하 신발은 아직 없어요. 가장 싼 신발이 약 ${cheapest.toLocaleString()}원이라 그 근처 가격으로 보여 드려요.`,
      // 여기는 싼 순서로만 골랐다 — 체중 줄(푹신한 신발부터 골랐어요)이 붙지 않게 체중을 뺀다
      analysis: buildProfileComment({ ...profile, weightKg: undefined }, scoredAll.length, overBudget.map((r) => r.shoe), everyone), bodyType,
    };
  }

  const note = pool.length === 1
    ? "조건에 꼭 맞는 신발이 1켤레뿐이라 비슷한 신발을 더 보여 드려요."
    // 2026-11-10: 영문 값('daily')이 화면에 그대로 나오던 문구를 고쳤다
    : `고른 용도와 발볼${budget ? ", 예산" : ""}에 모두 맞는 신발이 없어서 가장 가까운 순으로 보여 드려요.`;

  // 폴백도 예산은 지킴(가능할 때) — scored(예산 적용)에서 우선
  const fallback = pickTop(scored.sort(byRank), profile, limit)
    .map((s) => toRec(s, true));

  return { primary: fallback, more: [], usedFallback: true, fallbackNote: note, analysis: analysisOf(fallback), bodyType };
}

/** 근거 논문의 열쇠 — 화면의 「근거와 출처」 항목(app/shoe-finder/page.tsx 의 SRC)과 짝이다 */
export type SrcKey = "buldt2018" | "malisoux2016bjsm" | "ryan2011" | "malisoux2016ajsm" | "malisoux2020" | "malisoux2025" | "bolliger2026" | "bruneau2026" | "alexander2022";

/** 한 줄 — 「골라 드린 것 / 독자가 할 일」(pick)이 먼저, 이유(why)는 뒤에 한 문장. src 는 그 이유의 근거 */
export interface Finding { pick: string; why?: string; src: SrcKey[]; link?: { href: string; label: string } }
export interface Analysis {
  headline: string;
  findings: Finding[];
  /** 점수가 아닌 안내(여성판 보기 · 지금 아프면 진료) */
  notes: string[];
  /** 마지막 한 줄 — 신어 보고 고르기 */
  closing: Finding;
  /** 접힌 줄 「알아 두면 고르기 쉬워요」 */
  tips: Finding[];
  /** 이 화면에 나온 문장들의 근거 — 나온 순서대로, 겹치지 않게 */
  sources: SrcKey[];
}

/*
 * 내 분석 결과
 * 2026-11-23 ① hyun 님 「후킹이 너무 약하다」 → 고른 답 · 켤레 수 · 연구가 본 것
 * 2026-11-23 ② hyun 님 「신발을 고르는데 흥미가 떨어지게 하는 게 아니라 도움을 줄 수 있게」 + 가이드 글 규칙 적용:
 *   · 문장은 「골라 드린 것 / 독자가 할 일」로 시작하고 이유는 뒤에 한 문장(가이드_틀 「할 일이 먼저, 이유는 뒤」)
 *   · 연구 대상·인원은 본문에 쓰지 않고 접힌 「근거와 출처」에만(가이드_틀 「본문의 주어는 연구가 아니라 독자가 할 일」).
 *     그래서 「372명」「553명」「14명 시험」「군인」이 문장에서 빠졌다
 *   · 빼는 말을 같은 결과의 좋은 쪽으로: 「굽 차이가 작은 신발에서 부상이 많은 편」(꾸준히 뛰는 사람 HR 1.67) → 「큰 신발에서 적은 편」
 *   · 근거 한 편짜리는 「~한 편이었어요」까지만(가이드_틀 「근거의 무게는 말의 세기가 진다」)
 *   · 「먼저 골랐어요」 뒤 켤레 수는 실제로 고른 신발을 센다(11-23 실측: 평발 입력 576개 중 446개에서 안정화가 0켤레였다)
 * 판정 기록: docs/판정/추천기.jsonl
 */
const BRAND_KO: Record<string, string> = {
  Asics: "아식스", Saucony: "써코니", Brooks: "브룩스", Mizuno: "미즈노", Hoka: "호카",
  "New Balance": "뉴발란스", On: "온", Adidas: "아디다스", Puma: "푸마", Nike: "나이키",
};
const of = (k: number, n: number) => `(${n}켤레 중 ${k}켤레)`;
const isStable = (x: Shoe) => x.stability !== "neutral";
const LEVEL_NAME: Record<string, string> = { beginner: "막 시작한 단계", intermediate: "하프를 뛰어 본 단계", advanced: "기록을 줄이는 단계" };

/** 평발 줄 — 안정화 신발이 몇 켤레 들었는지에 따라 문장이 갈린다. 0켤레면 왜 없는지(용도·예산·자리)를 데이터에서 찾아 말한다 */
function flatFinding(profile: RunnerProfile, picks: Shoe[], everyone: RecommendableShoe[]): Finding {
  const k = picks.filter(isStable).length;
  const n = picks.length;
  if (k > 0) {
    const neutral = n - k;
    // 일반 신발 1켤레는 코드가 일부러 남긴 자리다(pickTop: 안정화는 많아야 limit−1). 그때만 「~있어서 넣었어요」라고 쓴다.
    // 일반 신발이 더 많을 때는 용도·발볼·브랜드 겹침 때문이라 이유를 붙이지 않고 켤레 수만 말한다(2026-11-23 화면에서 「부터 골랐어요(4켤레 중 1켤레)」가 어색했다)
    return {
      pick: neutral <= 1
        ? `평발이라 발이 안쪽으로 기우는 걸 잡아 주는 신발(안정화)부터 골랐어요${of(k, n)}.`
          + (neutral === 1 ? " 잡아 주는 느낌이 불편한 사람도 있어서 일반 신발도 1켤레 넣었어요." : "")
        : `평발이라 발이 안쪽으로 기우는 걸 잡아 주는 신발(안정화)을 ${k}켤레 넣었어요. 나머지 ${neutral}켤레는 일반 신발이에요. 잡아 주는 느낌이 불편한 사람도 있어요.`,
      why: "발이 안쪽으로 기우는 러너는 이런 신발에서 부상이 적은 편이었어요.",
      src: neutral > 0 ? ["malisoux2016bjsm", "ryan2011"] : ["malisoux2016bjsm"],
    };
  }
  // 이 용도로 나오는 안정화 신발 — 싼 순서
  const stable = everyone.filter((x) => isStable(x) && (!profile.use || x.uses.includes(profile.use))).sort((a, b) => price(a) - price(b));
  const useName = profile.use ? USE_NAME[profile.use] : "";
  if (stable.length === 0) {
    // 2026-11-23 브랜드 공식 페이지 8곳 확인(PR #30): 안정화 모델의 공식 용도는 일상 달리기·걷기·장거리뿐이었다
    return {
      pick: `${useName} 신발에는 발을 잡아 주는 기능이 들어간 모델이 없어서 그 기능 없이 골랐어요. 신어 볼 때 발바닥 안쪽이 눌리지 않는지 보세요.`,
      src: [],
    };
  }
  const c = stable[0];
  const link = { href: `/shoes/${c.id}`, label: `${BRAND_KO[c.brand] ?? c.brand} ${c.model} 보기` };
  const name = `${BRAND_KO[c.brand] ?? c.brand} ${c.model}(${price(c).toLocaleString()}원)`;
  if (profile.budgetKrw && price(c) > profile.budgetKrw) {
    return { pick: `${profile.budgetKrw.toLocaleString()}원 안에서 잘 맞는 신발로 골랐어요. 발을 잡아 주는 신발(안정화)을 원하시면 ${name}부터 있어요.`, src: [], link };
  }
  return { pick: `이번 ${n}켤레는 발을 잡아 주는 기능이 없는 신발이에요. 그 기능(안정화)을 원하시면 ${name}도 신어 보세요.`, src: [], link };
}

function buildProfileComment(profile: RunnerProfile, considered: number, picks: Shoe[], everyone: RecommendableShoe[]): Analysis {
  const picked = picks.length;
  const count = (f: (x: Shoe) => boolean) => picks.filter(f).length;
  // 고른 답 — 결과를 바꾸는 답만 적는다. 발볼·발 모양을 안 고르면 엔진이 「보통」으로 받으므로 「보통」은 적지 않는다(고른 것인지 알 수 없다)
  const answers = [
    profile.use ? USE_NAME[profile.use] : null,
    profile.footWidth === "wide" ? "넓은 발볼" : profile.footWidth === "narrow" ? "좁은 발볼" : null,
    profile.footType === "flat" ? "평발" : profile.footType === "high_arch" ? "높은 아치" : null,
    profile.level ? LEVEL_NAME[profile.level] : null,
    profile.gender === "female" ? "여성" : null,
    profile.budgetKrw ? `예산 ${profile.budgetKrw.toLocaleString()}원 이하` : null,
  ].filter(Boolean);
  const headline = answers.length
    ? `고르신 ${answers.join(" · ")}에 맞춰 ${considered}켤레 중 가장 잘 맞는 ${picked}켤레를 골랐어요.`
    : `${considered}켤레 중 가장 잘 맞는 ${picked}켤레를 골랐어요.`;

  const findings: Finding[] = [];
  if (profile.footWidth === "wide") {
    const k = count(isWideForefoot);
    findings.push(k > 0
      // Buldt & Menz 2018 — 일반 인구 연구라 「러너」라고 쓰지 않는다
      ? { pick: `발볼이 넓어서 앞쪽이 넉넉한 신발부터 골랐어요${of(k, picked)}.`, why: "폭이나 길이가 안 맞는 신발은 발 통증과 관련이 있었어요.", src: ["buldt2018"] }
      : { pick: "고르신 조건에는 앞쪽이 넉넉한 신발이 없어서 조건에 가장 잘 맞는 신발로 골랐어요. 신어 볼 때 발 앞쪽이 눌리지 않는지 보세요.", src: [] });
  }
  if (profile.footType === "flat") findings.push(flatFinding(profile, picks, everyone));
  if (profile.level === "beginner") {
    const k = count((x) => x.heelDropMm != null && x.heelDropMm <= 6);
    findings.push(k > 0
      // Malisoux 2016 AJSM 하위 집단 — 「~한 편」
      ? { pick: `이제 막 시작하셔서 앞뒤 굽 차이가 6mm 이하인 신발부터 골랐어요${of(k, picked)}.`, why: "가끔 달리는 사람은 굽 차이가 작은 신발에서 부상이 적은 편이었어요.", src: ["malisoux2016ajsm"] }
      : { pick: "고르신 조건에는 앞뒤 굽 차이가 6mm 이하인 신발이 없어서 조건에 가장 잘 맞는 신발로 골랐어요.", src: [] });
  }
  if (profile.level === "intermediate" || profile.level === "advanced") {
    const k = count((x) => x.heelDropMm != null && x.heelDropMm >= 8);
    findings.push(k > 0
      // 같은 하위 집단 결과(낮은 굽 HR 1.67)를 좋은 쪽에서 읽은 문장
      ? { pick: `꾸준히 달려 오셔서 앞뒤 굽 차이가 8mm 이상인 신발부터 골랐어요${of(k, picked)}.`, why: "꾸준히 달리는 사람은 굽 차이가 큰 신발에서 부상이 적은 편이었어요.", src: ["malisoux2016ajsm"] }
      : { pick: "고르신 조건에는 앞뒤 굽 차이가 8mm 이상인 신발이 없어서 조건에 가장 잘 맞는 신발로 골랐어요.", src: [] });
  }

  if (softFirst(profile)) {
    // Malisoux 2020 AJSM, 가벼운 쪽 하위 집단 — 「~한 편」. 푹신한 편이 한 켤레도 없으면 이 줄을 넣지 않는다(문장과 화면이 어긋나지 않게)
    const k = count((x) => x.softness === "soft");
    if (k > 0) findings.push({ pick: `체중이 가벼운 편이라 푹신한 신발부터 골랐어요${of(k, picked)}.`, why: "체중이 가벼운 러너는 푹신한 신발에서 부상이 적은 편이었어요.", src: ["malisoux2020"] });
  }

  const notes: string[] = [];
  if (profile.gender === "female") notes.push("여성용이 따로 나오는 신발은 여성용 무게와 발볼로 보여 드려요.");
  const injuries = (profile.injuryHistory ?? []).filter((i) => i !== "none");
  if (injuries.length) {
    const EASY: Record<string, string> = { knee: "무릎", ankle: "발목", achilles: "종아리·뒤꿈치 위", plantar: "발바닥" };
    notes.push(`다친 적 있는 곳(${injuries.map((i) => EASY[i] ?? INJURY_LABEL[i]).join("·")})이 지금 아프다면 신발보다 병원 진료가 먼저예요.`);
  }

  // Malisoux 2025 — 편안함을 따로 잰 게 아니라 신발 전체 평가라 「가장 마음에 든」. 2차 분석이라 「~한 편」
  const closing: Finding = { pick: "마지막엔 신어 보고 가장 편한 걸 고르세요.", why: "신은 신발이 가장 마음에 든 러너들이 부상이 적은 편이었어요.", src: ["malisoux2025"] };

  // 알아 두면 고르기 쉬워요 — 「점수에 넣지 않은 것」(11-23 ①)을 독자가 할 일로 바꿨다. 자기 답과 상관있는 줄만 보인다
  const tips: Finding[] = [];
  if (profile.footType !== "flat") {
    // Malisoux 2016 BJSM 하위 집단: 발이 안쪽으로 기울지 않은 러너는 차이가 뚜렷하지 않았다. 군인 시험(Knapik)은 러너가 아니라 쓰지 않는다
    tips.push({ pick: "아치가 높거나 보통이면 신발 종류보다 발볼·용도·신었을 때 느낌으로 고르면 돼요.", why: "발이 안쪽으로 기울지 않은 러너는 발을 잡아 주는 신발을 신어도 부상 차이가 뚜렷하지 않았어요.", src: ["malisoux2016bjsm"] });
  }
  if (profile.level === "beginner" || !profile.level) {
    // Bolliger 2026(천천히 달려도 산소 비용이 낮음) + Bruneau 2026(뼈 피로 부상과 관련된 움직임이 조금 늘어남 — 부상을 센 연구는 아님)
    tips.push({ pick: "처음이라면 평소에는 쿠션화로 달리고, 카본화(밑창에 탄소 판이 든 신발)는 대회나 빠르게 달리는 날에 조금씩 섞어 쓰세요.", why: "카본화는 천천히 달려도 힘이 덜 들었지만, 뼈에 부담이 가는 움직임이 조금 늘었다는 시험도 있어요.", src: ["bolliger2026", "bruneau2026"] });
  }
  // Alexander 2022 — 신발이 무릎 부상 위험을 바꾸지 않았다(확실성 매우 낮음~낮음)라 「결과가 나오지 않았어요」
  tips.push({ pick: "무릎이 신경 쓰이면 신발 종류보다 신었을 때 편한지를 기준으로 고르세요.", why: "신발 종류가 무릎 부상 위험을 바꾼다는 결과는 나오지 않았어요.", src: ["alexander2022"] });

  const sources = [...new Set([...findings, closing, ...tips].flatMap((f) => f.src))];
  return { headline, findings, notes, closing, tips, sources };
}

/**
 * 전 신발을 이 프로필 기준으로 줄 세운다 — `/shoes` 「내 조건으로 보기」 (2026-09-16)
 *
 * `recommendShoes` 는 4개(2026-11-23 전에는 3개)를 고르는 함수라 조건 밖 신발을 버린다. 목록은 **버리지 않고 나눈다** —
 * 조건에 맞는 것(발볼·용도·예산 통과)을 점수순으로 먼저, 나머지는 뒤에 따로.
 * 점수와 이유는 `recommendShoes` 와 **같은 `scoreShoe`** 를 쓴다. 두 화면이 다른 순서를 내면 안 된다.
 */
export function rankAllShoes(
  profile: RunnerProfile
): { id: string; score: number; rawScore: number; reason: string | null; fits: boolean; discontinued: boolean }[] {
  const bodyType = bodyTypeOf(profile);
  const budget = profile.budgetKrw && profile.budgetKrw > 0 ? profile.budgetKrw : null;
  const byRank = rankBy(cheapFirstFor(profile, budget), profile.feel);
  return RECOMMENDABLE.map((shoe) => scoreShoe(shoe, profile, bodyType))
    .filter((s) => s.eligible)
    .sort(byRank)
    .map((s) => ({
      // 목록은 여성판을 공용판 카드 하나로 보여 준다 — 여성판 점수는 공용판 카드 자리로 (2026-11-23)
      id: s.shoe.variantOf ?? s.shoe.id,
      score: s.score,
      // 순위 점수 — 보이는 score(%)는 반올림·상한·폭 모름 보정 때문에 같아도 순위 점수가 다를 수 있다. 검사(check-engine)가 동점을 이 값으로 가린다
      rawScore: s.rawScore,
      // 모든 카드가 「체형에 최적화」로 같아 보이지 않게, 체형 말고 다른 이유가 있으면 그걸 먼저 낸다
      reason: s.reasons[0] ?? null,
      // 2026-12-16 단종(isDiscontinued)은 빼지 않고 맨 뒤 — 「조건에 맞음」에 넣지 않는다(살 수 없어서). 상세·목록에서는 정보로 볼 수 있다
      fits: !isEnded(s.shoe) && s.widthOk && s.useOk && (!budget || price(s.shoe) <= budget),
      discontinued: isEnded(s.shoe),
    }))
    .sort((a, b) => Number(a.discontinued) - Number(b.discontinued) || Number(b.fits) - Number(a.fits) || b.score - a.score);
}
