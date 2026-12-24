"use client";

import { useEffect, useState } from "react";

/**
 * 신발 상세의 구역 이동 탭 (2026-12-24) — 머리글(61px) 바로 아래에 붙어 따라온다.
 * 이름은 화면에 있는 구역 제목에서만 고른다. 그 신발에 없는 구역은 부르는 쪽(app/shoes/[id]/page.tsx)이 뺀다.
 * 네 개까지다 — 360px 폭에서 한 줄에 다 보이는 수(다섯이면 마지막이 잘린다).
 */
export type SectionTab = { id: string; label: string };
/** 구역 제목이 이 줄까지 올라오면 그 구역을 보는 중으로 친다. 구역의 scroll-mt-32(128px)보다 조금 아래 */
const LINE = 140;

export default function ShoeSectionTabs({ tabs }: { tabs: SectionTab[] }) {
  const [now, setNow] = useState("");

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const boxes = tabs.flatMap((t) => {
        const r = document.getElementById(t.id)?.getBoundingClientRect();
        return r ? [{ id: t.id, top: r.top, bottom: r.bottom }] : [];
      });
      const at = boxes.filter((b) => b.top <= LINE).at(-1);
      // 마지막 구역을 지나 후기까지 내려갔으면 아무 탭도 켜지 않는다
      setNow(!at || (at === boxes.at(-1) && at.bottom <= LINE) ? "" : at.id);
    };
    const onMove = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onMove();
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
    };
  }, [tabs]);

  return (
    <nav aria-label="이 화면의 구역" className="sticky top-[61px] z-30 mt-6 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl overflow-x-auto px-2 md:gap-4 md:px-4">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={now === t.id ? "location" : undefined}
            className={`flex h-12 flex-auto items-center justify-center whitespace-nowrap border-b-2 px-2 text-[15px] focus-visible:-outline-offset-4 md:flex-none ${
              now === t.id ? "border-gray-900 font-semibold text-gray-900" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
