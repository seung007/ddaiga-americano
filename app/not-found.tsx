import type { Metadata } from "next";
import Link from "next/link";

/** 없는 주소 화면 (2026-12-24). 지난 대회·없는 신발의 `notFound()` 도 여기로 온다. 카드 모양은 app/tools/page.tsx 와 같다 */
export const metadata: Metadata = {
  title: "페이지를 찾을 수 없어요 | 뛰다가 아메리카노",
};

const LINKS = [
  { href: "/shoe-finder", title: "내 신발 찾기", desc: "용도와 발볼, 발 모양을 넣으면 조건에 맞는 4켤레를 골라 드려요." },
  { href: "/shoes", title: "러닝화", desc: "브랜드와 용도, 가격으로 골라 봐요." },
  { href: "/races", title: "대회 일정", desc: "접수 중인 대회와 마감일을 봐요." },
];

export default function NotFound() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-12">
      <h1 className="text-[32px] md:text-[40px] font-bold leading-tight text-gray-900 mb-3">페이지를 찾을 수 없어요</h1>
      <p className="mb-8 leading-relaxed text-gray-600">주소가 바뀌었거나 없는 페이지예요.</p>

      <div className="space-y-4">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="block rounded-2xl border border-gray-200 p-6 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <h2 className="mb-2 text-xl font-semibold text-gray-900">{l.title}</h2>
            <p className="text-sm leading-relaxed text-gray-600">{l.desc}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
