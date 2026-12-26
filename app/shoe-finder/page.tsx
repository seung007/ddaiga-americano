"use client";

import ShoeCompareSpecs, { COMPARE_BUTTON_COLORS } from "@/components/ShoeCompareSpecs";
import ShoeSideProfile from "@/components/ShoeSideProfile";
import { SELLER_NOTE } from "@/lib/site";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, History, Search, TriangleAlert, Store, ShoppingCart } from "lucide-react";
import AffiliateNotice from "@/components/AffiliateNotice";
import ChipRow, { Why } from "@/components/finder/ChipRow";
import { affiliateFor, pickTwoBuyLinks, resolveBuyLinks } from "@/lib/shoes/affiliate";
import { photoSrc } from "@/lib/shoes/photos";
import { shoePlaceholder } from "@/lib/shoes/placeholder";
import { SHOES } from "@/lib/shoes/data";
import { recommendShoes } from "@/lib/shoes/recommend";
import type { Finding, SrcKey } from "@/lib/shoes/recommend";
import { Ref, Sources, Src } from "@/components/guide/Read";
import { BODY_TYPE_LABEL, KR_AVAILABILITY_LABEL } from "@/lib/shoes/types";
import type { FeelPref, FootType, FootWidth, Gender, InjuryArea, Recommendation, RunDistance, RunnerLevel, Shoe, ShoeUse } from "@/lib/shoes/types";
import {
  FOOT_OPTIONS, HEIGHT_OPTIONS, readSavedProfile, STABILITY_LABEL, STORAGE_KEY, USE_LABEL, USE_NAME, USES, WEIGHT_OPTIONS,
  type HeightRange, type SavedProfile, type WeightRange, SPEC_HELP, FEEL_OPTIONS, FEEL_OPPOSITE, cleanFeel } from "@/lib/shoes/profileOptions";
import FeedbackForm from "@/components/FeedbackForm";
import { finderEvent, knownShoeIds, sendFinderAction, sendFinderRun, setStatsOff, statsOff } from "@/lib/finderStats";
import { stackText, dropText, weightText, feelText, SOFT_KO, NONE, priceText, shownPrice, priceKrwOf, widthHelp, widthWords } from "@/lib/shoes/labels";
/** 정렬 가격 — 화면 숫자와 같은 값(2026-12-16 판매처 파일 포함). 추천 후보는 모두 값이 있다 */
const krwOf = (s: Shoe): number => priceKrwOf(s) ?? s.priceKrw ?? 0;

// 옵션표·저장 프로필·GA 헬퍼는 `/shoes`(내 조건으로 보기)와 같이 쓰려고 lib 로 옮겼다 (2026-09-16).

/*
 * 2026-11-10 — 8화면을 4화면으로 묶었다. **질문 8개는 그대로다.**
 *
 * 운영자 판단: 한 화면에 질문 하나씩 8번 넘기다 보면 방문자가 중간에 그만둔다. 질문을 빼면 추천 품질이 떨어지니
 * 질문은 두고 화면 수만 줄인다. ⚠️ 이탈이 화면 수 때문인지는 잰 적이 없다(아래 GA 주석) — 측정이 아니라 운영자 결정이다.
 * 2026-09-14 STEP 0 주석에 「Warby Parker·ThirdLove 도 8단계라 길이는 문제가 아니다」라고 적었는데,
 * 그건 남의 성공 사례였지 우리 이탈을 잰 것이 아니었다. 그 주석은 지웠다.
 *
 * 화면별 질문 (값·필수 여부는 바꾸지 않았다. 필수 = 용도·키·체중):
 *   0 어떻게 달려요?       용도(필수) · 경험 · 주간 거리
 *   1 몸에 대해 알려 주세요  성별 · 키(필수) · 체중(필수)
 *   2 발은 어떤가요?        발볼 · 발바닥 모양
 *   3 아픈 곳과 예산        부상 이력 · 예산 → 제출
 *
 * 같은 날 1화면의 「빠르게 시작」 프리셋 4개(2026-10-13)도 걷었다. 운영자가 「직접 고르기」와 뭐가 다르냐고 물었다 —
 * 한 화면에 고르는 방식이 두 개라 오히려 고를 게 많아 보였다.
 */

/**
 * 화면에 보이는 선택지 이름은 처음 달리는 사람이 읽을 수 있는 말로 쓴다(2026-11-10).
 * 값(value)은 공유 URL·저장 프로필·추천 엔진이 쓰므로 바꾸지 않았다. 이름만 바꿨다.
 */
const USE_OPTIONS: { value: ShoeUse; label: string }[] = (["daily", "long", "tempo", "racing"] as const).map((value) => ({ value, label: USE_NAME[value] }));

// ── PRD F-01 추가 문항 옵션 ────────────────────────────────────────
const BUDGETS: { value: number; label: string }[] = [
  { value: 0,      label: "상관없음" },
  { value: 150000, label: "15만원 이하" },
  { value: 200000, label: "20만원 이하" },
  { value: 250000, label: "25만원 이하" },
];

// ── PRD F-01 추가 문항: 경험 · 주간 거리 · 부상 이력 ──────────────
// 2026-11-10: 「입문·중급·숙련」은 기준을 따로 읽어야 해서, 그 기준(예전 설명 문구)을 이름으로 올렸다.
const LEVEL_OPTIONS: { value: RunnerLevel; label: string }[] = [
  { value: "beginner",     label: "이제 막 시작했어요" },     // 예전 설명: 5km를 편하게 달린 적 없어요
  { value: "intermediate", label: "하프까지 뛰어 봤어요" },   // 예전 설명: 5km는 쉽게, 하프마라톤도 완주했어요
  { value: "advanced",     label: "기록을 줄이는 중이에요" }, // 예전 설명: 하프 이상 꾸준히, 기록 단축 중
];

const DISTANCE_OPTIONS: { value: RunDistance; label: string }[] = [
  { value: "short", label: "10km 미만" },
  { value: "mid",   label: "10~30km" },
  { value: "long",  label: "30km 이상" },
];

const INJURY_OPTIONS: { value: InjuryArea; label: string }[] = [
  { value: "none",     label: "없어요" },
  { value: "knee",     label: "무릎" },
  { value: "ankle",    label: "발목" },
  { value: "achilles", label: "종아리·뒤꿈치 위" },
  { value: "plantar",  label: "발바닥" },
];

/** 발 특성 칩 이름 — FOOT_OPTIONS(lib) 의 「넓은 발볼 2E/4E」「중립 아치」는 처음 보는 사람이 읽기 어렵다 */
const FOOT_CHIP: Record<string, string> = {
  narrow: "좁아요", normal: "보통이에요", wide: "넓어요",
  flat: "평발 쪽이에요", neutral: "보통이에요", high_arch: "아치가 높아요",
};
/** 결과 화면 조건 칩·홈 안내 줄에 쓰는 이름 */
const FOOT_NAME: Record<string, string> = {
  narrow: "좁은 발볼", normal: "보통 발볼", wide: "넓은 발볼",
  flat: "평발 쪽", neutral: "보통 아치", high_arch: "높은 아치",
};

type SortKey = "score" | "price_asc" | "price_desc";

const SCREENS = ["어떻게 달려요?", "몸에 대해 알려 주세요", "발은 어떤가요?", "아픈 곳과 예산"];
const TOTAL_STEPS = SCREENS.length;

/**
 * 결과 화면의 조건 칩 — 질문 하나에 칩 하나, 누르면 그 질문이 있는 화면이 열린다.
 * `label` 은 GA `recommend_inline_edit` 의 field 값이다. 8화면 시절과 같은 이름을 써서 이전 기록과 이어 본다.
 */
const FIELDS: { label: string; screen: number }[] = [
  { label: "용도", screen: 0 },
  { label: "경험·거리", screen: 0 },
  { label: "성별", screen: 1 },
  { label: "키", screen: 1 },
  { label: "체중", screen: 1 },
  { label: "발 특성", screen: 2 },
  { label: "느낌", screen: 2 },
  { label: "부상 이력", screen: 3 },
  { label: "예산", screen: 3 },
];

// ── 재방문 · 공유: 프로필 저장/복원 ─────────────────────────────


/** 병원 진료 안내인가 — 「내 분석 결과」를 접어도 이 문장은 늘 보인다. 문장은 recommend.ts buildProfileComment 의 notes */
const isClinicNote = (note: string) => /병원|진료/.test(note);

/** 내 분석 결과의 한 줄 — 골라 드린 것/할 일(굵게)이 먼저, 이유는 뒤 */
function FindingLine({ f }: { f: Finding }) {
  return (
    <li className="break-keep text-sm leading-relaxed">
      <p className="font-medium text-blue-900">{f.pick}</p>
      {f.why && <p className="text-blue-800">{f.why}</p>}
      {f.link && (
        <Link href={f.link.href} className="mt-1 inline-flex min-h-11 items-center font-medium text-blue-900 underline underline-offset-2">
          {f.link.label} ›
        </Link>
      )}
    </li>
  );
}

/*
 * 근거와 출처 항목 — recommend.ts 의 SrcKey 와 짝. 서식은 가이드 글과 같다(가이드_틀: 「저자 (연도)」 확인한 결과 / <Ref>학술지 · 링크</Ref>).
 * 연구 대상·인원은 여기에만 쓴다. 숫자와 판정은 docs/판정/추천기.jsonl. 권·호·쪽은 확인한 것만 적었다.
 */
