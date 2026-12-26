import type { FeelPref, FootType, FootWidth, RunnerProfile, ShoeUse } from "./types";

/**
 * 신발 찾기 폼의 선택지와 저장 형식 — `/shoe-finder` 와 `/shoes`(내 조건으로 보기)가 같이 쓴다.
 * 2026-09-16 에 `app/shoe-finder/page.tsx` 에서 옮겼다. 두 곳이 다른 표를 쓰면 같은 답에 다른 결과가 나온다.
 */

// ── 범위 선택 옵션 (체형 8분류 — 자체 설계 구간) ──────────
export type HeightRange = "small" | "mid" | "tall";
export type WeightRange = "very_light" | "light" | "mid_w" | "heavy";

export const HEIGHT_OPTIONS: { value: HeightRange; label: string; cm: number; desc: string }[] = [
  { value: "small", label: "163cm 이하", cm: 160, desc: "발이 땅에 닿는 느낌 살리는 신발이 잘 맞아요" },
  { value: "mid",   label: "164 – 177cm", cm: 171, desc: "균형 잡힌 쿠션과 반응성" },
  { value: "tall",  label: "178cm 이상", cm: 182, desc: "충격 흡수가 우선인 신발" },
];

// 2026-10-06: 체중별 쿠션 문구(「두꺼운 쿠션이 무릎을 지켜줘요」 등)를 비웠다. 무거울수록 쿠션이라는 점수를 껐기
// 때문이다(recommend.ts v4). 2026-12-26 부터 60kg 이하 구간만 푹신한 편 신발을 조금 먼저 보여 준다(recommend.ts softFirst).
export const WEIGHT_OPTIONS: Record<HeightRange, { value: WeightRange; label: string; kg: number; desc: string }[]> = {
  small: [
    { value: "very_light", label: "50kg 미만", kg: 45,  desc: "" },
    { value: "light",      label: "50 – 55kg", kg: 52,  desc: "" },
    { value: "mid_w",      label: "56 – 75kg", kg: 65,  desc: "" },
    { value: "heavy",      label: "76kg 이상", kg: 82,  desc: "" },
  ],
  mid: [
    { value: "very_light", label: "50kg 미만", kg: 46,  desc: "" },
    { value: "light",      label: "50 – 60kg", kg: 55,  desc: "" },
    { value: "mid_w",      label: "61 – 80kg", kg: 70,  desc: "" },
    { value: "heavy",      label: "81kg 이상", kg: 87,  desc: "" },
  ],
  tall: [
    { value: "light", label: "85kg 이하", kg: 77,  desc: "" },
    { value: "heavy", label: "86kg 이상", kg: 93,  desc: "" },
  ],
};

export const FOOT_OPTIONS: { id: string; category: "width" | "type"; label: string; desc: string; width?: FootWidth; footType?: FootType }[] = [
  { id: "narrow",     category: "width", label: "좁은 발볼",       desc: "신발이 항상 헐렁한 편",             width: "narrow" },
  { id: "normal",     category: "width", label: "보통 발볼",       desc: "대부분의 신발이 잘 맞아요",           width: "normal" },
  { id: "wide",       category: "width", label: "넓은 발볼 2E/4E", desc: "신발 옆이 자주 눌리거나 물집 생겨요", width: "wide" },
  { id: "flat",       category: "type",  label: "평발",            desc: "발이 안쪽으로 쏠리는 편이에요",       footType: "flat" },
  { id: "neutral",    category: "type",  label: "중립 아치",       desc: "특별한 지지대 없어도 괜찮아요",       footType: "neutral" },
  { id: "high_arch",  category: "type",  label: "높은 아치",       desc: "발바닥 가운데가 뜨는 편이에요",       footType: "high_arch" },
];

export const USES: { value: ShoeUse; label: string }[] = [
  { value: "daily",  label: "데일리 (매일 달리기)" },
  { value: "long",   label: "장거리 (하프·풀 마라톤)" },
  { value: "tempo",  label: "템포 / 인터벌" },
  { value: "racing", label: "레이싱 (기록 단축)" },
];

