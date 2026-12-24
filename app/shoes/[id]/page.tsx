import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AffiliateNotice from "@/components/AffiliateNotice";
import BuyLinkButtons from "@/components/BuyLinkButtons";
import { photoOf } from "@/lib/shoes/photos";
import ShoeJsonLd, { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import ShoeHeroPhoto from "@/components/ShoeHeroPhoto";
import FinderCta from "@/components/FinderCta";
import FaqSection from "@/components/FaqSection";
import ShoeDetailMotion from "@/components/ShoeDetailMotion";
import ShoeGuideLinks from "@/components/ShoeGuideLinks";
import { shoeFaq } from "@/lib/faq";
import ShoeReactions from "@/components/ShoeReactions";
import ShoeReviews from "@/components/ShoeReviews";
import ShoeSectionTabs from "@/components/ShoeSectionTabs";
import LikeButton from "@/components/LikeButton";
import { enNameOf, koNameOf, nicknamesOf } from "@/lib/shoes/aliases";
import ShoeHeading from "@/components/ShoeHeading";
import { rungOf } from "@/lib/shoes/tiers";
import { predecessorOf, successorOf } from "@/lib/shoes/lineage";
import { officialOf } from "@/lib/shoes/official";
import type { Shoe } from "@/lib/shoes/types";
import { COMPARE_SLUGS } from "@/lib/compares";
import { affiliateFor } from "@/lib/shoes/affiliate";
import { SHOES, LISTED_SHOES } from "@/lib/shoes/data";
import { NEW_FAMILIES } from "@/lib/shoes/auto";
import NewFamilyDetail from "@/components/NewFamilyDetail";
import { hasWide, KRW_UNKNOWN, STABILITY_KO, USE_KO, shownPrice, priceText, stackText, dropText, weightText, feelText, SOFT_KO, NONE, positionOf, THICK_KO, thicknessOf } from "@/lib/shoes/labels";
import { generationDiff, genDiffText, genSummaryText, similarShoes, SUCCESSOR_ONLY_BLURB } from "@/lib/shoes/related";
import { GENDER_FIT_LABEL, KR_AVAILABILITY_LABEL, withFootTypes } from "@/lib/shoes/types";
import { pageUrl } from "@/lib/site";

/**
 * 러닝화 상세 (2026-09-16) — `lib/shoes/data.ts` 한 켤레 = 한 페이지.
 *
 * 러닝라이프 상세는 스펙표 + 태그 + 별점이다. 우리는 별점이 없고(데이터가 없다),
 * 대신 **누구에게 맞는지 · 근거 · 확인 날짜**를 낸다.
 */

export function generateStaticParams() {
  // 2026-12-02: 분류 전 새 계열도 상세가 있다(components/NewFamilyDetail)
  return [...SHOES.map((s) => ({ id: s.id })), ...NEW_FAMILIES.map((s) => ({ id: s.id }))];
}
export const dynamicParams = false;

/** 아래 구매 버튼이 있는 신발만 화면 끝까지 쓴다(viewport-fit). 그래야 아이폰이 아래 안전 영역 값을 준다. 가로로 들었을 때의 좌우 여백은 globals.css 맨 끝 */
export async function generateViewport({ params }: { params: Promise<{ id: string }> }): Promise<Viewport> {
  const { id } = await params;
  return SHOES.some((x) => x.id === id) ? { viewportFit: "cover" } : {};
}

const PAGE = (id: string) => pageUrl(`/shoes/${id}`);

/** 제목·설명 맨 앞 이름 (2026-12-07) — 「호카 클리프톤 10 (Hoka Clifton 10)」. 한글 이름이 없으면 지금처럼 영문 그대로 */
function titleNameOf(brand: string, model: string): string {
  const ko = koNameOf(brand, model);
  return ko ? `${ko} (${enNameOf(brand, model)})` : `${brand} ${model}`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = SHOES.find((x) => x.id === id);
  if (!s) {
    const nf = NEW_FAMILIES.find((x) => x.id === id);
    if (!nf) return {};
    // 2026-12-03: 칸이 빈 신발은 그 값을 설명에서 뺀다. KREAM 주소면 「KREAM」으로 적는다
    const facts = [
      nf.category === "trail" ? "트레일" : null,
      nf.priceKrw !== undefined ? `가격 ${nf.priceKrw.toLocaleString()}원` : null,
      nf.weightG !== undefined ? `무게 ${nf.weightG}g` : null,
      nf.dropMm !== undefined ? `앞뒤 굽 차이 ${nf.dropMm}mm` : null,
    ].filter(Boolean);
    return {
      title: `${titleNameOf(nf.brand, nf.model)} 가격·무게 | 뛰다가 아메리카노`,
      description: `${titleNameOf(nf.brand, nf.model)}${facts.length ? `: ${facts.join(" · ")}` : ""}. 쿠션·안정성·용도는 아직 분류하지 않았어요.`,
      alternates: { canonical: `/shoes/${nf.id}` },
    };
  }
  // 2026-12-23: 소개가 「…의 후속 모델이에요.」뿐이면 이전 세대와 달라진 점으로 바꾼다(lib/shoes/related.ts genSummaryText). 나머지는 그대로
  const head = `${titleNameOf(s.brand, s.model)}: `;
  const summary = SUCCESSOR_ONLY_BLURB.test(s.blurb) ? genSummaryText(s, 155 - head.length) : null;
  return {
    title: `${titleNameOf(s.brand, s.model)} 스펙·가격 — 무게 ${weightText(s)} · 앞뒤 굽 차이 ${dropText(s)} | 뛰다가 아메리카노`,
    description: summary ? head + summary : `${head}${s.blurb}`.slice(0, 155),
    alternates: { canonical: `/shoes/${s.id}` },
  };
}

/**
 * 「처음 러닝화로?」 한 줄 (2026-09-26)
 *
 * 왜: 오픈채팅 전수 분석에서 초보가 카본화(프로4·알파3·줌플라이6)를 사고 나서야 "초보한테는 아니다"를
 * 듣고 되팔지 고민하는 일이 반복됐고, 카본 로드가 든 보스턴을 입문화로 착각한 질문도 있었음.
 *
 * 새 판단을 만들지 않는다 — **계급도와 같은 칸 규칙**(`lib/shoes/tiers.ts` 의 `rungOf`)을 쓰고
 * 칸 설명(`forWho`)을 그대로 옮긴다. 카본화 문장은 카본화 가이드 FAQ 와 같은 내용.
 *
 * ⚠️ 2026-09-26 첫 배포본은 여기서 따로 판정해서 슈퍼블라스트 3을 「대회용」이라고 적었다
 * (계급도에선 「오래 뛰는 날」). 기준을 한 곳으로 합쳐 고쳤다.
 */
function beginnerLine(s: Shoe): { tone: "warn" | "ok" | "info"; text: string } {
  const r = rungOf(s);
  if (s.hasCarbon)
    return {
      tone: "info",
      // 2026-11-23: 「입문자에게 해롭다는 시험은 찾지 못했어요」 → Bruneau 2026(뼈에 부담이 가는 움직임이 조금 늘어남)을 읽고 추천기 안내와 같은 문장으로
      text: "카본 플레이트가 든 신발이에요. 처음이라면 평소에는 쿠션화로 달리고, 이 신발은 빠르게 달리는 날에 조금씩 섞어 쓰기를 권해요. 천천히 달려도 힘이 덜 들었다는 시험이 있지만, 뼈에 부담이 가는 움직임이 조금 늘었다는 시험도 있어요.",
    };
  if (!r && s.priceKrw === undefined) return { tone: "info", text: "국내 정가를 확인하지 못해 계급도 칸에 넣지 않았어요." };
  if (!r) return { tone: "info", text: "계급도 칸에 분류되지 않은 신발이에요." };
  const head = `계급도 「${r.label}」 칸이에요 — ${r.forWho}.`;
  if (r.id === "first" || r.id === "everyday")
    return { tone: "ok", text: `${head} 첫 러닝화 후보가 모인 칸이에요. 내 몸에 맞는지는 신발 찾기로 확인해 보세요.` };
  return { tone: "info", text: `${head} 처음이라면 앞 칸(첫 신발·매일 신는 날)과 같이 비교해 보세요.` };
}

/** 한국어 조사 — 받침 있으면 「이라고도」, 없으면 「라고도」. 숫자는 읽는 소리로 판정(4=사, 6=육 …) */
function rago(word: string): string {
  const last = word.at(-1) ?? "";
  if (/\d/.test(last)) return "013678".includes(last) ? "이라고도" : "라고도";
  const code = last.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) return code % 28 ? "이라고도" : "라고도";
  return "라고도";
}