const A = { target: "_blank", rel: "noopener noreferrer" } as const;
const SRC: Record<SrcKey, (n: number) => React.ReactNode> = {
  buldt2018: (n) => (<Src n={n}>
    <strong>Buldt &amp; Menz (2018)</strong> 연구 18편을 모은 리뷰예요. 참가자의 63~72%가 발 폭이나 길이에 맞지 않는 신발을 신었고, 맞지 않는 신발은 발 통증과 관련이 있었어요. 달리는 사람만 본 연구는 아니에요.
    <Ref>J Foot Ankle Res · <a href="https://pubmed.ncbi.nlm.nih.gov/30065787/" {...A}>PubMed</a></Ref>
  </Src>),

  malisoux2016bjsm: (n) => (<Src n={n}>
    <strong>Malisoux et al. (2016)</strong> 러너 372명을 6개월 지켜본 시험이에요. 발을 잡아 주는 신발을 신은 사람들이 부상이 적었고, 효과는 발이 안쪽으로 기우는 사람에게서 보였어요. 그렇지 않은 발은 차이가 뚜렷하지 않았어요.
    <Ref>Br J Sports Med 50(8):481-487 · <a href="https://pubmed.ncbi.nlm.nih.gov/26746907/" {...A}>PubMed</a></Ref>
  </Src>),

  ryan2011: (n) => (<Src n={n}>
    <strong>Ryan et al. (2011)</strong> 여성 러너 81명이 13주 동안 하프 마라톤을 준비한 시험이에요. 발이 안쪽으로 기우는 사람은 안정화 신발에서 달릴 때 통증이 더 컸어요.
    <Ref>Br J Sports Med 45(9):715-721 · <a href="https://doi.org/10.1136/bjsm.2009.069849" {...A}>원문</a></Ref>
  </Src>),

  malisoux2016ajsm: (n) => (<Src n={n}>
    <strong>Malisoux et al. (2016)</strong> 러너 553명을 6개월 지켜본 시험이에요. 전체로는 굽 차이와 부상이 관계없었어요. 지난 1년 동안 달린 기간이 6개월 미만인 사람은 굽 차이가 작은 신발에서, 6개월 이상인 사람은 큰 신발에서 부상이 적은 편이었어요.
    <Ref>Am J Sports Med · <a href="https://pubmed.ncbi.nlm.nih.gov/27501833/" {...A}>PubMed</a></Ref>
  </Src>),

  malisoux2025: (n) => (<Src n={n}>
    <strong>Malisoux et al. (2025)</strong> 러너 527명을 6개월 지켜본 시험을 다시 분석했어요. 신은 신발을 가장 좋게 평가한 사람들이 부상이 적은 편이었어요.
    <Ref>Eur J Sport Sci · <a href="https://pubmed.ncbi.nlm.nih.gov/41122014/" {...A}>PubMed</a></Ref>
  </Src>),

  bolliger2026: (n) => (<Src n={n}>
    <strong>Bolliger et al. (2026)</strong> 14명이 시속 7.5~12km로 달린 시험이에요. 카본화를 신었을 때 산소를 덜 썼어요.
    <Ref>Sports Med Open · <a href="https://pubmed.ncbi.nlm.nih.gov/41703164/" {...A}>PubMed</a></Ref>
  </Src>),

  bruneau2026: (n) => (<Src n={n}>
    <strong>Bruneau et al. (2026)</strong> 엘리트 선수 23명이 세 가지 신발로 달린 시험이에요. 카본화에서 뼈 피로 부상과 관련된 움직임이 조금 늘었어요. 부상을 센 연구는 아니에요.
    <Ref>PM&amp;R · <a href="https://doi.org/10.1002/pmrj.70153" {...A}>원문</a></Ref>
  </Src>),

  alexander2022: (n) => (<Src n={n}>
    <strong>Alexander et al. (2022)</strong> 달리기 무릎 부상을 다룬 시험들을 모은 리뷰예요. 예방 시험 17건에서 신발 종류는 무릎 부상 위험을 바꾸지 않았어요. 근거의 확실성은 낮아요.
    <Ref>Br J Sports Med · <a href="https://pubmed.ncbi.nlm.nih.gov/36150753/" {...A}>PubMed</a></Ref>
  </Src>),
};

/**
 * 구매 링크 클릭 — GA 이벤트와 통계 「이후 행동」을 같이 보낸다(통계를 끈 브라우저는 둘 다 안 보냄).
 * 제휴 링크 클릭을 따로 셀 수 있어야 수익 파이프가 실제로 도는지 잰다.
 */
function buyClick(shoe: Shoe, link: { label: string; isAffiliate?: boolean }) {
  finderEvent("buy_link_click", {
    shoe: `${shoe.brand} ${shoe.model}`,
    store: link.label,
    affiliate: link.isAffiliate ? "yes" : "no",
  });
  sendFinderAction("buy_click", shoe.id);
}