export const USE_LABEL: Record<ShoeUse, string> = { daily: "데일리", long: "장거리", tempo: "템포", racing: "레이싱" };
/** 추천기 질문·결과에 쓰는 용도 이름 — 처음 달리는 사람이 읽는 말(2026-11-10). 질문 칩과 결과 문장이 같은 말을 쓰게 한 곳에 둔다(2026-11-23) */
export const USE_NAME: Record<ShoeUse, string> = { daily: "일상 달리기", long: "장거리", tempo: "빠른 훈련", racing: "대회용" };
export const STABILITY_LABEL = { neutral: "중립", stability: "안정화", motion_control: "모션컨트롤" } as const;

export const STORAGE_KEY = "ddaiga:lastProfile";

export type SavedProfile = {
  g: string; h: string; w: string; f: string[]; u: string; b: number;
  lv: string; d: string; inj: string[]; t: number;
  /** 좋아하는 신발 느낌(2026-12-16) — 그 전에 저장된 답에는 없다 */
  fe?: string[];
};

/**
 * 「좋아하는 신발 느낌은?」 버튼 (2026-12-16 hyun 님: 질문 하나, 버튼만). 원장 값과 맞춰 볼 수 있는 것만 둔다.
 * 「단단」도 둔다(2026-12-16 hyun 님: 단단한 걸 좋아할 수 있다). 현행 추천 후보 123켤레 중 단단한 편은 9켤레뿐이라
 *   누르면 그 9켤레가 같은 점수 안에서 앞으로 온다 — 푹신함 값이 더 채워지면 늘어난다
 */
export const FEEL_OPTIONS: { value: FeelPref; label: string }[] = [
  { value: "soft", label: "푹신" },
  { value: "firm", label: "단단" },
  { value: "light", label: "가벼움" },
  { value: "thick", label: "두꺼움" },
  { value: "thin", label: "얇음" },
];
/** 서로 반대라 함께 고를 수 없는 짝 — 한쪽을 누르면 다른 쪽이 풀린다 */
export const FEEL_OPPOSITE: Partial<Record<FeelPref, FeelPref>> = { soft: "firm", firm: "soft", thick: "thin", thin: "thick" };
/** 고른 느낌 정리 — 선택지 밖 값은 버리고, 반대 짝(푹신·단단, 두꺼움·얇음)이 함께 있으면 나중 것만. 그래서 많아야 3개(느낌 1 · 두께 1 · 가벼움) */
export function cleanFeel(v: unknown): FeelPref[] {
  const arr = (Array.isArray(v) ? v : []).filter((x): x is FeelPref => FEEL_OPTIONS.some((o) => o.value === x));
  return arr.filter((x, i) => arr.indexOf(x) === i && !arr.slice(i + 1).includes(FEEL_OPPOSITE[x] as FeelPref));
}

/**
 * 저장된 답 → 추천 입력. 키·체중은 안 골랐으면 비워 둔다(2026-12-26). 고른 값이 선택지 밖이면 null.
 * 폼과 **같은 규칙**이다(발볼 미선택 = 보통, 아치 미선택 = 중립).
 */
export function profileFromSaved(p: SavedProfile): RunnerProfile | null {
  const h = HEIGHT_OPTIONS.find((o) => o.value === p.h);
  const w = h ? WEIGHT_OPTIONS[h.value].find((o) => o.value === p.w) : undefined;
  if ((p.h !== "" && !h) || (p.w !== "" && !w)) return null;
  const f = Array.isArray(p.f) ? p.f : [];
  const width: FootWidth = FOOT_OPTIONS.find((o) => o.category === "width" && f.includes(o.id))?.width ?? "normal";
  const type: FootType = FOOT_OPTIONS.find((o) => o.category === "type" && f.includes(o.id))?.footType ?? "neutral";
  return {
    heightCm: h?.cm,
    weightKg: w?.kg,
    footWidth: width,
    footType: type,
    use: (p.u || undefined) as ShoeUse | undefined,
    gender: (p.g || undefined) as RunnerProfile["gender"],
    budgetKrw: p.b || undefined,
    level: (p.lv || undefined) as RunnerProfile["level"],
    distance: (p.d || undefined) as RunnerProfile["distance"],
    injuryHistory: Array.isArray(p.inj) && p.inj.length ? (p.inj as RunnerProfile["injuryHistory"]) : undefined,
    feel: cleanFeel(p.fe).length ? cleanFeel(p.fe) : undefined,
  };
}

