import type { Metadata } from "next";
import Link from "next/link";
import ShoesBrowser from "@/components/ShoesBrowser";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import { SHOE_COUNT } from "@/lib/shoes/data";

/**
 * 러닝화 목록 (2026-09-16)
 *
 * 러닝라이프(`runninglife.co.kr/shoes`) 구조를 따라간다. 2026-09-16 에 Cowork 가
 * "개수로는 못 이기니 맞춤으로 싸운다"고 했다가 hyun 님 지적으로 뒤집었다 —
 * 목록에서 개수는 "여기 오면 있다"는 신뢰이고, 맞춤은 개수가 많을수록 더 강해진다.
 * 1단계는 **있는 52켤레로 구조**, 2단계가 공식 스펙 확인으로 개수 확대다.
 */

export const metadata: Metadata = {
  title: `러닝화 ${SHOE_COUNT}종 한눈에 — 발볼·쿠션·용도로 고르기 | 뛰다가 아메리카노`,
  description:
    "브랜드·용도·밑창 두께·푹신함·발볼·가격으로 러닝화를 거르고, 발 모양·발볼을 넣으면 내 조건에 맞는 순서로 줄 세워 봐요.",
  alternates: { canonical: "/shoes" },
};

export default function ShoesPage() {
  return (
    <>
      <BreadcrumbJsonLd trail={[["러닝화", "/shoes"]]} />
      <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-12 text-gray-800">
        <h1 className="text-[32px] md:text-[40px] font-bold leading-tight text-gray-900">러닝화</h1>
        {/* 2026-09-17: 설명 문단·링크 3개를 뺐다. 목록과 필터가 첫 화면에 바로 보이게 */}
        {/* 2026-12-07: 분류 전 신발(자동 확인)을 맨 아래 따로 두지 않고 본 목록에 합쳤다 — ShoesBrowser 머리 주석 */}
        <ShoesBrowser />
        {/* 2026-12-24: 목록을 다 본 사람에게 신어 볼 곳을 잇는다. 첫 화면은 그대로 둔다 */}
        <p className="mt-10 text-sm text-gray-700">
          신어 보고 사고 싶다면 <Link href="/shoe-map" className="font-semibold text-emerald-700 underline">Shoe Map</Link>에서 서울 매장을 찾아보세요.
        </p>
        {/* 2026-12-26: 용품 화면으로 가는 길은 여기 하나만 둔다(상단 메뉴는 그대로) */}
        <p className="mt-3 text-sm text-gray-700">
          입을 옷과 용품은 <Link href="/gear" className="font-semibold text-emerald-700 underline">러닝 복장·용품</Link>에서 기온으로 골라 보세요.
        </p>
      </main>
    </>
  );
}
