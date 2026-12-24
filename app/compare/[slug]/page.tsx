import ShoeSideProfile from "@/components/ShoeSideProfile";
import ShoeCompareSpecs from "@/components/ShoeCompareSpecs";
import { SELLER_NOTE } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { SHOES } from "@/lib/shoes/data";
import { priceText } from "@/lib/shoes/labels";
import { photoSrc } from "@/lib/shoes/photos";
import { discontinuedLast, isDiscontinued } from "@/lib/shoes/market";
import { withFootTypes } from "@/lib/shoes/types";
import type { Shoe } from "@/lib/shoes/types";
import AffiliateNotice from "@/components/AffiliateNotice";
import { affiliateFor, resolveBuyLinks, pickTwoBuyLinks } from "@/lib/shoes/affiliate";
import ShoeJsonLd, { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";


import ShoeImage from "@/components/ShoeImage";
import ShoeGuideLinks from "@/components/ShoeGuideLinks";
import { COMPARE_SLUGS } from "@/lib/compares";
import { SITE_URL } from "@/lib/site";
import { Store, ShoppingCart } from "lucide-react";

// ── 슬러그 파싱 ────────────────────────────────────────────────
// URL: /compare/nb-fuelcell-rebel-v4-vs-hoka-clifton-10
// 슬러그를 "-vs-" 기준으로 분리해 두 신발 ID를 추출
function parseSlug(slug: string): [string, string] | null {
  const idx = slug.indexOf("-vs-");
  if (idx === -1) return null;
  return [slug.slice(0, idx), slug.slice(idx + 4)];
}

// ── generateMetadata: SEO 타이틀·설명 ──────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ids = parseSlug(slug);
  if (!ids) return { title: "신발 비교 — 뛰다가 아메리카노" };

  const a = SHOES.find((s) => s.id === ids[0]);
  const b = SHOES.find((s) => s.id === ids[1]);
  if (!a || !b) return { title: "신발 비교 — 뛰다가 아메리카노" };

  const title = `${a.brand} ${a.model} vs ${b.brand} ${b.model} 비교 — 뛰다가 아메리카노`;
  const description = `${a.brand} ${a.model}과 ${b.brand} ${b.model}을 앞뒤 굽 차이, 밑창 두께, 푹신함, 가격, 무게 같은 스펙으로 비교했어요. 어떤 신발이 내 달리기에 맞는지 확인하세요.`;

  return {
    title,
    description,
    openGraph: { title, description },
    // 2026-09-06: 저장소 전체에 canonical 이 하나도 없었다.
    // metadataBase 는 OG 이미지의 상대경로를 푸는 데만 쓰이고 canonical 을 만들지 않는다.
    // compare 는 동적 라우트라 대소문자·순서 변형이 생길 수 있어 여기가 특히 필요하다.
    alternates: { canonical: `/compare/${slug}` },
  };
}

// ── generateStaticParams: 실제 검색 수요가 있는 페어만 사전 렌더링 ──
export async function generateStaticParams() {
  return COMPARE_SLUGS.map((slug) => ({ slug }));
}

// 사전 렌더링 목록에 없는 URL도 허용 — 요청 시 서버에서 렌더링
export const dynamicParams = true;

