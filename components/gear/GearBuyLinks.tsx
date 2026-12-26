"use client";

import { gtagEvent } from "@/lib/gtag";
import { SELLER_NOTE } from "@/lib/site";

type L = { label: string; url: string; isOfficial: boolean };

/**
 * 용품 판매처 링크 (2026-12-26). 버튼 모양은 components/BuyLinkButtons.tsx 와 같다.
 * 그 부품을 그대로 쓰지 않은 까닭: 신발 규칙은 공식몰이 없으면 다나와·쿠팡 검색을 앞으로 보내는데, 용품은 상품 페이지가 있는 판매처가 앞이어야 한다.
 * 용품에는 제휴 링크가 없다 — sponsored 를 붙이지 않는다.
 */
export default function GearBuyLinks({ name, shops, searches }: { name: string; shops: L[]; searches: L[] }) {
  const lead = shops.find((l) => l.isOfficial) ?? shops[0];
  const row = (links: L[]) => (
    <div className="mt-3 flex flex-wrap gap-2">
      {links.map((l) => (
        <a
          key={l.url}
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => gtagEvent("buy_link_click", { shoe: name, store: l.label, affiliate: "no", from: "gear_detail" })}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors ${
            l === lead ? "bg-emerald-600 hover:bg-emerald-700" : "bg-gray-700 hover:bg-gray-800"
          }`}
        >
          {l.label} ↗
        </a>
      ))}
    </div>
  );
  return (
    <>
      <h2 className="mt-8 text-xl font-bold text-gray-900">판매처</h2>
      {row(shops)}
      {searches.length > 0 && (
        <>
          <p className="mt-5 text-sm text-gray-600">이름으로 찾아보기</p>
          {row(searches)}
        </>
      )}
      <p className="mt-3 text-xs text-gray-500">{SELLER_NOTE}</p>
    </>
  );
}
