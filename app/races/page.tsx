import type { Metadata } from "next";
import Link from "next/link";
import { upcomingRaces, racesTitle, daysUntil, distanceLabel, currentStatus, openUntil, regionGroup } from "@/lib/races";
import RaceFilterList, { type RaceItem } from "@/components/RaceFilterList";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import FinderCta from "@/components/FinderCta";
import RaceJourney from "@/components/RaceJourney";
import { pageUrl } from "@/lib/site";

/**
 * 마라톤 대회 일정 — **재방문을 만드는 축.**
 *
 * 신발은 1년에 한 번 사지만 대회는 계속 찾는다.
 * 자세한 설계 의도는 `lib/races.ts` 주석에.
 *
 * ⚠️ 이 페이지는 **데이터가 비어 있어도 정상 동작해야 한다.**
 * 아직 등록된 대회가 0건인 상태로 배포된다. 빈 화면에 "준비 중"만 띄우면
 * 방문자가 고장으로 읽으므로, **왜 비어 있고 무엇을 대신 볼 수 있는지** 적는다.
 */

const PAGE_URL = pageUrl("/races");

/** 2026-12-24: 제목의 연도와 달이 글자로 박혀 있어 2027년 대회가 나오는 화면에 「2026 · 10·11월」이 남았다. 요청마다 대회 목록에서 계산한다 */
export function generateMetadata(): Metadata {
  return {
    title: `${racesTitle()} | 뛰다가 아메리카노`,
    description:
      "전국 마라톤·러닝 대회 일정을 접수 상태·참가비와 함께 정리하고, 대회 공식 홈페이지로 바로 연결합니다.",
    alternates: { canonical: "/races" },
  };
}

/**
 * 2026-11-06: `revalidate = 21600` 을 뺐다. 「하루 네 번 다시 만든다」고 적어 뒀지만 실제로는
 * 6시간이 지난 뒤 **첫 방문자에게 옛 화면을 주고** 그 뒤에 다시 만든다(방문이 드물면 며칠 전 화면).
 * 미리보기 홈에서 11/6 에 「11/05 마감 · 오늘 마감」이 실제로 떴다. 마감이 지난 대회를 「오늘 마감」으로 보이는 건 틀린 정보라
 * 날짜로 계산하는 페이지는 요청마다 그린다. 방문이 월 수백 건이라 서버 부담은 작다.
 */
export const dynamic = "force-dynamic";

export default function RacesPage() {
  const races = upcomingRaces();
  const items: RaceItem[] = races.map((r) => ({
    race: r,
    status: currentStatus(r),
    group: regionGroup(r.region),
    dday: daysUntil(r.date),
    distances: r.distancesKm.map(distanceLabel).join(" / "),
    until: openUntil(r),
  }));

  return (
    <>
      <BreadcrumbJsonLd trail={[["대회 일정", "/races"]]} />
      <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-12 text-gray-800">
        <h1 className="text-[32px] md:text-[40px] font-bold leading-tight text-gray-900">마라톤 대회 일정</h1>
        {/* 2026-09-17: 설명 문단과 노란 경고 상자를 한 줄로. 출처 설명은 화면에서 뺐다(공식 홈페이지만 링크) */}
        <p className="mt-2 text-sm text-gray-500">접수 상태는 날짜에 맞춰 바뀝니다. 신청 전 공식 홈페이지를 한 번 더 확인하세요.</p>

        {races.length === 0 ? (
          /* 빈 상태 — "준비 중"만 띄우면 고장으로 읽힌다. 이유와 대안을 적는다. */
          <div className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 p-6">
            <p className="font-semibold text-gray-900">아직 등록된 대회가 없습니다</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              일정은 <strong>접수처를 직접 열어 확인한 것만</strong> 올립니다. 다른 곳의 목록을
              그대로 복제하면 빨리 채울 수 있지만, 그건 저희가 확인한 정보가 아닙니다.
              날짜가 틀리면 참가비와 시간이 날아갑니다.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              그동안 대회 준비에 도움이 될 글을 모아 뒀습니다.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <Link href="/injury/first-10k" className="text-emerald-600 hover:underline">
                첫 10km 준비물과 페이스 전략 →
              </Link>
              <Link
                href="/injury/half-marathon-race-day"
                className="text-emerald-600 hover:underline"
              >
                하프 대회 당일 체크리스트 →
              </Link>
              <Link href="/tools/pace" className="text-emerald-600 hover:underline">
                목표 기록 · 구간 통과 시간 계산 →
              </Link>
            </div>
          </div>
        ) : (
          <RaceFilterList items={items} />
        )}

        {/* 2026-10-13 — 상세와 같은 「대회까지 순서」를 D-day 없이 거리별 링크로. 목록 아래라 필터를 밀어내지 않는다 */}
        {races.length > 0 && (
          <div className="mt-10">
            <RaceJourney />
          </div>
        )}

        <div className="mt-10">
          <FinderCta
            from="races"
            headline="대회 날 신을 신발, 지금 신는 것과 달라야 할 수도 있습니다"
            sub="용도와 발볼, 발 모양을 넣으면 조건에 맞는 4켤레를 골라 드려요."
          />
        </div>
      </main>
    </>
  );
}
