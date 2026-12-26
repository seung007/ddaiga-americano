import type { Metadata } from "next";
import { GEAR_COUNT, ITEMS, PARTS, bandOf } from "@/lib/gear/data";
import { PartChips, TempPicker } from "@/components/gear/GearNav";
import { OutfitSections, PartSection } from "@/components/gear/GearSections";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";

/**
 * 러닝 복장·용품 첫 화면 (2026-12-26 운영자 지시)
 * 순서: 기온 고르기(6구간 · 계절 이름표) → 부위 → 품목 → 상품 카드. 기온을 고르지 않아도 부위와 품목으로 본다.
 * 자료는 수집기가 쓴 lib/gear/*.json. 기온과 쪽은 주소(?t=, ?p=)에 두어 링크만으로 움직인다.
 */
export const metadata: Metadata = {
  title: "러닝 복장·용품 — 기온과 부위로 고르기 | 뛰다가 아메리카노",
  description: `기온을 고르면 그날 입을 옷부터 보여 드려요. 상체·하체·모자·장갑·양말·소품까지 러닝 용품 ${GEAR_COUNT.toLocaleString("ko-KR")}개의 정가와 판매처를 모았어요.`,
  alternates: { canonical: "/gear" },
};

export default async function GearPage({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const band = bandOf((await searchParams).t);
  return (
    <>
      <BreadcrumbJsonLd trail={[["러닝 복장·용품", "/gear"]]} />
      <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-12 text-gray-800">
        <h1 className="text-[32px] font-bold leading-tight text-gray-900 md:text-[40px]">러닝 복장·용품</h1>
        <p className="mt-6 text-base font-semibold text-gray-900">몇 도에 달리나요?</p>
        <TempPicker path="/gear" items={ITEMS} band={band} />
        <PartChips band={band?.id} />
        {band ? <OutfitSections items={ITEMS} band={band.id} /> : PARTS.map((p) => <PartSection key={p.slug} {...p} />)}
      </main>
    </>
  );
}