const FOOT_KO = { flat: "평발", neutral: "중립 아치", high_arch: "높은 아치" } as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 px-4 py-2.5 text-sm">
      <dt className="w-24 shrink-0 font-medium text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 text-gray-800">{children}</dd>
    </div>
  );
}

/**
 * 스펙 옆 「전체 N켤레 중 어디쯤」 (2026-10-13, 벤치마킹: RunRepeat 는 측정값마다 평균·최소~최대를 같이 보여준다)
 *
 * 「38mm」만 보면 두꺼운지 얇은지 모른다. 같은 원장(lib/shoes/data.ts) 전체와 견준 위치만 보여주고
 * **좋다·나쁘다는 붙이지 않는다** — 두께·드롭·무게와 부상의 관계를 이 사이트는 확인하지 못했다(ShoeSideProfile 머리말과 같은 원칙).
 * 무게는 남성 US9 끼리만 비교한다(여성 US8 값과 섞지 않는다).
 */
function Position({ value, all, unit, low, high }: { value: number; all: number[]; unit: string; low: string; high: string }) {
  // 위치 계산은 lib/shoes/labels.ts positionOf 하나 — 신발 소개 틀 문장(scripts/shoe-blurb.mjs)의 「가벼운 편」과 같은 기준 (2026-12-15)
  const p = positionOf(value, all);
  if (!p) return null;
  const { n, min, max } = p;
  const pos = max === min ? 50 : ((value - min) / (max - min)) * 100;
  const where = p.side === "low" ? `${low} 편` : p.side === "high" ? `${high} 편` : "중간쯤";
  return (
    <span className="mt-1 block">
      <span className="relative block h-1.5 rounded-full bg-gray-100" aria-hidden>
        <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-600" style={{ left: `${pos}%` }} />
      </span>
      <span className="mt-1 block text-xs text-gray-500">
        {n}켤레 중 {where} · 범위 {min}~{max}
        {unit}
      </span>
    </span>
  );
}