// ── 메인 페이지 ─────────────────────────────────────────────────
export default async function ComparePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ids = parseSlug(slug);

  if (!ids) {
    return (
      <NotFound message="올바른 비교 URL이 아니에요. /compare/신발A-vs-신발B 형식으로 접근해주세요." />
    );
  }

  const shoeA = SHOES.find((s) => s.id === ids[0]);
  const shoeB = SHOES.find((s) => s.id === ids[1]);

  if (!shoeA || !shoeB) {
    return <NotFound message="신발 데이터를 찾을 수 없어요. ID를 다시 확인해주세요." />;
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-gray-900">
      {/**
       * 2026-09-12: 구조화 데이터 추가. 이 페이지에 **실제로 보이는 두 신발**만 넣는다.
       * 화면에 없는 것을 구조화 데이터에 넣으면 구글이 스팸으로 본다.
       * 평점·재고는 없으므로 넣지 않았다 — `components/ShoeJsonLd.tsx` 주석 참고.
       */}
      <ShoeJsonLd
        shoes={[shoeA, shoeB]}
        name={`${shoeA.brand} ${shoeA.model} vs ${shoeB.brand} ${shoeB.model}`}
        url={`${SITE_URL}/compare/${slug}`}
      />
      <BreadcrumbJsonLd
        trail={[
          ["러닝화 비교", "/compare/hoka-vs-brooks"],
          [`${shoeA.model} vs ${shoeB.model}`, `/compare/${slug}`],
        ]}
      />
      <AffiliateNotice show={!!(affiliateFor(shoeA.id) || affiliateFor(shoeB.id))} />

      {/* ── 헤더 ── */}
      <header className="mb-8">
        <p className="text-xs font-medium text-emerald-600 mb-2">
          러닝화 비교
        </p>
        <h1 className="text-2xl font-bold text-gray-900 leading-snug">
          {shoeA.brand} {shoeA.model}
          <span className="text-gray-400 mx-2">vs</span>
          {shoeB.brand} {shoeB.model}
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          앞뒤 굽 차이·밑창 두께·푹신함·무게·가격을 한눈에 비교했어요.
        </p>
      </header>

      {/* ── 이미지 + 한줄 요약 ── */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {[shoeA, shoeB].map((shoe, idx) => (
          <div
            key={shoe.id}
            className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col items-center text-center"
          >
            <ShoeImage
              src={photoSrc(shoe)}
              alt={`${shoe.brand} ${shoe.model}`}
              model={shoe.model}
              side={idx === 0 ? "A" : "B"}
            />
            <p className="mt-3 text-xs font-semibold text-emerald-600">
              {shoe.brand}
            </p>
            <p className="font-bold text-gray-900 text-sm leading-tight">
              {shoe.model}
            </p>
            {/* 비교 페이지는 검색으로 직접 들어오는 입구다. 추천 결과 카드에만
                후속작 안내를 달아두면, 여기로 바로 들어온 사람은 구형인 줄 모르고
                비교하고 나간다. 같은 정보를 같은 자리에서 보여줘야 한다. */}
            {shoe.successor && (
              <p className="mt-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                후속 {shoe.successor} 출시됨
              </p>
            )}
            <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
              {shoe.blurb}
            </p>
            <p className="mt-3 text-base font-bold text-gray-900">
              {priceText(shoe)}
            </p>
          </div>
        ))}
      </div>

      {/* ── 스펙 비교 ── 2026-11-18: 3열 표를 러닝화 찾기와 같은 화면(components/ShoeCompareSpecs.tsx)으로 바꿨다.
          옛 표는 가격을 문자열로 비교해 「더 저렴」 ✓ 가 한 번도 안 떴다(numericWinner 가 숫자만 봤다). */}
      <section className="mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-1">스펙 비교</h2>
        <ShoeCompareSpecs shoes={[shoeA, shoeB]} />
      </section>

      {/* ── 두께 그림 (2026-10-12) — 표의 숫자를 같은 축척으로 겹쳐 본다 ── */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-500 mb-3">
          두께를 겹쳐 보기
        </h2>
        <ShoeSideProfile shoes={[shoeA, shoeB]} />
        <Link
          href={`/tools/shoe-side?s=${shoeA.id},${shoeB.id}`}
          className="mt-2 inline-block text-xs text-emerald-700 underline"
        >
          다른 신발을 더해 비교하기 →
        </Link>
      </section>

      {/* ── 어떤 체형에게 맞나? ── */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-500 mb-3">
          어떤 체형에 최적인가?
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {[shoeA, shoeB].map((shoe) => (
            <div
              key={shoe.id}
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <p className="text-xs font-bold text-gray-800 mb-2">
                {shoe.brand} {shoe.model}
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {shoe.blurb}
              </p>
              <div className="mt-3 space-y-1">
                {/* 2026-09-21: 판단 필드. 2026-11-10: 비어 있으면 안정성 구조로 정한 값(types.ts footTypesFromStability) */}
                {withFootTypes(shoe).footTypes.map((ft) => (
                  <span
                    key={ft}
                    className="inline-block text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full mr-1"
                  >
                    {ft === "flat"
                      ? "평발"
                      : ft === "neutral"
                        ? "중립 아치"
                        : "높은 아치"}
                  </span>
                ))}
              </div>
              {shoe.scienceBasis && (
                <p className="mt-3 text-xs text-gray-500 leading-relaxed">{shoe.scienceBasis}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── 구매 링크 ── */}
      <section className="mb-10">
        <h2 className="text-sm font-semibold text-gray-500 mb-3">
          구매하기
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {[shoeA, shoeB].map((shoe) => (
            <div key={shoe.id} className="space-y-2">
              <p className="text-xs font-bold text-gray-700">
                {shoe.brand} {shoe.model}
              </p>
              {/**
               * `.slice(0, 2)` 였다가 바꿨다 — 쿠팡 항목이 `data.ts` 에서 3~4번째라
               * **제휴 링크가 잘려 나가서 화면에 안 나왔다.** 자세한 경위는
               * `lib/shoes/affiliate.ts` 의 `pickTwoBuyLinks` 주석에 있다.
               */}
              {pickTwoBuyLinks(resolveBuyLinks(shoe.id, shoe.buyLinks)).map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel={link.isAffiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                    link.isOfficial
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-gray-700 hover:bg-gray-800 text-white"
                  }`}
                >
                  {/**
                   * 2026-09-08: `· 제휴` 표시가 **빠져 있었다.**
                   *
                   * `resolveBuyLinks` 는 여기서도 쿠팡 링크를 제휴 링크로 갈아끼우는데,
                   * 화면에는 그 사실이 안 나왔다. `/shoe-finder` 는 이미 표시하고 있었다 —
                   * 같은 규칙이 한 페이지에만 적용된 상태였다.
                   *
                   * `lib/shoes/affiliate.ts` 가 스스로 적어 둔 요구사항이다:
                   * "페이지 상단 고지와 별개로, **어느 링크가 제휴인지**를 링크 옆에서도
                   *  알 수 있어야 읽는 사람이 스스로 판단할 수 있다."
                   *
                   * 지금은 등록된 제휴 링크가 0개라 화면에 변화가 없다. 그래서 **지금 고친다** —
                   * 링크를 붙여넣는 날에는 이 누락이 눈에 안 띈 채로 배포된다.
                   */}
                  {link.isOfficial ? <Store size={16} strokeWidth={1.5} aria-hidden className="inline align-[-3px]" /> : <ShoppingCart size={16} strokeWidth={1.5} aria-hidden className="inline align-[-3px]" />} {link.label}
                  {link.isAffiliate ? " · 제휴" : ""} ↗
                </a>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-gray-500">{SELLER_NOTE}</p>
      </section>

      {/* ── CTA ── */}
      <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center">
        <p className="text-xs font-medium text-emerald-600 mb-1">
          어떤 신발이 내 발에 맞는지 모르겠다면?
        </p>
        <h3 className="text-base font-bold text-gray-900 mb-2">
          질문에 답하면 4켤레를 골라 드려요
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          고른 조건에 맞는 이유만 보여 드려요.
        </p>
        <Link
          href="/shoe-finder"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
        >
          내 발에 맞는 러닝화 찾기 →
        </Link>
      </section>

      {/* 2026-11-06 — 두 신발 데이터가 관련 있다고 말하는 가이드 (components/ShoeGuideLinks.tsx 머리말) */}
      <ShoeGuideLinks shoes={[shoeA, shoeB]} />

      {/* ── 다른 비교 보기 ── */}
      <OtherCompares currentA={shoeA} currentB={shoeB} />
    </main>
  );
}

/**
 * 다른 비교 추천
 *
 * ⚠️ 2026-09-06: 여기가 **고아 페이지 18개를 만들고 있었다.**
 *
 * 이전 코드는 `SHOES`에서 현재 두 켤레만 빼고 앞의 4개를 잘라 **새 페어를 즉석에서 만들었다.**
 * 그 조합은 `COMPARE_SLUGS`(22개)와 무관하다. 결과가 두 가지로 갈렸다.
 *
 *   · `COMPARE_SLUGS`의 22개는 **사이트맵에는 있는데 어떤 내부 링크도 가리키지 않았다.**
 *     실제로 들어가는 길은 홈의 `POPULAR_COMPARES` 4개뿐이었다 → 나머지 18개가 고아다.
 *   · 반대로 대장 밖의 임의 조합이 `dynamicParams`를 타고 계속 새로 링크됐다.
 *
 * 사이트맵에 URL을 올려도 **내부 링크가 뒷받침하지 않으면 크롤 우선순위가 낮다.**
 * 구글 유입 2.7%의 원인 중 자동으로 고칠 수 있는 부분이 여기였다.
 * 지금은 **대장(`COMPARE_SLUGS`)에서만 고른다** — 사이트맵과 내부 링크가 같은 목록을 본다.
 */
function OtherCompares({ currentA, currentB }: { currentA: Shoe; currentB: Shoe }) {
  const byId = new Map(SHOES.map((s) => [s.id, s]));
  const current = `${currentA.id}-vs-${currentB.id}`;
  const reversed = `${currentB.id}-vs-${currentA.id}`;

  const pairs: [Shoe, Shoe][] = [];
  for (const slug of COMPARE_SLUGS) {
    if (slug === current || slug === reversed) continue;
    const ids = parseSlug(slug);
    if (!ids) continue;
    const a = byId.get(ids[0]);
    const b = byId.get(ids[1]);
    if (!a || !b) continue;
    // 지금 보고 있는 신발이 낀 비교를 먼저 보여주면 이어보기가 자연스럽다.
    const related = a.id === currentA.id || a.id === currentB.id || b.id === currentA.id || b.id === currentB.id;
    if (related) pairs.unshift([a, b]);
    else pairs.push([a, b]);
    if (pairs.length >= 12) break;
  }

  if (pairs.length === 0) return null;
  // 2026-12-16 단종(공식 판매처 목록에서 안 보임)이 낀 비교는 맨 뒤
  const ordered = discontinuedLast(pairs, ([a, b]) => (isDiscontinued(a.id) ? a.id : b.id));

  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold text-gray-500 mb-3">
        다른 비교 보기
      </h2>
      <div className="flex flex-col gap-2">
        {ordered.map(([a, b]) => (
          <Link
            key={`${a.id}-${b.id}`}
            href={`/compare/${a.id}-vs-${b.id}`}
            className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 hover:border-emerald-300 hover:bg-emerald-50/50 transition-colors"
          >
            <span className="text-sm font-medium text-gray-800">
              {a.brand} {a.model}
              <span className="text-gray-400 mx-2">vs</span>
              {b.brand} {b.model}
            </span>
            {/* 390px 에서 "비교하 / 기 →" 로 쪼개졌다. globals.css 의
                overflow-wrap:anywhere 가 짧은 라벨도 넘긴다 — nowrap 으로 막는다. */}
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-emerald-600">
              비교하기 →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ── 404 폴백 ────────────────────────────────────────────────────
function NotFound({ message }: { message: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-24 text-center text-gray-900">
      <p className="text-xl font-semibold mb-2">신발을 찾을 수 없어요</p>
      <p className="text-sm text-gray-500 mb-6">{message}</p>
      <Link
        href="/shoe-finder"
        className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-emerald-700 transition-colors"
      >
        내 발에 맞는 신발 찾기 →
      </Link>
    </main>
  );
}
