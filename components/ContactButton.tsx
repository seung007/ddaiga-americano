"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * 오른쪽 아래에 떠 있는 문의 단추 (2026-12-26) — 모든 페이지에 하나. 누르면 /contact.
 *
 * · 그림은 FACE 하나다. 캐릭터가 나오면 이 자리만 <Image> 로 바꾼다. 자리와 누르는 넓이는 아래 상자가 정한다
 * · 신발 상세의 휴대폰 바닥 줄 위로 올린다. 바닥에 고정된 줄이 다른 페이지에 새로 생기면 at 을 고친다
 * · 바닥 가운데의 알림(커뮤니티)이나 아래에서 올라오는 창(aria-modal)이 떠 있는 동안은 숨긴다. 알림은 4초 뒤 사라진다.
 *   늘 올려 두면 글이 적은 화면에서 바닥글 메뉴를 계속 가려서, 떠 있을 때만 비킨다
 * · z-1050: Leaflet 지도(1000까지)보다 위, 머리글(1100)과 커뮤니티 알림(1200)보다 아래
 */
const FACE = (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 fill-none stroke-emerald-600" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 5h16v11H10l-5 4v-4H4z" />
    <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" strokeWidth="2.4" />
  </svg>
);

export default function ContactButton() {
  const path = usePathname();
  if (/^\/contact(\/|$)/.test(path)) return null;
  // 신발 상세의 바닥 줄(구매처 보기)은 768px 미만에서만 있고 높이가 73px 이다
  const at = /^\/shoes\/[^/]+$/.test(path)
    ? "bottom-[calc(73px+1rem+env(safe-area-inset-bottom))] md:bottom-4"
    : "bottom-[calc(1rem+env(safe-area-inset-bottom))]";
  return (
    <Link
      href="/contact"
      className={`press fixed right-4 z-[1050] flex h-12 items-center gap-1.5 rounded-full border border-gray-300 bg-white pl-3 pr-4 text-base font-semibold text-[#171717] shadow-md hover:border-emerald-600 print:hidden max-[359px]:px-3 [body:has([aria-modal=true],[role=status].fixed)_&]:invisible ${at}`}
    >
      {FACE}
      <span className="max-[359px]:sr-only">문의</span>
    </Link>
  );
}