export default function ShoeFinderPage() {
  const [gender,    setGender]    = useState<Gender | "">("");
  const [heightRange, setHeightRange] = useState<HeightRange | "">("");
  const [weightRange, setWeightRange] = useState<WeightRange | "">("");
  const [footSelections, setFootSelections] = useState<string[]>([]);
  const [use,       setUse]       = useState<ShoeUse | "">("");
  const [budget,    setBudget]    = useState<number>(0);
  const [submitted, setSubmitted] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sortKey,   setSortKey]   = useState<SortKey>("score");
  const [error,     setError]     = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  /**
   * 결과 화면에서 조건을 고쳐보는 모드. 값은 열린 **화면** 번호(0~3), null이면 평소의 마법사.
   *
   * 이게 없을 때는 예산 하나 바꾸려고 「조건 다시 고르기」로 처음부터 다시 돌아야 했다.
   * 추천 결과는 이미 useMemo라 입력이 바뀌면 자동으로 다시 계산되므로,
   * `submitted`만 유지하면 재제출 없이 결과가 그 자리에서 갱신된다.
   */
  const [editingStep, setEditingStep] = useState<number | null>(null);
  const [level,     setLevel]     = useState<RunnerLevel | "">("");
  const [distance,  setDistance]  = useState<RunDistance | "">("");
  const [injuries,  setInjuries]  = useState<InjuryArea[]>([]);
  const [feel,      setFeel]      = useState<FeelPref[]>([]);
  /** 「조건에 맞는 신발 더 보기」를 펼친 추천(4켤레 id 묶음) — 조건을 고쳐 추천이 바뀌면 저절로 접힌다 */
  const [moreOpenFor, setMoreOpenFor] = useState<string | null>(null);
  /** 「내 분석 결과」를 펼쳤나 — 기본은 접힘 (2026-12-24 hyun 님) */
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [savedProfile, setSavedProfile] = useState<SavedProfile | null>(null);
  /**
   * 2026-12-03 신발 찾기 통계(lib/finderStats.ts). 페이지를 연 뒤 **첫 결과에서만 한 줄** 보낸다.
   *   직접 답함·홈 카드에서 옴 → answered · 옛 공유 주소(?h=&w=) → shared_view(용도·신발만) ·
   *   「지난 추천 다시 보기」 → 안 보냄(같은 사람을 두 번 센다) · 조건을 고쳐 다시 받음 → 안 보냄
   * 무엇으로 보낼지는 결과가 나오기 전에 statsKindRef 에 정하고, 결과가 처음 나올 때 보낸다(추천된 신발 id 가 그때 정해진다).
   */
  const statsKindRef = useRef<"answered" | "shared_view" | null>(null);
  const firstResultSeenRef = useRef(false);
  /** 새 공유 주소(?r=신발id,…&u=용도)로 들어온 친구 화면. 친구의 몸 정보는 주소에 없다 */
  const [sharedView, setSharedView] = useState<{ ids: string[]; use: ShoeUse | "" } | null>(null);
  /** 「통계에 포함하지 않기」 — 첫 화면과 마지막 화면의 두 줄이 같은 값을 보게 페이지에 둔다 */
  const [noStats, setNoStats] = useState(false);
  function toggleNoStats() {
    const next = !noStats;
    setStatsOff(next);
    setNoStats(next);
  }

  /**
   * 퍼널 계측용 플래그.
   *
   * 완주율을 계산하려면 분모가 필요한데 지금까지 그게 없었다. session_start를 분모로 쓰면
   * /shoe-finder를 밟지도 않은 세션이 전부 들어가 값이 무의미해진다.
   * recommend_form_start를 심어 "폼을 실제로 시작한 사람" 대비 완주율을 재도록 한다.
   *
   * ⚠️ 2026-11-10 화면을 8개 → 4개로 줄였다. `recommend_form_start` 는 여전히 「첫 화면에서 다음을 누른 순간」인데,
   * 첫 화면에 이제 질문이 셋(용도·경험·거리)이다. 시작의 무게와 완주까지의 화면 수가 둘 다 바뀌었으므로
   * **2026-11-10 이전과 이후의 시작→완주 비율·elapsed_sec 를 한 줄로 이어 비교하지 않는다.**
   */
  const startFiredRef = useRef(false);
  const completeFiredRef = useRef(false);

  /**
   * ⚠️ 2026-09-22 — **`start` 가 `complete` 보다 적은 진짜 이유를 찾았다.**
   *
   * GA4 28일(8/25~9/21) 실측:
   *   recommend_form_complete  13건 / 사용자 11명
   *   recommend_form_start     12건 / 사용자 10명
   * 시작 없이 완주할 수는 없다. 2026-09-01 에는 이걸 **gtag 로드 타이밍** 탓으로 보고
   * `lib/gtag.ts` 에 큐를 넣었다. 큐는 들어갔는데 **역전이 그대로다.** 원인이 딴 데 있었다.
   *
   * 실제 경로:
   *   ① 공유 URL(`?h=..&w=..`)이나 「지난 추천 다시보기」로 들어오면
   *      `applyProfile(p, true)` 가 `setSubmitted(true)` 를 바로 때린다 — **결과 화면부터 시작한다**
   *   ② `goNext()` 를 한 번도 안 거쳤으므로 `recommend_form_start` 는 **발화하지 않는다**
   *   ③ 그 상태에서 인라인 편집하고 다시 제출하면 `handleSubmit` → **`complete` 만 찍힌다**
   *
   * 같은 기간 `recommend_inline_edit` 이 2건 / 사용자 1명으로 관측된다. 차이도 사용자 1명이다.
   *
   * 고치는 방법으로 「`handleSubmit` 에서도 `start` 를 쏜다」는 **안 된다** —
   * 그러면 start ≈ complete 가 돼서 완주율이 항상 100% 가 되고 지표가 죽는다.
   * 대신 **완주가 어느 경로로 들어왔는지**를 붙인다. 분모를 `entry=form` 으로 좁혀서 계산한다.
   *
   * `from` 을 쓰는 이유: GA4 맞춤 측정기준에 **이미 등록돼 있다**(2026-09-13).
   * 새 매개변수 이름을 쓰면 또 등록해야 하고 **소급 적용이 안 된다.**
   */
  const restoredRef = useRef(false);
  /*
   * 2026-11-10 — 프리셋을 걷으면서 `finder_preset` 이벤트와 complete 의 `from=preset` 도 더는 나오지 않는다.
   * 2026-10-13 ~ 11-10 사이 기록에는 남아 있다. 그 기간 from=form 완주율을 볼 때는 여전히 preset 을 분자에서 빼야 한다
   * (프리셋 경로는 start 를 안 쐈다).
   */
  /** 2026-10-13 — 「1분」 문구를 뺐다(잰 적이 없었다). 시작→완주 시간을 재서 다시 쓸지 정한다 */
  const startedAtRef = useRef<number | null>(null);
  /**
   * 2026-11-05 — 홈 추천 카드에서 발볼·용도를 고르고 들어온 사람 (`?from=home&f=wide&u=long`).
   * 홈에서 이미 답한 것을 다시 묻지 않는다. `recommend_form_start` 를 쏘지 않는다 —
   * 첫 화면을 안 밟을 수 있으니 from=form 완주율의 분모를 부풀린다. 이 경로의 분모는 `finder_from_home` 이다.
   */
  const homeRef = useRef(false);
  const [fromHome, setFromHome] = useState<{ f: string; u: ShoeUse | "" } | null>(null);

  function goNext() {
    // 첫 화면에서 다음으로 넘어가는 순간 = 폼을 실제로 시작한 것
    if (!startFiredRef.current) {
      startFiredRef.current = true;
      startedAtRef.current = Date.now();
      finderEvent("recommend_form_start", {});
    }
    setCurrentStep(s => Math.min(s + 1, TOTAL_STEPS - 1));
  }
  function goPrev() { setError(""); setCurrentStep(s => Math.max(s - 1, 0)); }

  // 저장된 프로필을 상태에 적용 (공유 URL · 지난 추천 다시보기 공용)
  function applyProfile(p: SavedProfile, submit: boolean) {
    const h = HEIGHT_OPTIONS.find(o => o.value === p.h)?.value;
    if (!h) return;
    const w = WEIGHT_OPTIONS[h].find(o => o.value === p.w)?.value;
    if (!w) return;
    setHeightRange(h);
    setWeightRange(w);
    setGender(p.g === "male" || p.g === "female" ? (p.g as Gender) : "");
    setFootSelections((p.f ?? []).filter(id => FOOT_OPTIONS.some(o => o.id === id)));
    setUse(USES.some(o => o.value === p.u) ? (p.u as ShoeUse) : "");
    setBudget(BUDGETS.some(o => o.value === p.b) ? p.b : 0);
    setLevel(LEVEL_OPTIONS.some(o => o.value === p.lv) ? (p.lv as RunnerLevel) : "");
    setDistance(DISTANCE_OPTIONS.some(o => o.value === p.d) ? (p.d as RunDistance) : "");
    setInjuries((p.inj ?? []).filter((i): i is InjuryArea => INJURY_OPTIONS.some(o => o.value === i)));
    setFeel(cleanFeel(p.fe));
    // 2026-09-22: 결과 화면부터 시작한 사람이다. 이후 완주가 찍히면 「복원 경로」로 표시한다
    if (submit) {
      restoredRef.current = true;
      setSubmitted(true);
    }
  }

  // 마운트 시: ① 공유 URL 파라미터 복원 ② localStorage 지난 추천 확인
  useEffect(() => {
    setNoStats(statsOff());
    try {
      const sp = new URLSearchParams(window.location.search);
      // 2026-12-03 새 공유 주소. 사이트 목록에 없는 신발 id 는 버린다. 하나도 안 남으면 평소 첫 화면
      if (sp.get("r") !== null) {
        const ids = knownShoeIds((sp.get("r") ?? "").split(","));
        if (ids.length) {
          const ru = sp.get("u") ?? "";
          const u: ShoeUse | "" = USES.some(o => o.value === ru) ? (ru as ShoeUse) : "";
          setSharedView({ ids, use: u });
          firstResultSeenRef.current = true;
          sendFinderRun({ kind: "shared_view", use: u, shoe_ids: ids });
          return;
        }
      }
      if (sp.get("h") && sp.get("w")) {
        // 옛 공유 주소(2026-12-03 전). 계속 열린다. 통계에는 용도·신발만 — 주소의 키·체중·부상은 넣지 않는다
        statsKindRef.current = "shared_view";
        applyProfile({
          g: sp.get("g") ?? "", h: sp.get("h")!, w: sp.get("w")!,
          f: (sp.get("f") ?? "").split(",").filter(Boolean),
          u: sp.get("u") ?? "", b: Number(sp.get("b") ?? 0) || 0,
          lv: sp.get("lv") ?? "", d: sp.get("d") ?? "",
          inj: (sp.get("inj") ?? "").split(",").filter(Boolean), t: 0,
        }, true);
        return;
      }
      if (sp.get("from") === "home") {
        const hu = sp.get("u") ?? "";
        const u: ShoeUse | "" = USES.some(o => o.value === hu) ? (hu as ShoeUse) : "";
        const f = (sp.get("f") ?? "").split(",")
          .find(id => FOOT_OPTIONS.some(o => o.id === id && o.category === "width")) ?? "";
        if (u || f) {
          finderEvent("finder_from_home", { width: f || "unset", use: u || "unset" });
          startFiredRef.current = true;
          homeRef.current = true;
          startedAtRef.current = Date.now();
          if (u) setUse(u);
          if (f) setFootSelections([f]);
          setFromHome({ f, u });
          // 필수 질문이 남은 첫 화면을 연다. 첫 화면의 필수는 용도 하나라, 용도를 골라 왔으면 몸(키·체중) 화면부터.
          // 발볼만 골라 왔으면 용도가 남았으니 첫 화면. 발볼은 3번째 화면에서 골라진 채로 보인다
          if (u) setCurrentStep(1);
        }
      }
      // 2026-12-03: 30일이 지났거나 깨진 저장값은 지우고 「다시 보기」를 보이지 않는다
      const saved = readSavedProfile();
      if (saved) setSavedProfile(saved);
    } catch { /* 손상된 데이터는 무시 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function currentProfileForSave(): SavedProfile {
    return {
      g: gender, h: heightRange, w: weightRange, f: footSelections,
      u: use, b: budget, lv: level, d: distance, inj: injuries, fe: feel, t: Date.now(),
    };
  }

  /**
   * 공유 주소 — 2026-12-03 부터 **추천된 신발 id 와 용도만** 담는다. 키·체중·성별·부상은 넣지 않는다
   * (전에는 답 전부를 ?h=&w=&inj= 로 실었다. 그 주소는 계속 열린다). 신발 id 는 영문 소문자·숫자·- 라 그대로 쓴다
   */
  function buildShareUrl(): string {
    const ids = (result?.primary ?? []).map(r => r.shoe.id);
    return `${window.location.origin}/shoe-finder?r=${ids.join(",")}${use ? `&u=${use}` : ""}`;
  }

  function toggleCompare(id: string) {
    // 2026-12-03: 이벤트를 상태 갱신 함수 밖으로 뺐다. 갱신 함수는 개발 모드에서 두 번 불려 통계가 두 줄 들어갔다
    if (compareIds.includes(id)) { setCompareIds(prev => prev.filter(x => x !== id)); return; }
    if (compareIds.length >= 2) return;
    finderEvent("compare_add", { shoe_id: id });
    sendFinderAction("compare_add", id);
    setCompareIds(prev => (prev.includes(id) || prev.length >= 2 ? prev : [...prev, id]));
  }

  const weightKg = heightRange && weightRange
    ? WEIGHT_OPTIONS[heightRange].find(o => o.value === weightRange)!.kg
    : null;
  const heightCm = heightRange
    ? HEIGHT_OPTIONS.find(o => o.value === heightRange)!.cm
    : null;

  const selectedWidth = FOOT_OPTIONS.find(o => o.category === "width" && footSelections.includes(o.id))?.width ?? "normal";
  const selectedType  = FOOT_OPTIONS.find(o => o.category === "type"  && footSelections.includes(o.id))?.footType ?? "neutral";

  const result = useMemo(() => {
    if (!submitted || !weightKg || !heightCm) return null;
    return recommendShoes({
      weightKg, heightCm, footWidth: selectedWidth, footType: selectedType,
      use: use || undefined,
      gender: gender || undefined,
      budgetKrw: budget || undefined,
      level: level || undefined,
      distance: distance || undefined,
      injuryHistory: injuries.length ? injuries : undefined,
      feel: feel.length ? feel : undefined,
    });
  }, [submitted, weightKg, heightCm, selectedWidth, selectedType, use, gender, budget, level, distance, injuries, feel]);

  // 통계 — 결과가 처음 나올 때 한 번. 보낼 종류가 없으면(다시 보기) 보내지 않고 「첫 결과」만 지나간다
  useEffect(() => {
    if (!result || firstResultSeenRef.current) return;
    firstResultSeenRef.current = true;
    const kind = statsKindRef.current;
    statsKindRef.current = null;
    const shoe_ids = result.primary.map(r => r.shoe.id);
    if (kind === "shared_view") sendFinderRun({ kind, use, shoe_ids });
    if (kind === "answered" && use && heightRange && weightRange) {
      sendFinderRun({
        kind, use, level, distance, gender, height_range: heightRange, weight_range: weightRange,
        foot_width: FOOT_OPTIONS.find(o => o.category === "width" && footSelections.includes(o.id))?.id ?? "",
        foot_type: FOOT_OPTIONS.find(o => o.category === "type" && footSelections.includes(o.id))?.id ?? "",
        injuries, budget, shoe_ids,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const sortedPrimary = useMemo(() => {
    if (!result) return [];
    const arr = [...result.primary];
    if (sortKey === "price_asc") arr.sort((a, b) => krwOf(a.shoe) - krwOf(b.shoe));
    else if (sortKey === "price_desc") arr.sort((a, b) => krwOf(b.shoe) - krwOf(a.shoe));
    else arr.sort((a, b) => b.score - a.score);
    return arr;
  }, [result, sortKey]);

  /**
   * 「조건에 맞는 신발 더 보기」(2026-12-16 hyun 님) — 한 번만 펼쳐 다음 4켤레, 모두 8켤레.
   * 12켤레까지 펼치면 목록 페이지와 다를 게 없어져(좁혀 주는 것이 이 화면의 값어치) 한 번으로 정함. 정렬 탭은 펼친 4켤레에도 같이
   */
  const resultKey = result ? result.primary.map(r => r.shoe.id).join(",") : "";
  const showMore = moreOpenFor !== null && moreOpenFor === resultKey;
  const sortedMore = useMemo(() => {
    if (!result) return [];
    const arr = [...result.more];
    if (sortKey === "price_asc") arr.sort((a, b) => krwOf(a.shoe) - krwOf(b.shoe));
    else if (sortKey === "price_desc") arr.sort((a, b) => krwOf(b.shoe) - krwOf(a.shoe));
    else arr.sort((a, b) => b.score - a.score);
    return arr;
  }, [result, sortKey]);
  const shownRecs = showMore ? [...sortedPrimary, ...sortedMore] : sortedPrimary;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitNow();
  }

  function submitNow() {
    /**
     * ⚠️ 2026-09-14 — **오류가 해당 화면으로 데려가게 했다.**
     * 필수 질문을 건너뛴 채 마지막 화면까지 오면, 그 화면엔 고칠 데가 없다. 그래서 그 질문이 있는 화면으로 보낸다.
     * 2026-11-10 부터 번호는 화면 번호다(용도 = 0, 키·체중 = 1).
     */
    if (!use)         { setCurrentStep(0); setError("어떤 달리기를 하시는지 먼저 골라 주세요."); return; }
    if (!heightRange) { setCurrentStep(1); setError("키를 골라 주세요."); return; }
    if (!weightRange) { setCurrentStep(1); setError("체중도 골라 주세요."); return; }
    setError("");
    setSubmitted(true);
    setExpandedId(null);
    if (!firstResultSeenRef.current) statsKindRef.current = "answered";
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentProfileForSave()));
    } catch { /* 저장 실패는 무시 */ }

    // 한 번의 퍼널 진행에서 완주는 한 번만 센다.
    // 이전에는 여기서 무조건 발화했는데, handleChange()가 submitted를 되돌리기 때문에
    // 사용자가 필터만 바꿔 재제출해도 완주가 또 찍혔다. 2026-08-27 GA4에서
    // 이벤트 20건 / 사용자 15명(1.33배)으로 그 중복이 실제로 관측됐다.
    if (!completeFiredRef.current) {
      completeFiredRef.current = true;
      // from=form    → 첫 화면부터 밟은 진짜 완주 (완주율의 분자). 2026-11-10 부터 4화면, 그 전은 8화면
      // from=restore → 공유 링크·지난 추천으로 결과 화면부터 시작한 뒤 재제출
      // from=home    → 홈 추천 카드에서 발볼·용도를 넘겨받음 (2026-11-05). 분모는 finder_from_home
      // (from=preset 은 2026-10-13 ~ 11-10 에만 있었다. 프리셋을 걷었다)
      finderEvent("recommend_form_complete", {
        gender: gender || "unset",
        level: level || "unset",
        from: homeRef.current ? "home" : restoredRef.current ? "restore" : "form",
        // 첫 화면부터 밟은 완주만 걸린 시간(초)을 붙인다. 30분 넘게 걸린 건 자리를 비운 것으로 보고 뺀다
        ...(startedAtRef.current && Date.now() - startedAtRef.current < 30 * 60_000
          ? { elapsed_sec: Math.round((Date.now() - startedAtRef.current) / 1000) }
          : {}),
      });
    }
  }

  /**
   * 질문 8개가 값이 바뀔 때마다 전부 이 함수를 부른다.
   *
   * 인라인 편집 중에는 `submitted`를 내리지 않는 것이 이 모드의 전부다.
   * 그래서 화면 JSX는 한 줄도 고치지 않고 두 모드에서 같이 쓴다.
   */
  function handleChange() {
    if (editingStep === null) setSubmitted(false);
    setError("");
  }

  /** 결과 화면의 조건 칩에서 그 질문이 있는 화면만 열기 */
  function startInlineEdit(field: (typeof FIELDS)[number]) {
    setEditingStep(field.screen);
    setError("");
    setExpandedId(null);
    finderEvent("recommend_inline_edit", { field: field.label });
  }

  function finishInlineEdit() {
    // 키를 바꾸면 체중 구간이 달라져 체중이 비워진다. 그대로 닫으면 결과가 통째로 사라지므로 막는다
    if (!heightRange || !weightRange) { setError("체중도 골라 주세요. 키에 따라 체중 구간이 달라져요."); return; }
    setEditingStep(null);
    setError("");
  }

  /** 지금 화면에 그릴 화면 번호 — 인라인 편집 중이면 그 화면, 아니면 마법사의 현재 화면 */
  const activeStep = editingStep ?? currentStep;
  const isEditing = editingStep !== null;

  /** 조건 칩에 띄울 현재 값. null이면 아직 안 고른 것. ⚠️ 순서는 `FIELDS` 와 1:1 */
  const fieldSummaries: (string | null)[] = [
    USE_OPTIONS.find(o => o.value === use)?.label ?? null,
    [LEVEL_OPTIONS.find(o => o.value === level)?.label, distance ? `주 ${DISTANCE_OPTIONS.find(o => o.value === distance)?.label}` : null]
      .filter(Boolean).join(", ") || null,
    gender === "male" ? "남성" : gender === "female" ? "여성" : null,
    HEIGHT_OPTIONS.find(o => o.value === heightRange)?.label ?? null,
    (heightRange && WEIGHT_OPTIONS[heightRange].find(o => o.value === weightRange)?.label) || null,
    footSelections.length ? footSelections.map(id => FOOT_NAME[id]).filter(Boolean).join(", ") : null,
    feel.length ? feel.map(v => FEEL_OPTIONS.find(o => o.value === v)?.label).filter(Boolean).join(", ") : null,
    injuries.length
      ? injuries.map(v => INJURY_OPTIONS.find(o => o.value === v)?.label).filter(Boolean).join(", ")
      : null,
    BUDGETS.find(o => o.value === budget)?.label ?? null,
  ];

  const topPick = sortedPrimary[0];

  function handleReset() {
    setSubmitted(false);
    setError("");
    setCurrentStep(0);
    // 인라인 편집 중에 「처음부터」를 누를 수 있다. 이걸 안 지우면 isEditing이 계속 참이라
    // 마법사로 돌아가고도 편집 헤더가 남는다.
    setEditingStep(null);
    // 새 퍼널 진행이므로 시작·완주를 다시 셀 수 있게 되돌린다.
    startFiredRef.current = false;
    completeFiredRef.current = false;
    homeRef.current = false;
    setFromHome(null);
  }

  /** 발 특성: 같은 줄(발볼 / 발바닥 모양) 안에서는 하나만, 다시 누르면 해제 */
  function pickFoot(id: string) {
    handleChange();
    setFootSelections(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      const cat = FOOT_OPTIONS.find(x => x.id === id)?.category;
      return [...prev.filter(x => FOOT_OPTIONS.find(o => o.id === x)?.category !== cat), id];
    });
  }

  const homeWidth = fromHome?.f ? footSelections.find(id => FOOT_OPTIONS.some(o => o.id === id && o.category === "width")) : undefined;

  if (sharedView) {
    return (
      <SharedResult
        ids={sharedView.ids}
        use={sharedView.use}
        onStart={() => {
          // 내 답으로 새로 받는다 — 주소를 비우고 첫 화면. 이 답은 answered 로 센다
          try { window.history.replaceState(null, "", "/shoe-finder"); } catch {}
          firstResultSeenRef.current = false;
          setSharedView(null);
          handleReset();
        }}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-gray-900">
      <header className="mb-6">
        <h1 className="text-[32px] md:text-[40px] font-bold leading-tight text-gray-900">내 발에 맞는 러닝화 찾기</h1>
        <p className="mt-1.5 text-gray-500 text-sm leading-relaxed">
          네 화면에 답하면 내 발에 맞는 신발 4켤레를 골라드려요.
        </p>
        {!submitted && <StatsLine off={noStats} onToggle={toggleNoStats} className="mt-1" />}
      </header>

      {!submitted && savedProfile && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <p className="text-sm text-emerald-800">
            <History size={16} strokeWidth={1.5} aria-hidden className="mr-1 inline align-[-3px]" />지난번에 받은 추천이 있어요. 다시 답하지 않고 바로 볼 수 있어요.
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button"
              onClick={() => { applyProfile(savedProfile, true); setSavedProfile(null); }}
              className="min-h-11 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-3 rounded-lg transition-colors">
              다시 보기
            </button>
            <button type="button"
              onClick={() => { setSavedProfile(null); try { localStorage.removeItem(STORAGE_KEY); } catch {} }}
              className="min-h-11 text-xs text-gray-500 hover:text-gray-700 px-2 transition-colors">
              지우기
            </button>
          </div>
        </div>
      )}

      {!submitted && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-1.5 items-center">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                i < currentStep ? "w-8 bg-emerald-500" :
                i === currentStep ? "w-12 bg-emerald-500" :
                "w-8 bg-gray-200"
              }`} />
            ))}
          </div>
          <span className="text-xs text-gray-400" aria-label={`${TOTAL_STEPS}개 중 ${currentStep + 1}번째 화면`}>
            <span className="font-semibold text-gray-700">{currentStep + 1}</span> / {TOTAL_STEPS}
          </span>
        </div>
      )}

      <AffiliateNotice show={!!result && result.primary.some((r) => !!affiliateFor(r.shoe.id))} />

      {/* ── 조건 칩 바 ──────────────────────────────────────────
          이전에는 여기에 「← 조건 다시 고르기」 하나만 있었고, 그게 handleReset()이라
          예산 하나 바꾸려면 처음부터 다시 돌아야 했다. 이제 칩을 누르면
          그 질문이 있는 화면만 열리고, 고치는 즉시 아래 결과가 갱신된다.
          키를 바꾸면 체중이 비어 결과가 잠시 없어지므로, 편집 중에는 결과가 없어도 바를 남긴다. */}
      {submitted && (result || isEditing) && (
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500">
              내 조건 <span className="font-normal text-gray-400">(눌러서 고치기)</span>
            </p>
            <ShareResultButtons buildUrl={buildShareUrl} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FIELDS.map((f, i) => {
              const val = fieldSummaries[i];
              const open = editingStep === f.screen;
              return (
                <button key={f.label} type="button"
                  onClick={() => (open ? finishInlineEdit() : startInlineEdit(f))}
                  aria-expanded={open}
                  className={`flex items-baseline gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors
                    ${open
                      ? "border-emerald-500 bg-emerald-600 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:bg-emerald-50"}`}>
                  <span className={open ? "text-emerald-100" : "text-gray-400"}>{f.label}</span>
                  <span className="font-semibold">{val ?? "선택 안 함"}</span>
                </button>
              );
            })}
            <button type="button" onClick={handleReset}
              className="rounded-full px-3 py-1.5 text-xs text-gray-400 underline underline-offset-2 hover:text-gray-600 transition-colors">
              처음부터
            </button>
          </div>
        </div>
      )}

      {(!submitted || isEditing) && (
      <form onSubmit={handleSubmit} noValidate
        className={`flex flex-col gap-6 rounded-2xl border bg-white p-6 ${
          isEditing ? "border-emerald-300 ring-2 ring-emerald-100 shadow-md" : "border-gray-200 shadow-sm"
        }`}>

        <div className="-mb-1 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-gray-900">{SCREENS[activeStep]}</h2>
          {isEditing && (
            <button type="button" onClick={finishInlineEdit}
              className="min-h-11 shrink-0 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors">
              완료
            </button>
          )}
        </div>

        {/* 2026-11-10 홈에서 넘겨받은 답. 그 질문이 다른 화면에 있어도 여기서 바로 눌러 고칠 수 있게 칩으로 보인다.
            값은 넘겨받은 값이 아니라 **지금 값**을 보인다(첫 화면에서 용도를 바꾸면 여기도 바뀐다). */}
        {fromHome && !submitted && !isEditing && (use && fromHome.u || homeWidth) && (
          <div className="-mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2">
            <span className="text-xs text-emerald-900">홈에서 고른 것</span>
            {homeWidth && (
              <button type="button" onClick={() => setCurrentStep(2)}
                aria-label={`${FOOT_NAME[homeWidth]}, 눌러서 바꾸기`}
                className="min-h-11 rounded-full border border-emerald-500 bg-white px-3 text-xs font-semibold text-emerald-800">
                {FOOT_NAME[homeWidth]}
              </button>
            )}
            {fromHome.u && use && (
              <button type="button" onClick={() => setCurrentStep(0)}
                aria-label={`${USE_OPTIONS.find(o => o.value === use)?.label}, 눌러서 바꾸기`}
                className="min-h-11 rounded-full border border-emerald-500 bg-white px-3 text-xs font-semibold text-emerald-800">
                {USE_OPTIONS.find(o => o.value === use)?.label}
              </button>
            )}
            <span className="text-xs text-emerald-900">누르면 바꿀 수 있어요.</span>
          </div>
        )}

        {/* ── 화면 0: 어떻게 달려요? (용도 · 경험 · 주간 거리) ──
            2026-09-14: 첫 질문을 예산 → 용도로 바꿨다. 추천 서비스 5곳(Warby Parker·ThirdLove·Brooks·Road Runner·Casper)의
            첫 문항을 직접 열어 봤을 때 예산을 첫 문항에 둔 곳은 0곳이었다. 처음 온 사람에게 돈부터 묻지 않는다. */}
        {activeStep === 0 && (
          <>
            <ChipRow title="어디에 신을 신발인가요?"
              hint="처음이라면 일상 달리기를 고르세요. 빠른 훈련은 평소보다 빠르게 달리는 연습이에요."
              options={USE_OPTIONS}
              isActive={v => use === v}
              onPick={v => { setUse(v); handleChange(); }} />
            {/* 2026-11-10: 예전 문구 「입문이면 부상 위험이 큰 카본화를 빼드려요」는 엔진과 달랐다.
                엔진은 카본화를 빼지 않고 점수를 낮췄다(-12). 2026-11-23 그 감점도 0으로 바꿨다(recommend.ts 「7. 경험 수준」 —
                느린 속도에서도 산소 비용이 낮았다는 시험, 해롭다는 시험은 찾지 못함). 엔진이 하는 만큼만 적는다. */}
            <ChipRow title="달리기 경험은요?" optional
              why="달려 온 기간에 따라 앞뒤 굽 차이(뒤꿈치가 앞보다 높은 정도)가 맞는 신발을 앞에 둬요."
              options={LEVEL_OPTIONS}
              isActive={v => level === v}
              onPick={v => { setLevel(prev => prev === v ? "" : v); handleChange(); }} />
            <ChipRow title="일주일에 얼마나 달려요?" optional
              options={DISTANCE_OPTIONS}
              isActive={v => distance === v}
              onPick={v => { setDistance(prev => prev === v ? "" : v); handleChange(); }} />
          </>
        )}

        {/* ── 화면 1: 몸에 대해 알려 주세요 (성별 · 키 · 체중) ──
            왜 묻는지 한 줄은 recommend.ts v4 가 실제로 하는 것만 적는다:
            키·체중 → 순위에 안 씀, 체형 표시만(2026-11-23 키→굽 차이 점수를 뛰는 빈도 기준으로 바꿈) /
            성별 → 점수 없음. 여성을 고르면 여성판이 있는 모델은 여성판으로 보여 준다(recommend.ts isGenderEligible). */}
        {activeStep === 1 && (
          <>
            <ChipRow title="성별" optional
              options={[
                { value: "male" as const, label: "남성" },
                { value: "female" as const, label: "여성" },
                { value: "none" as const, label: "선택 안 함" },
              ]}
              isActive={v => (v === "none" ? gender === "" : gender === v)}
              onPick={v => { setGender(v === "none" ? "" : v); handleChange(); }} />
            <ChipRow title="키"
              options={HEIGHT_OPTIONS.map(o => ({ value: o.value, label: o.label.replace(" – ", "~") }))}
              isActive={v => heightRange === v}
              onPick={v => {
                // 체중 구간이 키마다 다르다. 키가 바뀌면 체중을 비운다
                if (v !== heightRange) setWeightRange("");
                setHeightRange(v);
                handleChange();
              }} />
            {heightRange ? (
              <ChipRow title="체중"
                options={WEIGHT_OPTIONS[heightRange].map(o => ({ value: o.value, label: o.label.replace(" – ", "~") }))}
                isActive={v => weightRange === v}
                onPick={v => { setWeightRange(v); handleChange(); }} />
            ) : (
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-800">체중</p>
                <p className="text-xs text-gray-500">키를 고르면 체중 구간이 나와요.</p>
              </div>
            )}
            <Why text="키와 체중은 체형 표시에만 쓰고 신발 순서에는 넣지 않아요. 성별을 고르면 여성용이 따로 나오는 신발은 여성용으로 보여 드려요." />
          </>
        )}

        {/* ── 화면 2: 발은 어떤가요? (발볼 · 발바닥 모양) ── 안 고르면 보통 발볼·보통 아치로 계산한다(selectedWidth·selectedType 기본값) */}
        {activeStep === 2 && (
          <>
            <ChipRow title="발볼 (발 앞쪽 너비)" optional
              hint="신발 옆이 자주 눌리거나 물집이 생기면 넓은 쪽이에요."
              options={FOOT_OPTIONS.filter(o => o.category === "width").map(o => ({ value: o.id, label: FOOT_CHIP[o.id] ?? o.label }))}
              isActive={v => footSelections.includes(v)}
              onPick={pickFoot} />
            <ChipRow title="발바닥 모양" optional
              hint="평발 쪽은 발이 안쪽으로 쏠리는 편, 아치가 높으면 발바닥 가운데가 뜨는 편이에요."
              options={FOOT_OPTIONS.filter(o => o.category === "type").map(o => ({ value: o.id, label: FOOT_CHIP[o.id] ?? o.label }))}
              isActive={v => footSelections.includes(v)}
              onPick={pickFoot} />
            <p className="text-xs text-gray-500">잘 모르면 넘어가도 돼요. 안 고르면 보통으로 계산해요.</p>
            {/* 2026-12-16 hyun 님: 질문 하나, 버튼만. 점수는 그대로 두고 같은 점수의 순서만 바꾼다(recommend.ts rankBy) */}
            <ChipRow title="좋아하는 신발 느낌은?" optional
              hint="여러 개 골라도 돼요(푹신·단단, 두꺼움·얇음은 하나만). 같은 조건이면 고른 느낌에 맞는 신발을 먼저 보여 드려요."
              options={FEEL_OPTIONS}
              isActive={v => feel.includes(v)}
              onPick={v => {
                handleChange();
                setFeel(prev => {
                  if (prev.includes(v)) return prev.filter(x => x !== v);
                  return [...prev.filter(x => x !== FEEL_OPPOSITE[v]), v];
                });
              }} />
          </>
        )}

        {/* ── 화면 3: 아픈 곳과 예산 + 추천 받기 ── */}
        {activeStep === 3 && (
          <>
            {/* 2026-11-10: 「다친 부위에 부담이 덜한 신발을 우선 추천」은 엔진 주석(「근거는 확인 못 함」)보다 센 말이라 바꿨다 */}
            <ChipRow title="달리다 아팠던 곳이 있나요?" optional
              hint="여러 개 골라도 돼요. 지금 아프다면 신발보다 병원 진료가 먼저예요."
              options={INJURY_OPTIONS}
              isActive={v => injuries.includes(v)}
              onPick={v => {
                handleChange();
                setInjuries(prev => {
                  if (prev.includes(v)) return prev.filter(i => i !== v);
                  if (v === "none") return ["none"];
                  return [...prev.filter(i => i !== "none"), v];
                });
              }} />
            <ChipRow title="예산은요?"
              options={BUDGETS.map(o => ({ value: String(o.value), label: o.label }))}
              isActive={v => budget === Number(v)}
              onPick={v => { setBudget(Number(v)); handleChange(); }} />

            {!isEditing && (
            <button type="submit"
              className="min-h-12 w-full rounded-xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700 transition-colors text-base">
              추천 결과 보기
            </button>
            )}

            {/* 2026-12-03: 「서버에 저장되지 않아요」를 고쳤다 — 고른 답은 통계로 모은다(lib/finderStats.ts) */}
            <div className="-mt-2 text-center">
              <StatsLine off={noStats} onToggle={toggleNoStats} />
              <p className="text-xs text-gray-400 leading-relaxed">
                「추천 결과 보기」를 누르면{" "}
                <a href="/privacy" className="underline hover:text-gray-600">개인정보 처리방침</a>에 동의하는 것으로 봐요.
              </p>
            </div>
          </>
        )}

        {/* 제출 검증 오류 — 어느 화면에 있든 보여야 한다 (2026-09-14). 인라인 편집의 「완료」 막힘도 여기 뜬다 */}
        {error && (!submitted || isEditing) && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{error}</p>
        )}

        {/* ── 이전 / 다음 버튼 ── */}
        {!submitted && (
          <div className="flex gap-2">
            {currentStep > 0 && (
              <button type="button" onClick={goPrev}
                className="min-h-11 px-4 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                이전
              </button>
            )}
            {currentStep < TOTAL_STEPS - 1 && (
              <button type="button" onClick={() => {
                // 화면마다 필수 질문이 답해졌을 때만 넘어간다. 안 막으면 마지막 화면에서 되돌려 보내야 한다
                if (currentStep === 0 && !use) { setError("어떤 달리기를 하시는지 먼저 골라 주세요."); return; }
                if (currentStep === 1 && !heightRange) { setError("키를 골라 주세요."); return; }
                if (currentStep === 1 && !weightRange) { setError("체중도 골라 주세요."); return; }
                setError("");
                goNext();
              }}
                aria-disabled={(currentStep === 0 && !use) || (currentStep === 1 && (!heightRange || !weightRange))}
                className={`min-h-11 flex-1 px-4 rounded-lg text-sm font-semibold transition-colors ${
                  (currentStep === 0 && !use) || (currentStep === 1 && (!heightRange || !weightRange))
                    ? "bg-gray-200 text-gray-500"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}>
                다음
              </button>
            )}
          </div>
        )}

        {/* ── 인라인 편집 중 1순위 고정 ────────────────────────────
            모바일(네이버 유입의 대부분)에서 조건 패널을 펼치면 추천 목록이
            화면 밖으로 밀려난다. 바꾼 것이 무엇을 바꿨는지 안 보이면
            실시간 갱신은 의미가 없으므로, 1순위만 패널 안에 붙여둔다. */}
        {isEditing && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
            {!weightRange ? (
              <p className="text-sm text-amber-700">체중을 고르면 결과가 다시 나와요.</p>
            ) : topPick ? (
              <>
                <p className="text-xs font-bold tracking-wide text-emerald-700">지금 1순위</p>
                <p className="mt-0.5 truncate text-sm font-bold text-gray-900">
                  {topPick.shoe.brand} {topPick.shoe.model}
                </p>
                <p className="mt-0.5 text-xs text-gray-600">
                  {priceText(topPick.shoe)}
                  {topPick.shoe.successor && ` · 후속 ${topPick.shoe.successor} 출시됨`}
                </p>
                <p className="mt-2 text-xs text-emerald-700">아래 전체 목록도 같이 갱신됐어요 ↓</p>
              </>
            ) : (
              <p className="text-sm text-amber-700">
                이 조건에 맞는 신발이 없어요. 예산이나 발 조건을 조금 넓혀 보세요.
              </p>
            )}
          </div>
        )}
      </form>
      )}

      {/* 결과 */}
      {result && weightKg && heightCm && (
        <section className="mt-10">

          <div className="mb-5 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4">
            {/* 2026-11-10 운영자 「왜 이렇게 길어」로 체형·케이던스 설명을 뺐다.
                2026-11-23 ① 「후킹이 너무 약하다」: 고른 답 · 켤레 수 · 연구가 본 것
                2026-11-23 ② 「고르는 데 도움이 되게」 + 가이드 글 규칙: 줄마다 골라 드린 것/할 일이 먼저, 이유는 뒤 한 문장.
                   연구 대상·인원은 문장에 쓰지 않고 가이드 글과 같은 접힌 「근거와 출처」(<Sources>)에만. 문장은 recommend.ts buildProfileComment
                2026-12-24 hyun 님: 기본은 접는다. 제목 · 첫 문장 · 화살표만 보이고, 제목이나 첫 문장을 누르면 펼쳐진다.
                   병원 진료 안내는 접지 않는다. 「알아 두면 고르기 쉬워요」는 펼치면 같이 열린다. 「근거와 출처」는 가이드 글과 같이 한 줄로 접힌 채 */}
            <div className="relative">
              <h3 className="mb-2">
                {/* after 로 누르는 자리를 첫 문장까지 넓힌다 */}
                <button type="button" aria-expanded={analysisOpen} aria-controls="analysis-body" aria-describedby="analysis-headline"
                  onClick={() => setAnalysisOpen(o => !o)}
                  className="flex w-full items-center gap-2 text-left text-sm font-bold text-blue-900 after:absolute after:inset-0">
                  <Search size={18} strokeWidth={1.5} aria-hidden />
                  <span className="flex-1">내 분석 결과</span>
                  <ChevronDown size={20} strokeWidth={2} aria-hidden className={`shrink-0 transition-transform ${analysisOpen ? "rotate-180" : ""}`} />
                </button>
              </h3>
              <p id="analysis-headline" className="text-base font-semibold leading-relaxed text-blue-950">{result.analysis.headline}</p>
            </div>

            {result.analysis.notes.filter(isClinicNote).map((n) => (
              <p key={n} className="mt-3 text-sm leading-relaxed text-blue-900">{n}</p>
            ))}

            <div id="analysis-body" hidden={!analysisOpen}>
              {result.analysis.findings.length > 0 && (
                <ul className="mt-3 space-y-3">
                  {result.analysis.findings.map((f) => <FindingLine key={f.pick} f={f} />)}
                </ul>
              )}

              {result.analysis.notes.filter((n) => !isClinicNote(n)).map((n) => (
                <p key={n} className="mt-3 text-sm leading-relaxed text-blue-900">{n}</p>
              ))}

              <ul className="mt-3 border-t border-blue-100 pt-3">
                <FindingLine f={result.analysis.closing} />
              </ul>

              <details open className="mt-3 text-sm">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-blue-900">알아 두면 고르기 쉬워요</summary>
                <ul className="mt-1 space-y-3">
                  {result.analysis.tips.map((f) => <FindingLine key={f.pick} f={f} />)}
                </ul>
              </details>

              {/* 가이드 글과 같은 부품 — 접힌 한 줄, 펼치면 「저자 (연도) 확인한 결과 / 학술지 · 링크」 */}
              <div className="[&>section]:mt-3 [&>section]:border-blue-100">
                <Sources>
                  {result.analysis.sources.map((k, i) => <React.Fragment key={k}>{SRC[k](i + 1)}</React.Fragment>)}
                </Sources>
              </div>
            </div>
          </div>

          {result.usedFallback && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <TriangleAlert size={16} strokeWidth={1.5} aria-hidden className="mr-1 inline align-[-3px]" />{result.fallbackNote}
            </div>
          )}

          {/* 2026-11-06: 390px 에서 정렬 탭이 「적/합/도/순」 한 글자씩 세로로 쪼개졌다 — 좁으면 제목 아래로 내리고 글자는 줄바꿈하지 않는다 */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">내 조건에 맞는 신발</h2>
              <p className="text-xs text-gray-400 mt-0.5">발볼과 용도에 맞는 신발 중 {result.primary.length}켤레를 골랐어요.</p>
              {/* 2026-11-18: 숫자의 뜻을 숫자 가까이에 적는다. 100 은 「완벽한 신발」이 아니라 「고른 조건에 모두 맞음」이다 (recommend.ts scoreShoe) */}
              <p className="text-xs text-gray-400 mt-0.5">적합도는 고른 조건에 얼마나 맞는지예요. 100%면 고른 조건에 모두 맞는 신발이에요.</p>
            </div>
            <div className="flex shrink-0 gap-1 self-start rounded-lg border border-gray-200 bg-gray-50 p-1">
              {([
                { key: "score" as SortKey,      label: "적합도순" },
                { key: "price_asc" as SortKey,  label: "가격 낮은순" },
                { key: "price_desc" as SortKey, label: "가격 높은순" },
              ] as { key: SortKey; label: string }[]).map(o => (
                <button key={o.key} type="button" onClick={() => setSortKey(o.key)}
                  className={`min-h-11 whitespace-nowrap px-3 rounded-md text-xs font-medium transition-colors
                    ${sortKey === o.key ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2026-11-10: 「비교 버튼을 누르면…」 안내 상자를 뺐다 — 카드마다 「비교」 버튼이 보여서 설명이 따로 필요 없다(운영자 「투머치」) */}

          <ul className="flex flex-col gap-4">
            {sortedPrimary.map((rec, i) => (
              <ShoeCard key={rec.shoe.id} rec={rec} rank={i + 1}
                expanded={expandedId === rec.shoe.id}
                onToggle={() => setExpandedId(expandedId === rec.shoe.id ? null : rec.shoe.id)}
                inCompare={compareIds.includes(rec.shoe.id)}
                canAddCompare={compareIds.length < 2 || compareIds.includes(rec.shoe.id)}
                onToggleCompare={() => toggleCompare(rec.shoe.id)} />
            ))}
          </ul>

          {showMore && sortedMore.length > 0 && (
            <ul className="mt-4 flex flex-col gap-4" aria-label="조건에 맞는 신발 더 보기">
              {sortedMore.map((rec, i) => (
                <ShoeCard key={rec.shoe.id} rec={rec} rank={sortedPrimary.length + i + 1}
                  expanded={expandedId === rec.shoe.id}
                  onToggle={() => setExpandedId(expandedId === rec.shoe.id ? null : rec.shoe.id)}
                  inCompare={compareIds.includes(rec.shoe.id)}
                  canAddCompare={compareIds.length < 2 || compareIds.includes(rec.shoe.id)}
                  onToggleCompare={() => toggleCompare(rec.shoe.id)} />
              ))}
            </ul>
          )}
          {!showMore && sortedMore.length > 0 && (
            <button type="button" onClick={() => setMoreOpenFor(resultKey)}
              className="mt-4 min-h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              조건에 맞는 신발 더 보기
            </button>
          )}

          {/* 2026-10-13 한계 고지 — Rundida 의 "Don't trust it for fit"·드롭 급변 주의를 보고 넣었다.
              하단 ※문단에 「직접 신어보고」가 있지만 작고 맨 끝이라, 사기 직전에 보이게 목록 바로 아래에 둔다.
              드롭 문장은 /injury/achilles #drop 이 말하는 만큼만 — 그 글은 「흔히 이야기된다」이고 인용 연구는 드롭 연구가 아니다. */}
          <ul className="mt-5 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <li>· 사이즈와 착용감은 화면으로 알 수 없어요. 매장에서 신어 보고 고르세요.</li>
            {/* 2026-12-16 hyun 님: 카드마다 붙이지 않고 결과에 한 번 */}
            <li>· 가격은 확인한 시점 기준이에요. 판매처와 할인에 따라 달라질 수 있어요.</li>
            <li>
              · 지금 신발보다 뒤꿈치가 많이 낮은 신발로 바꾼다면 천천히 옮겨 가라고 흔히 권해요(확인된 근거는 아니에요).{" "}
              <a href="/injury/achilles#drop" className="font-medium underline">이유 보기</a>
            </li>
          </ul>

          {compareIds.length > 0 && (
            <ComparePanel
              compareIds={compareIds}
              shoes={shownRecs.filter(r => compareIds.includes(r.shoe.id)).map(r => r.shoe)}
              onClear={() => setCompareIds([])}
              userWidth={selectedWidth}
              userFootType={selectedType}
            />
          )}

          <RelatedGuides footType={selectedType} footWidth={selectedWidth} use={use} injuries={injuries} />

          {/* 2026-12-04 hyun 님 지시로 다시 붙임. 2026-06-29 커뮤니티 Q&A 커밋(f323d38)에서 이유 기록 없이 빠졌고, 그 뒤 피드백 0건.
              첫 결과·「다시 보기」·옛 공유 주소가 모두 이 블록을 그린다. 「통계에 포함하지 않기」와 상관없이 보인다 — 직접 보내는 글이라 통계와 다르다.
              key: 조건을 고쳐 추천이 바뀌면 창을 새로 연다(보낸 뒤의 「감사해요」가 다른 추천에 남지 않게) */}
          <FeedbackForm key={result.primary.map(r => r.shoe.id).join(",")}
            shoeIds={result.primary.map(r => r.shoe.id)}
            bodyType={result.bodyType} />

          <p className="mt-10 text-xs text-gray-400 leading-relaxed">
            ※ 이 추천은 <span className="font-medium text-gray-500">참고용 정보</span>예요. 같은 신발도 달리는 페이스나 착지법에 따라 체감이 달라질 수 있으니, 최종 선택은 직접 신어보고 결정하세요. 의료 진단·전문 피팅을 대체하지 않으며, 통증·기저 질환이 있다면 전문 의료인과 상담 후 고르세요.{" "}
            <a href="/terms" className="underline hover:text-gray-600">자세한 고지 →</a>
          </p>
        </section>
      )}
    </main>
  );
}

function ShoeCard({ rec, rank, expanded, onToggle, inCompare, canAddCompare, onToggleCompare }: {
  rec: Recommendation; rank: number; expanded: boolean; onToggle: () => void;
  inCompare: boolean; canAddCompare: boolean; onToggleCompare: () => void;
}) {
  const { shoe, score, reasons } = rec;
  const buyLinks = resolveBuyLinks(shoe.id, shoe.buyLinks);
  const hasOfficial = buyLinks.some(l => l.isOfficial);

  return (
    <li className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="p-5">
        {/* 2026-12-24: 휴대폰은 첫 줄에 사진·이름·적합도, 설명부터 구매 버튼까지는 그 아래 카드 안쪽 폭 전체.
            전에는 사진 오른쪽 단에만 놓여 너비 390 에서 설명 문단 폭이 91 이었다. md 이상은 사진 오른쪽 단 그대로 */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] md:grid-rows-[auto_1fr_auto]">
          <div className="mr-4 w-24 h-24 self-start md:row-span-3 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoSrc(shoe) ?? shoePlaceholder(shoe.brand, 96, 96)}
              alt={`${shoe.brand} ${shoe.model}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-1"
              onError={(e) => {
                // 2026-09-08: placehold.co → 자체 SVG. 사진 40장이 같은 외부 CDN 에
                // 있어서 그쪽이 막히면 대체 요청도 40개가 한꺼번에 나갔다.
                // 자세한 경위는 lib/shoes/placeholder.ts 주석에.
                const el = e.currentTarget as HTMLImageElement;
                el.onerror = null;
                el.src = shoePlaceholder(shoe.brand, 96, 96);
              }}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
              <span className="text-xs font-bold text-gray-400">#{rank}</span>
              {shoe.genderFit === "womens_last" && <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full">여성용 틀</span>}
              {rec.isFallback && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">근접 추천</span>}
            </div>
            <h3 className="text-xl font-bold text-gray-900 leading-tight">{shoe.brand} {shoe.model}</h3>
          </div>
          <div className="ml-2 md:row-span-2 text-right flex flex-col items-end gap-1.5">
            <div className="text-[40px] leading-none font-bold tabular-nums text-emerald-600">{score}<span className="text-xl font-semibold">%</span></div>
            <div className="text-xs text-gray-400">적합도</div>
            <button
              onClick={onToggleCompare}
              disabled={!canAddCompare}
              className={
                `text-sm font-semibold px-3 py-1.5 rounded-lg border-2 transition-colors ${
                  inCompare
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : canAddCompare
                    ? "border-emerald-400 bg-white text-emerald-600 hover:bg-emerald-50"
                    : "border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
                }`
              }
            >
              {inCompare ? "✓ 비교중" : "비교"}
            </button>
          </div>
          <p className="col-span-3 mt-3 text-sm text-gray-500 leading-relaxed md:col-span-1 md:col-start-2 md:row-start-2 md:mt-0.5">{shoe.blurb}</p>

          <div className="col-span-3 min-w-0 md:col-span-2 md:col-start-2 md:row-start-3">
            {/* 2026-11-24: 밑창 두께 + 푹신함 한 줄(lib/shoes/labels.ts feelText) */}
            {feelText(shoe) && <p className="mt-3 text-sm text-gray-800">{feelText(shoe)}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                STABILITY_LABEL[shoe.stability],
                `앞뒤 굽 차이 ${dropText(shoe)}`,
                weightText(shoe),
                // 2026-11-10: B·D·2E 기호 대신 홈과 같은 말(좁게·보통·넓게)
                // 2026-12-08: 폭을 확인 못 한 신발(widthUnknown)은 발볼 태그를 뺀다
                shoe.widthOptions.length ? `발볼 ${widthWords(shoe).join("·")}` : null,
                shoe.uses.map(u => USE_LABEL[u]).join("·"),
              ].filter((t): t is string => !!t).map((t, i) => <Tag key={i}>{t}</Tag>)}
            </div>

            <div className="mt-3">
              <div className="flex items-center gap-2 flex-wrap mb-3">
                <span className="text-base font-bold text-gray-900">
                  {priceText(shoe)}
                </span>
                {shoe.successor && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    후속 {shoe.successor} 출시됨
                  </span>
                )}
                {shoe.krAvailability && (
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ml-auto
                  ${shoe.krAvailability === "kr_official" ? "bg-emerald-100 text-emerald-700" :
                    shoe.krAvailability === "kr_parallel" ? "bg-blue-100 text-blue-700" :
                    "bg-orange-100 text-orange-700"}`}>
                  {KR_AVAILABILITY_LABEL[shoe.krAvailability]}
                </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {buyLinks.map((link, li) => (
                  <a key={link.label} href={link.url} target="_blank" rel={link.isAffiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
                    onClick={() => buyClick(shoe, link)}
                    className={`inline-flex w-full justify-center md:w-auto min-h-11 items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg transition-colors
                      ${link.isOfficial || (!hasOfficial && li === 0) ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-gray-700 hover:bg-gray-800 text-white"}`}>
                    {link.isOfficial ? <Store size={16} strokeWidth={1.5} aria-hidden /> : <ShoppingCart size={16} strokeWidth={1.5} aria-hidden />} {link.label}{link.isAffiliate ? " · 제휴" : ""} ↗
                  </a>
                ))}
                <CopyModelName name={`${shoe.brand} ${shoe.model}`} />
                <button
                  onClick={onToggleCompare}
                  disabled={!canAddCompare}
                  className={
                    `text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                      inCompare
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : canAddCompare
                        ? "border-gray-300 bg-white text-gray-600 hover:border-emerald-400 hover:text-emerald-600"
                        : "border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
                    }`
                  }
                >
                  {inCompare ? "✓ 비교 중" : "비교 추가"}
                </button>
              </div>
              {/* 2026-11-10: 공식몰 상품 페이지로 바로 가는 신발(수집기 확인)에는 이 안내가 필요 없다 */}
              {buyLinks.some(l => !l.isOfficial) && (
                <p className="text-xs text-gray-500 mt-1.5">{SELLER_NOTE}</p>
              )}
              {!hasOfficial && (
                // 2026-11-10: 공식몰 링크가 없는 신발 — 한국 공식몰이 안 파는 모델(호카 다수·뉴발란스 520 v9 등)이거나
                // 공식몰이 지금 열리지 않는 곳(브룩스, lib/shoes/affiliate.ts OFFICIAL_DOWN). 첫 판매처를 초록 버튼으로 둔다
                <p className="text-xs text-gray-500 mt-1.5">공식몰에서 팔지 않거나 지금 열리지 않아서, 파는 곳으로 연결해요.</p>
              )}
              {hasOfficial && !buyLinks.some(l => l.isProductPage) && (
                <p className="text-xs text-gray-500 mt-1.5">
                  공식몰에서 안 보이면 위 모델명을 복사해 검색창에 붙여 넣으세요.
                </p>
              )}
            </div>
          </div>
        </div>

        <ul className="mt-4 flex flex-col gap-1">
          {reasons.map((r, idx) => (
            <li key={idx} className="flex gap-2 text-sm text-gray-700">
              <span className="text-emerald-500 shrink-0 mt-0.5">✓</span>{r}
            </li>
          ))}
        </ul>

        <button onClick={onToggle}
          className="mt-4 text-sm text-emerald-600 hover:text-emerald-800 font-medium flex items-center gap-1">
          {expanded ? "접기 ↑" : "상세 스펙 · 유튜브 리뷰 ↓"}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-5 space-y-5">
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-2">주요 컬러웨이</p>
            <div className="flex flex-wrap gap-2">
              {shoe.colorways.map(c => (
                <span key={c} className="text-xs bg-white border border-gray-200 px-2.5 py-1 rounded-full text-gray-700">{c}</span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-2">세부 스펙</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {/* 2026-11-18: 칸마다 뜻 한 줄(SPEC_HELP). 「M9」「D·2E·4E」 같은 기호만 있으면 처음 보는 사람이 읽지 못한다 */}
              {([
                ["앞뒤 굽 차이", dropText(shoe), SPEC_HELP.heelDrop],
                ["밑창 두께", stackText(shoe), SPEC_HELP.stack],
                ["무게", weightText(shoe), SPEC_HELP.weight],
                ["푹신함", shoe.softness ? SOFT_KO[shoe.softness] : NONE, SPEC_HELP.softness],
                ["안정화", STABILITY_LABEL[shoe.stability], SPEC_HELP.stability],
                ["발볼 폭", shoe.widthOptions.length ? shoe.widthOptions.join(" · ") : NONE, widthHelp(shoe)],
                // 2026-09-21: 판단 필드가 선택이 됐다. 추천 결과에는 값이 있는 신발만
                // 오지만(recommend.ts 의 RECOMMENDABLE), 타입상 없을 수 있어 방어한다
                // 2026-10-06: 「권장 체중」「권장 신장」 행을 뺐다 — 출처 없는 사이트 분류이고 체중은 추천에 안 쓴다.
                ["한국 가격", priceText(shoe), shownPrice(shoe).estimated ? SPEC_HELP.priceEstimated : SPEC_HELP.priceKnown],
              ] as [string, string, string][]).map(([label, value, help]) => (
                <div key={label} className="bg-white rounded-lg border border-gray-200 px-3 py-2">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-sm font-medium text-gray-900 mt-0.5">{value}</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-snug">{help}</p>
                </div>
              ))}
            </div>
          </div>

          {/*
            라벨을 "과학적 추천 근거"에서 "설계 특징"으로 바꿨다.
            이 문장들은 플레이트·밑창 같은 제품 설계 설명과 공개 실측 값이다(2026-11-23 효과 주장·제조사 수치를 뺐다).
            논문 인용처럼 보이는 파란 박스에 담아두면 실제 근거 등급보다 높게 읽힌다.
          */}
          {shoe.scienceBasis && <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-xs font-semibold text-blue-700 mb-1">설계 특징</p>
            <p className="text-sm text-blue-800 leading-relaxed">{shoe.scienceBasis}</p>
            <p className="text-xs text-blue-600/70 mt-2 leading-relaxed">
              효과를 시험한 내용은 아니에요.
            </p>
          </div>}

          {/* 2026-10-06: 「이 신발이 최적인 체형」 칩을 뺐다 — 체형 분류는 출처가 없고 추천에 안 쓴다. */}

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-2">유튜브 리뷰 채널별 검색</p>
            <div className="flex flex-wrap gap-2">
              {shoe.youtubeReviews.map(link => (
                <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs bg-red-50 border border-red-200 text-red-700 px-3 py-1.5 rounded-full hover:bg-red-100 transition-colors">
                  ▶ {link.label}
                </a>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">* 각 채널의 해당 모델 영상으로 연결돼요. 광고 관계는 없어요.</p>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 mb-3">구매 방법</p>
            <div className="bg-gray-100 rounded-xl px-4 py-3 flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">모델명 (공식몰 검색창에 붙여넣기)</p>
                <p className="text-sm font-bold text-gray-900 font-mono">{shoe.brand} {shoe.model}</p>
              </div>
              <CopyModelName name={`${shoe.brand} ${shoe.model}`} />
            </div>
            {/*
              ⚠️ 2026-09-16: 여기가 `shoe.buyLinks` 를 **그대로** 쓰고 있었다.
              결과 카드(위)는 `resolveBuyLinks` 를 거치는데 이 자리만 안 거쳐서,
              **상세를 펼친 사람 — 구매 의도가 가장 높은 사람 — 의 클릭이**
              제휴 링크로 안 바뀌고 GA 에도 안 잡혔다. 수수료도 계측도 둘 다 0.

              `pickTwoBuyLinks` 주석(2026-09-08)에 적힌 것과 같은 종류의 실패다 —
              치환 함수는 맞는데 **그 함수를 안 거치는 렌더 경로가 따로 있었다.**
              그래서 이번엔 `check:affiliate` 에 검사를 넣어 기계가 잡게 했다.
            */}
            <div className="flex flex-wrap gap-2 mb-3">
              {resolveBuyLinks(shoe.id, shoe.buyLinks).map(link => (
                <a key={link.label} href={link.url} target="_blank" rel={link.isAffiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
                  onClick={() => buyClick(shoe, link)}
                  className={`inline-flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors
                    ${link.isOfficial ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-gray-700 hover:bg-gray-800 text-white"}`}>
                  {link.isOfficial ? <Store size={16} strokeWidth={1.5} aria-hidden /> : <ShoppingCart size={16} strokeWidth={1.5} aria-hidden />}{link.isOfficial ? "공식 구매하기" : link.label}{link.isAffiliate ? " · 제휴" : ""} ↗
                </a>
              ))}
            </div>
            <div className="text-xs text-gray-400 space-y-1">
              <p>공식몰 접속 → 검색창에 모델명 붙여넣기 → 사이즈·색상 선택 후 구매</p>
              <p>공식몰에서 사면 정품이고, 공식몰의 교환·반품 정책이 적용돼요.</p>
            </div>
            {/* 2026-11-09: 경쟁 리뷰 사이트로 링크하지 않는다(운영자 결정). 어디 값인지는 밝힌다 */}
            <p className="mt-3 text-xs text-gray-500">스펙은 브랜드 공식 표기와 공개된 실측 자료 기준이에요</p>
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * 결과 공유 (2026-12-03) — 「공유」는 휴대폰 공유 창(navigator.share), 없으면 링크 복사. 「링크 복사」는 늘 복사.
 * 통계 「이후 행동」: 공유 버튼을 누르면 share, 링크 복사가 되면 link_copy. 공유 창에서 취소했는지는 세지 않는다
 */
function ShareResultButtons({ buildUrl }: { buildUrl: () => string }) {
  const [done, setDone] = useState<"" | "share" | "copy">("");
  function flash(which: "share" | "copy") {
    setDone(which);
    setTimeout(() => setDone(""), 2000);
  }
  function copy(which: "share" | "copy") {
    navigator.clipboard.writeText(buildUrl()).then(() => {
      if (which === "copy") sendFinderAction("link_copy");
      flash(which);
    }, () => {});
  }
  function share() {
    sendFinderAction("share");
    if (typeof navigator.share === "function") {
      navigator.share({ title: "러닝화 추천 결과", url: buildUrl() }).catch(() => {});
      return;
    }
    copy("share");
  }
  const cls = (on: boolean) => `text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors
        ${on ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-300 bg-white text-gray-600 hover:border-emerald-400 hover:text-emerald-600"}`;
  return (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" onClick={share} className={cls(done === "share")}>
        {done === "share" ? "✓ 링크 복사됨" : "공유"}
      </button>
      <button type="button" onClick={() => copy("copy")} className={cls(done === "copy")}>
        {done === "copy" ? "✓ 링크 복사됨" : "링크 복사"}
      </button>
    </div>
  );
}

/** 「통계에 포함하지 않기」 한 줄 — 첫 화면과 마지막 화면 */
function StatsLine({ off, onToggle, className = "" }: { off: boolean; onToggle: () => void; className?: string }) {
  return (
    <p className={`text-xs leading-relaxed text-gray-400 ${className}`}>
      {off ? (
        <>
          통계에서 뺐어요.{" "}
          <button type="button" onClick={onToggle} className="font-medium text-gray-600 underline underline-offset-2">
            되돌리기
          </button>
        </>
      ) : (
        <>
          키·체중은 구간으로만 받고, 고른 답은 이름·IP(인터넷 접속 주소) 없이 추천 통계에 모아요.{" "}
          <button type="button" onClick={onToggle} className="font-medium text-gray-600 underline underline-offset-2">
            통계에 포함하지 않기
          </button>
        </>
      )}
    </p>
  );
}

/**
 * 친구가 공유한 결과 (2026-12-03). 신발 이름·가격·상세 링크만 — 「왜 추천했는지」는 친구의 몸 정보로 계산한 것이라 보이지 않는다.
 * 주소에는 신발 id 와 용도만 있다. 「나도 받아 보기」는 내 답을 받는 첫 화면으로 간다
 */
function SharedResult({ ids, use, onStart }: { ids: string[]; use: ShoeUse | ""; onStart: () => void }) {
  const shoes = ids.map(id => SHOES.find(s => s.id === id)).filter((s): s is Shoe => !!s);
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-gray-900">
      <header className="mb-6">
        <h1 className="text-[32px] md:text-[40px] font-bold leading-tight text-gray-900">친구가 받은 추천이에요</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-500">
          친구의 발과 몸에 맞춰 고른 {shoes.length}켤레예요{use ? `(용도: ${USE_NAME[use]})` : ""}. 내 발에 맞는 신발은 직접 답하면 골라 드려요.
        </p>
      </header>
      <ul className="flex flex-col gap-3">
        {shoes.map(s => (
          <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{s.brand}</p>
              <p className="truncate font-semibold text-gray-900">{s.model}</p>
              <p className="text-sm text-gray-600">{priceText(s)}</p>
            </div>
            <Link href={`/shoes/${s.id}`}
              className="flex min-h-11 shrink-0 items-center rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:border-emerald-400 hover:text-emerald-700">
              자세히 보기
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onStart}
        className="mt-6 min-h-12 w-full rounded-xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700">
        나도 받아 보기
      </button>
    </main>
  );
}

function CopyModelName({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(name).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <button onClick={copy}
      className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors
        ${copied ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"}`}>
      {copied ? "✓ 복사됨" : "모델명 복사"}
    </button>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600 text-xs">{children}</span>
  );
}

type GuideItem = { href: string; tag: string; title: string; desc: string };

const GUIDE_MAP: Record<string, GuideItem[]> = {
  flat: [
    { href: "/injury/wide-foot",  tag: "발볼",    title: "2E 와이드 뜻, 내 발볼도 넓은 편일까요?",       desc: "와이드 규격이 필요한지 판단하는 법." },
    { href: "/injury/knee-pain",  tag: "무릎",    title: "달리면 무릎 앞이 아파요, 어떻게 해야 낫나요?",              desc: "무릎 앞쪽이 아플 때 — 병원 갈 신호와 운동 2가지." },
    { href: "/injury/it-band",    tag: "무릎",    title: "달리면 무릎 바깥쪽이 아파요, 장경인대일까요?",             desc: "달릴 때 무릎 바깥쪽이 아플 때." },
  ],
  high_arch: [
    { href: "/injury/achilles",   tag: "아킬레스", title: "아킬레스건 통증, 달리기를 쉬어야 하나요?",   desc: "달린 뒤 종아리·아킬레스가 당길 때." },
    { href: "/injury/midfoot",    tag: "착지",    title: "미드풋 착지란? 힐스트라이크면 바꿔야 할까요?",       desc: "초보가 착지법을 바꿔야 하는지." },
  ],
  neutral: [
    { href: "/injury/cadence",    tag: "케이던스", title: "케이던스 높을수록 좋나요? 꼭 180이어야 하나요",                 desc: "지금보다 5~10% 올리면 무릎 부하가 줄었다는 연구(Heiderscheit 2011)." },
    { href: "/injury/beginner-guide", tag: "입문", title: "초보 러너, 일주일에 몇 번 얼마나 뛰나요?",                  desc: "처음 달리기 시작할 때 꼭 알아야 할 것들." },
  ],
};

// 2026-11-23: racing·tempo 설명을 확정 틀로 바꾼 글 내용에 맞춤(옛 「고강도 훈련 전략」「템포런·인터벌」은 본문에 없다)
const USE_GUIDE_MAP: Record<string, GuideItem> = {
  long:   { href: "/injury/first-10k",  tag: "장거리", title: "첫 10km 대회, 준비 기간과 페이스는?",               desc: "하프·풀 준비 전 10km부터 완주하는 법." },
  racing: { href: "/injury/advanced-guide", tag: "숙련", title: "마일리지 많이 뛰는 러너, 조심할 부상은 뭔가요?",               desc: "많이 뛸 때 조심할 부상과 대회 전 훈련 줄이기." },
  tempo:  { href: "/injury/intermediate-guide", tag: "중급", title: "러닝 거리를 늘릴 때, 부상은 어떻게 피하나요?",           desc: "거리를 늘릴 때 다치지 않는 기준과 자주 다치는 곳." },
  daily:  { href: "/injury/rest-day",   tag: "회복",  title: "러닝 쉬는 날, 가볍게라도 움직여야 하나요?",                  desc: "매일 달리고 싶다면 회복일이 더 중요해요." },
};

/**
 * 부상 이력 → 해당 부위 가이드.
 *
 * 7단계에서 부상 이력을 물어놓고 결과 화면에서 아무 데도 쓰지 않고 있었다.
 * 발 타입보다 본인이 직접 고른 부상이 우선이므로 목록 맨 앞에 넣는다.
 */
const INJURY_GUIDE_MAP: Partial<Record<InjuryArea, GuideItem>> = {
  plantar:  { href: "/injury/plantar-fasciitis", tag: "족저근막", title: "족저근막염, 뭘 하면 낫고 얼마나 걸리나요?", desc: "스트레칭보다 효과가 확인된 방법과 회복 기간." },
  knee:     { href: "/injury/knee-pain",         tag: "무릎",     title: "달리면 무릎 앞이 아파요, 어떻게 해야 낫나요?",   desc: "무릎 앞쪽이 계단에서 아프다면 확인할 것들." },
  achilles: { href: "/injury/achilles",          tag: "아킬레스", title: "아킬레스건 통증, 달리기를 쉬어야 하나요?",        desc: "뒤꿈치 위쪽이 당길 때 읽어보세요." },
};

function RelatedGuides({ footType, footWidth, use, injuries }: { footType: FootType; footWidth: FootWidth; use: ShoeUse | ""; injuries: InjuryArea[] }) {
  const guides = [...(GUIDE_MAP[footType] ?? GUIDE_MAP["neutral"])];
  if (footWidth === "wide" && !guides.find(g => g.href === "/injury/wide-foot")) {
    guides.unshift({ href: "/injury/wide-foot", tag: "발볼", title: "2E 와이드 뜻, 내 발볼도 넓은 편일까요?", desc: "와이드 규격이 필요한지 판단하는 방법." });
  }
  // 본인이 고른 부상이 가장 강한 신호다 — 맨 앞으로.
  for (const area of injuries) {
    const g = INJURY_GUIDE_MAP[area];
    if (g && !guides.find(x => x.href === g.href)) guides.unshift(g);
  }
  if (use && USE_GUIDE_MAP[use]) guides.push(USE_GUIDE_MAP[use]);
  const shown = guides.slice(0, 3);

  return (
    <div className="mt-12 pt-8 border-t border-gray-100">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">내 발 타입에 맞는 부상 예방 가이드</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        {shown.map(g => (
          <a key={g.href} href={g.href}
            className="block border border-gray-100 rounded-xl p-4 hover:border-emerald-300 transition-colors bg-white">
            <span className="inline-block text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mb-2">
              {g.tag}
            </span>
            <p className="font-semibold text-gray-900 text-sm leading-snug mb-1">{g.title}</p>
            <p className="text-xs text-gray-500 leading-relaxed">{g.desc}</p>
          </a>
        ))}
      </div>
    </div>
  );
}

function ComparePanel({
  compareIds,
  shoes,
  onClear,
  userWidth,
  userFootType,
}: {
  compareIds: string[];
  shoes: Shoe[];
  onClear: () => void;
  userWidth: FootWidth;
  userFootType: FootType;
}) {
  return (
    <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-gray-900 text-xl">
          {compareIds.length === 1 ? "비교할 신발을 하나 더 선택하세요" : "신발 비교"}
        </h3>
        <button onClick={onClear} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
          ✕ 초기화
        </button>
      </div>
      {compareIds.length === 2 && shoes.length === 2 && (
        <>
          <CompareTable shoes={shoes} userWidth={userWidth} userFootType={userFootType} />
          {/* 2026-10-12: 표의 두께·드롭 숫자를 같은 축척 그림으로 — components/ShoeSideProfile.tsx */}
          <div className="mt-4">
            <ShoeSideProfile shoes={shoes} />
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-500">이 비교를 저장하거나 친구에게 공유하고 싶다면?</p>
            <Link
              href={`/compare/${compareIds[0]}-vs-${compareIds[1]}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-emerald-700 border border-emerald-300 bg-white hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ml-3"
            >
              비교 페이지 열기 ↗
            </Link>
          </div>
        </>
      )}
      {compareIds.length === 1 && shoes[0] && (
        <div className="flex items-center gap-4">
          <div className="flex-1 rounded-xl bg-white border border-emerald-200 p-4">
            <p className="text-sm font-semibold text-gray-900">
              {shoes[0].brand} {shoes[0].model}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">선택됨</p>
          </div>
          <span className="text-2xl text-gray-500">vs</span>
          <div className="flex-1 rounded-xl border-2 border-dashed border-emerald-300 p-4 text-center">
            <p className="text-sm text-emerald-600">신발 카드에서 선택</p>
          </div>
        </div>
      )}
    </div>
  );
}

function CompareTable({ shoes, userWidth, userFootType }: { shoes: Shoe[]; userWidth: FootWidth; userFootType: FootType }) {
  const a = shoes[0];
  const b = shoes[1];
  if (!a || !b) return null;
  void userWidth; void userFootType;
  // 2026-11-18 (3차): 표는 components/ShoeCompareSpecs.tsx 로 옮겼다 — /compare 페이지와 같은 화면을 쓴다.
  // 경위(1차 3열 표 → 2차 딱지 → 3차 이름 띠·색·차이 딱지)는 그 파일 머리말.
  return (
    <div>
      <ShoeCompareSpecs shoes={[a, b]} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[a, b].map((shoe, i) => {
          // 2026-09-16: 여기도 제휴 치환을 안 거치고 있었다(1151행과 같은 사고).
          // 공식 우선 규칙은 `pickTwoBuyLinks` 가 이미 갖고 있으므로 그대로 쓰고,
          // **치환을 먼저 한 뒤에** 고른다 — 순서가 바뀌면 제휴 링크가 안 뽑힌다.
          const link = pickTwoBuyLinks(resolveBuyLinks(shoe.id, shoe.buyLinks))[0];
          return link ? (
            <a
              key={shoe.id}
              href={link.url}
              target="_blank"
              rel={link.isAffiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
              onClick={() => buyClick(shoe, link)}
              aria-label={`${shoe.brand} ${shoe.model} 구매 (새 창)`}
              className={`flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-center text-sm font-semibold text-white transition-colors ${COMPARE_BUTTON_COLORS[i]}`}
            >
              구매하기 ↗
            </a>
          ) : null;
        })}
      </div>
    </div>
  );
}
