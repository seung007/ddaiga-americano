import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/ShoeJsonLd";
import ShoeMap from "@/components/shoe-map/ShoeMap";
import { slimRows, type StoreRow } from "@/lib/shoe-map/core";
import data from "@/lib/shoe-map/stores.json";

export const metadata: Metadata = {
  title: "Shoe Map, 서울 러닝화 매장 찾기 | 뛰다가 아메리카노",
  description: "서울에서 러닝화를 신어 볼 매장을 지도에서 찾아요. 브랜드로 고르고 위치, 영업 시간, 전화번호를 한 번에 봐요.",
  alternates: { canonical: "/shoe-map" },
};

export default function ShoeMapPage() {
  return (
    <>
      <BreadcrumbJsonLd trail={[["Shoe Map", "/shoe-map"]]} />
      <main className="mx-auto w-full min-w-0 max-w-3xl px-5 pb-12 pt-5 text-gray-800">
        <h1 className="text-[28px] font-bold leading-tight text-gray-900">Shoe Map</h1>
        <p className="mt-1 text-sm text-gray-600">서울 러닝화 매장 찾기</p>
        <ShoeMap rows={slimRows(data.stores as StoreRow[])} />
      </main>
    </>
  );
}