export default async function ShoeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = SHOES.find((x) => x.id === id);
  if (!s) {
    const nf = NEW_FAMILIES.find((x) => x.id === id);
    if (nf) return <NewFamilyDetail s={nf} />;
    notFound();
  }

  const name = `${s.brand} ${s.model}`;
  const official = officialOf(s.id);
  const similar = similarShoes(s);
  const thick = thicknessOf(s.stackHeightMm);
  /** 구역 이동 탭 — 아래에 실제로 그리는 구역만, 이름은 그 구역 제목 그대로 */
  const tabs = [
    { id: "spec", label: "스펙" },
    ...(similar.length && thick ? [{ id: "similar", label: "비슷한 신발" }] : []),
    { id: "faq", label: "자주 묻는 질문" },
    { id: "buy", label: "구매" },
  ];
  const compares = COMPARE_SLUGS.filter((slug) => slug.split("-vs-").includes(s.id));
  const nameOf = (sid: string) => {
    const x = SHOES.find((y) => y.id === sid);
    return x ? `${x.brand} ${x.model}` : sid;
  };

  return (
    <ShoeDetailMotion>
      <BreadcrumbJsonLd trail={[["러닝화", "/shoes"], [name, `/shoes/${s.id}`]]} />
      <ShoeJsonLd shoes={[s]} name={name} url={PAGE(s.id)} />
      <main className="text-gray-800">
      <div className="mx-auto max-w-5xl px-6 pt-8 md:pt-12">
        <AffiliateNotice show={!!affiliateFor(s.id)} />
        <Link href="/shoes" className="-mt-3 mb-1 inline-flex min-h-11 items-center text-sm text-emerald-600 hover:underline md:mt-0 md:mb-4">
          ← 러닝화 목록
        </Link>

        {/**
          * 2026-11-10 디자인 점검(패턴 30): PC 에서 사진이 220px 칸 하나라 작았다.
          * → 넓은 화면은 사진 왼쪽 크게(약 55%)·정보 오른쪽, 휴대폰은 화면 폭 가득(components/ShoeHeroPhoto).
          *   공식몰 옆모습 사진(lib/shoes/photos.json)이 있으면 그것을 쓴다. 여러 장(3~5장)은 아직 모으지 않았다.
          */}
        <header className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
          <ShoeHeroPhoto src={photoOf(s.id) ? `/shoes/photo/${s.id}.webp` : s.imageUrl} cutout={!!photoOf(s.id)} alt={name} model={s.model} />
          <div className="min-w-0">
            <p className="text-sm text-gray-500">{s.brand}</p>
            <ShoeHeading brand={s.brand} model={s.model} />
            {nicknamesOf(s.model).length > 0 && (
              // 2026-09-26 — 러닝 오픈채팅에서 실제로 쓰인 애칭만 (lib/shoes/aliases.ts)
              <p className="mt-1 text-sm text-gray-500">
                러너들 사이에서는 {nicknamesOf(s.model).map((n) => `「${n}」`).join(" ")}
                {rago(nicknamesOf(s.model).at(-1) ?? "")} 불러요
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {/* 2026-12-16 hyun 님: 가격 옆에 출처·날짜를 쓰지 않는다(원장 주석에만). 확인된 값은 숫자만, 환산·추정값은 「약」만 붙인다.
                  공식몰 자동 확인 값이 목록에 있으면 그 값을 쓴다 — 자동 확인 사실은 홈 화면에만 적는다 */}
              <p className="text-xl text-gray-800">{shownPrice(s).krw === undefined ? <span className="text-base text-gray-600">{KRW_UNKNOWN}</span> : priceText(s)}</p>
              <LikeButton id={s.id} name={name} />
            </div>
            {/* 이 화면의 모서리는 세 가지만 쓴다 (2026-12-24): 상자 2xl(16) · 버튼과 안쪽 칸 xl(12) · 꼬리표 full */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {s.uses.map((u) => (
                <span key={u} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {USE_KO[u]}
                </span>
              ))}
              {hasWide(s) && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">와이드 있음</span>}
              {s.hasCarbon && <span className="rounded-full bg-gray-900 px-2 py-0.5 text-xs text-white">카본 플레이트</span>}
              {s.terrain === "trail" && <span className="rounded-full border border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-700">트레일</span>}
            </div>
          </div>
        </header>
      </div>
      <ShoeSectionTabs tabs={tabs} />
      <article className="mx-auto max-w-5xl px-6 pb-12 [&>*]:max-w-2xl">

        {s.auto && (
          <p className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
            새 모델이에요. 쿠션·안정성·용도·발볼·밑창 두께는 이전 세대{" "}
            <Link href={`/shoes/${s.auto.basedOn}`} className="font-semibold underline underline-offset-2">
              {s.auto.basedOnModel}
            </Link>{" "}
            기준이에요. 이 세대에서 바뀐 점은 아직 따로 확인하지 않았어요.
          </p>
        )}

        {/* 2026-11-23: 같은 모델의 여성판과 공용판을 서로 잇는다 — 목록에는 공용판 한 카드만 보인다(LISTED_SHOES) */}
        {(() => {
          const women = SHOES.find((x) => x.variantOf === s.id);
          const base = s.variantOf ? SHOES.find((x) => x.id === s.variantOf) : undefined;
          if (!women && !base) return null;
          return (
            <p className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800">
              {women ? (
                <>여성용도 있어요. 여성용 무게·발볼·구매처는{" "}
                  <Link href={`/shoes/${women.id}`} className="font-semibold underline underline-offset-2">여성용 보기</Link>에서 볼 수 있어요.</>
              ) : (
                <>이 신발의 여성용이에요. 같은 모델의 기본 정보는{" "}
                  <Link href={`/shoes/${base!.id}`} className="font-semibold underline underline-offset-2">{base!.model}</Link>에서 볼 수 있어요.</>
              )}
            </p>
          );
        })()}

        {s.successor && (() => {
          const next = successorOf(s);
          return (
            <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              후속 모델{" "}
              {next ? (
                <Link href={`/shoes/${next.id}`} className="font-bold underline underline-offset-2">
                  {s.successor}
                </Link>
              ) : (
                <strong>{s.successor}</strong>
              )}
              이(가) 나왔어요. 이전 모델은 할인하는 경우가 있지만 맞는 사이즈가 남아 있지 않을 수 있어요.
              {next && <> 후속작 스펙은 이름을 누르면 볼 수 있어요.</>}
            </p>
          );
        })()}

        {!s.successor && official?.newerModel && (
          <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            공식몰에 다음 세대 <strong>{official.newerModel}</strong>이(가) 판매 중이에요.
          </p>
        )}

        {(() => {
          const prev = predecessorOf(s);
          if (!prev) return null;
          // 2026-12-17 이전 세대와 달라진 점 — 두 원장 값의 차이만(lib/shoes/related.ts generationDiff, 검사 「신발관련블록」)
          const rows = generationDiff(s)?.rows ?? [];
          return (
            <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
              <p>
                이전 세대{" "}
                <Link href={`/shoes/${prev.id}`} className="font-semibold underline underline-offset-2">
                  {prev.model}
                </Link>
                도 목록에 있어요. 이전 모델은 할인하는 경우가 있으니 같이 비교해 보세요.
              </p>
              {rows.length > 0 && (
                <ul className="mt-2 space-y-1 pl-4">
                  {rows.map((r) => (
                    <li key={r.field}>• {genDiffText(r)}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })()}

        {(() => {
          const b = beginnerLine(s);
          const cls =
            b.tone === "warn"
              ? "border-red-200 bg-red-50 text-red-900"
              : b.tone === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-gray-200 bg-gray-50 text-gray-700";
          return (
            <div className={`mt-6 rounded-2xl border p-4 text-sm leading-relaxed ${cls}`}>
              <p className="mb-1 font-semibold">처음 러닝화로?</p>
              <p>{b.text}</p>
              <p className="mt-2 flex flex-wrap gap-x-3 text-xs">
                <Link href="/tier-list" className="underline">
                  러닝화 계급도에서 칸 보기
                </Link>
                {s.hasCarbon && (
                  <Link href="/injury/carbon-plate" className="underline">
                    카본화 근거 정리
                  </Link>
                )}
                <Link href="/shoe-finder" className="underline">
                  나에게 맞는 신발 찾기
                </Link>
              </p>
            </div>
          );
        })()}

        <p className="mt-6 text-base leading-relaxed text-gray-700">{s.blurb}</p>

        <section id="spec" className="mt-8 scroll-mt-32">
          <h2 className="mb-3 text-xl font-bold text-gray-900">스펙</h2>
          {/* 2026-11-24: 밑창 두께와 푹신함을 한 줄로(lib/shoes/labels.ts feelText). 화면에는 값만 — 출처는 lib/shoes/specs.json */}
          {feelText(s) && <p className="mb-3 text-base font-medium text-gray-900">{feelText(s)}</p>}
          <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
            <Row label="무게">
              {weightText(s)}
              {/* 같은 사이즈(mm)로 잰 무게끼리만 위치를 보인다 */}
              {s.weightSizeMm != null && (
                <Position value={s.weightG} all={LISTED_SHOES.filter((x) => x.weightSizeMm === s.weightSizeMm).map((x) => x.weightG)} unit="g" low="가벼운" high="무거운" />
              )}
            </Row>
            <Row label="앞뒤 굽 차이">
              {dropText(s)}
              {s.heelDropMm != null && (
                <Position value={s.heelDropMm} all={LISTED_SHOES.flatMap((x) => (x.heelDropMm != null ? [x.heelDropMm] : []))} unit="mm" low="낮은" high="높은" />
              )}
            </Row>
            {/* 밑창 두께의 「얇은 편·두꺼운 편」은 위 문장의 구간(35mm 이하 / 41mm 이상)으로만 말한다 — 등록 신발끼리의 위치 막대는 다른 말이 돼 뺐다 */}
            <Row label="밑창 두께">
              {stackText(s)}{s.stackHeightMm != null && s.auto?.stackFromBase && " (이전 세대 기준)"}
            </Row>
            <Row label="푹신함">{s.softness ? SOFT_KO[s.softness] : NONE}</Row>
            <Row label="안정성">{STABILITY_KO[s.stability]}</Row>
            <Row label="발볼 옵션">{s.widthOptions.length ? s.widthOptions.join(" · ") : NONE}</Row>
            {s.genderFit && <Row label="신발 틀">{GENDER_FIT_LABEL[s.genderFit]}</Row>}
            <Row label="국내 구매">{s.krAvailability ? KR_AVAILABILITY_LABEL[s.krAvailability] : NONE}</Row>
          </dl>
          <p className="mt-2 text-xs text-gray-400">
            {/* 2026-11-09 운영자 결정: 경쟁 리뷰 사이트(RunRepeat)로 링크를 걸지 않는다.
               2026-11-24 hyun 님 결정: 화면에는 값만 — 「실측」「브랜드 표기」 같은 출처 말을 붙이지 않는다. 출처는 lib/shoes/specs.json 에만 */}
            무게 옆 mm 는 그 무게를 잰 신발 사이즈예요 · 위치는 이 사이트에 등록된 신발끼리 비교한 것이고, 좋고 나쁨을
            뜻하지 않아요 ·{" "}
            <Link href={`/tools/shoe-side?s=${s.id}`} className="text-emerald-700 underline underline-offset-2">
              다른 신발과 두께 겹쳐 보기 →
            </Link>
          </p>
        </section>

        {/**
          * 2026-09-21: 판단 필드가 비어 있을 수 있게 됐다(`lib/shoes/types.ts` 참고).
          * 비어 있으면 이 칸을 **빈칸으로 두지 않고 왜 없는지 적는다.**
          * 「발 모양: 」 뒤가 비어 있으면 고장으로 보이고, 아무 말도 없으면
          * 판단한 신발과 안 한 신발을 구분할 방법이 사라진다.
          */}
        {/* 2026-11-10: 106종 전부 추천 후보가 됐다(lib/shoes/types.ts footTypesFromStability). 사람이 발 모양을 적지 않은 신발은
            안정성 구조로 정한 분류라고 밝힌다 — 전에는 「아직 판단하지 않아 추천에 안 나온다」고 적었다 */}
        {(() => {
          const sf = withFootTypes(s);
          return (
            <section className="mt-8">
              <h2 className="mb-3 text-xl font-bold text-gray-900">이 사이트의 분류</h2>
              <ul className="space-y-1.5 pl-4 text-sm text-gray-700">
                <li>• 발 모양: {sf.footTypes.map((f) => FOOT_KO[f]).join(" · ")}{sf.derivedFootTypes ? " (신발의 안정성 구조로 정함)" : ""}</li>
                {s.genderNote && <li>• {s.genderNote}</li>}
              </ul>
              <p className="mt-2 text-xs text-gray-500">
                이 사이트가 정한 분류예요. 브랜드가 정한 제한이 아니고, 추천 순서에는 쓰지 않아요.
              </p>
            </section>
          );
        })()}

        {/* 2026-11-24: 밑창 두께·푹신함·굽 차이·무게를 말하던 문장은 스펙 칸과 겹쳐 뺐다. 남은 설명이 없으면 칸을 숨긴다 */}
        {s.scienceBasis && (
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-bold text-gray-900">설계 특징</h2>
            <p className="text-sm leading-relaxed text-gray-700">{s.scienceBasis}</p>
            <p className="mt-2 text-xs text-gray-500">효과를 시험한 내용은 아니에요.</p>
          </section>
        )}

        {/* 2026-12-17 비슷한 신발 — 같은 용도 · 같은 밑창 두께 구간의 지금 모델, 브랜드마다 한 켤레(lib/shoes/related.ts similarShoes).
            값은 각 신발의 원장 값 그대로. 좋고 나쁨·추천 문구는 붙이지 않는다 */}
        {(() => {
          if (!similar.length || !thick) return null;
          return (
            <section id="similar" className="mt-8 scroll-mt-32">
              <h2 className="mb-3 text-xl font-bold text-gray-900">비슷한 신발</h2>
              <p className="mb-3 text-sm text-gray-600">
                {s.terrain === "trail" ? "같은 트레일 신발이고" : "같은 용도가 있고"} 밑창 두께가 같은 구간({THICK_KO[thick]})인 지금 모델이에요. 브랜드마다 한 켤레씩 골랐어요.
              </p>
              <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
                {similar.map((x) => (
                  <li key={x.id} className="px-4 py-3 text-sm">
                    <Link href={`/shoes/${x.id}`} className="font-semibold text-gray-900 underline underline-offset-2">
                      {x.brand} {x.model}
                    </Link>
                    <span className="mt-0.5 block text-xs text-gray-600">
                      {priceText(x)} · {weightText(x)} · 밑창 두께 {stackText(x)} · 앞뒤 굽 차이 {dropText(x)}
                      {x.softness ? ` · ${SOFT_KO[x.softness]}` : ""}
                      {x.uses.length ? ` · ${x.uses.map((u) => USE_KO[u]).join("·")}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })()}

        {compares.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-bold text-gray-900">비교해 보기</h2>
            <div className="flex flex-col gap-2 text-sm">
              {compares.map((slug) => {
                const other = slug.split("-vs-").find((x) => x !== s.id)!;
                return (
                  <Link key={slug} href={`/compare/${slug}`} className="text-emerald-600 hover:underline">
                    {name} vs {nameOf(other)} →
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 2026-11-06 — 데이터가 관련 있다고 말하는 가이드만 (components/ShoeGuideLinks.tsx 머리말: 구글 색인 대기 227개) */}
        <ShoeGuideLinks shoes={[s]} className="mt-8" />

        {/* 2026-11-02 — 스펙·가격 표의 값을 질문-답으로. 값이 없는 질문은 만들지 않는다 (lib/faq.ts) */}
        <div id="faq" className="mt-8 scroll-mt-32">
          <FaqSection
            items={shoeFaq(s, official)}
            title={`${s.model}, 자주 묻는 질문`}
            schemaNote={` (뛰다가 아메리카노 확인 기준. 가격·재고는 판매처에서 바뀔 수 있어요.)`}
          />
        </div>

        <section id="buy" className="mt-8 scroll-mt-32">
          <h2 className="mb-3 text-xl font-bold text-gray-900">구매</h2>
          <BuyLinkButtons shoeId={s.id} shoeName={name} links={s.buyLinks} from="shoe-detail" />
          {/* 2026-12-16 hyun 님: 출처·날짜 대신 한 줄. 가격은 한국 판매처 기준으로 확인한 값이고, 시세·할인으로 바뀔 수 있다 */}
          <p className="mt-2 text-xs text-gray-400">가격은 확인한 시점 기준이에요. 판매처와 할인에 따라 달라질 수 있어요.</p>
        </section>

        {s.youtubeReviews.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-bold text-gray-900">리뷰 영상 찾기</h2>
            <div className="flex flex-wrap gap-2">
              {s.youtubeReviews.map((y) => (
                <a
                  key={y.label}
                  href={y.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 hover:bg-red-100"
                >
                  ▶ {y.label}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 2026-10-14 — 외부 후기 모음(블로그·유튜브). 안 모은 신발은 안 그린다. 원칙은 lib/shoes/reviews.ts 주석 */}
        <ShoeReviews shoeId={s.id} />

        {/* 2026-09-23 — 신어본 사람 반응. 근거·경위는 components/ShoeReactions.tsx 주석 */}
        <ShoeReactions shoeId={s.id} shoeName={name} />

        <div className="mt-10">
          <FinderCta
            from="shoe-detail"
            headline="이 신발이 내 몸에 맞는지 확인해 보세요"
            sub={`발 모양·발볼을 넣으면 ${LISTED_SHOES.length}켤레를 내 조건 순서로 줄 세워요.`}
          />
        </div>
      </article>
      {/* 2026-11-10 디자인 점검(패턴 34): 구매가 페이지 맨 아래였다 → 휴대폰은 아래 고정 버튼으로 구매 구역에 바로 간다
          2026-12-24: 높이 56 · 폭 가득, 아래 안전 영역까지 같은 색. fixed 대신 sticky 라 본문이 끝나면 제자리에 멈춰 본문 끝과 바닥글을 가리지 않는다 */}
      <a
        id="buy-bar"
        href="#buy"
        className="sticky bottom-0 z-40 block bg-emerald-600 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 text-center text-base font-semibold text-white hover:bg-emerald-700 focus-visible:-outline-offset-4 focus-visible:outline-white md:hidden"
      >
        구매처 보기 →
      </a>
      </main>
    </ShoeDetailMotion>
  );
}