/**
 * 지난 추천 저장값의 기한 (2026-12-03 hyun 님 지시: 30일). 「다시 보기」는 이 브라우저에만 남은 답을 다시 쓰는 것이라
 * 오래 두지 않는다. 처리방침에도 같은 기한을 적었다(app/privacy). /shoe-finder 와 /shoes 가 이 함수 하나로 읽는다.
 */
export const SAVED_PROFILE_DAYS = 30;

/**
 * 저장된 답을 읽는다. t(저장 시각)가 없거나 · 숫자가 아니거나 · 미래이거나 · 30일을 넘었거나 · 키·체중이 선택지 밖이거나(안 고른 빈 값은 괜찮다) ·
 * JSON 이 깨졌으면 **지우고** null. 저장소가 막힌 브라우저도 null.
 */
export function readSavedProfile(now: number = Date.now()): SavedProfile | null {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  let p: SavedProfile | null = null;
  try {
    const v = JSON.parse(raw) as SavedProfile;
    const t = v && typeof v === "object" ? v.t : undefined;
    const fresh = typeof t === "number" && Number.isFinite(t) && t > 0 && t <= now && now - t <= SAVED_PROFILE_DAYS * 86_400_000;
    if (fresh && profileFromSaved(v)) p = v;
  } catch {
    /* 깨진 값 — 아래에서 지운다 */
  }
  if (!p) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* 지우지 못해도 보여 주지는 않는다 */
    }
  }
  return p;
}

/** 저장된 답을 사람이 읽는 한 줄로 */
export function describeSaved(p: SavedProfile): string {
  const h = HEIGHT_OPTIONS.find((o) => o.value === p.h);
  const w = h ? WEIGHT_OPTIONS[h.value].find((o) => o.value === p.w) : undefined;
  const feet = (Array.isArray(p.f) ? p.f : []).map((id) => FOOT_OPTIONS.find((o) => o.id === id)?.label).filter(Boolean);
  return [h?.label, w?.label, ...feet, p.u ? USE_LABEL[p.u as ShoeUse] : null].filter(Boolean).join(" · ");
}

/**
 * 스펙 이름 옆에 붙이는 한 줄 뜻 (2026-11-18).
 *
 * 추천 결과의 「세부 스펙」 칸은 이름과 값만 있어서 처음 보는 사람이 뜻을 알 수 없었고,
 * 용어 설명은 비교표 아래 접힌 곳에만 있었다. 뜻을 **값 바로 옆**에 두고, 두 화면이 이 문구를 같이 쓴다.
 * 좋다·나쁘다는 적지 않는다 — 드롭·두께가 부상에 어느 쪽이 유리한지는 이 사이트가 확인하지 못했다
 * (app/compare/[slug] 의 2026-10-12 주석과 같은 이유). 무엇을 잰 값인지만 말한다.
 */
export const SPEC_HELP = {
  heelDrop: "뒤꿈치가 앞발보다 높은 정도",
  stack: "뒤꿈치 쪽 밑창 두께",
  weight: "한 짝 무게 · mm 는 잰 신발 사이즈",
  softness: "밑창을 눌렀을 때 들어가는 정도",
  stability: "발이 안쪽으로 쏠리는 걸 잡는 구조가 있는지",
  priceEstimated: "달러 정가로 추산",
  priceKnown: "할인·쿠폰 적용 전 가격",
} as const;

