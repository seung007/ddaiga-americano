"use client";

import { shoePlaceholder } from "@/lib/shoes/placeholder";

/**
 * 신발 상세의 대표 사진 (2026-12-24) — /shoes/[id] 와 분류 전 상세(NewFamilyDetail)가 같이 쓴다.
 *
 * 휴대폰은 화면 폭 가득, PC 는 예전처럼 왼쪽 55%.
 * 사진은 자르지 않는다(object-contain). 줄 높이를 상자에 묶어야(grid-rows) 세로형 사진이 상자를 넘지 않는다(PR 107).
 * 상자 비율과 바탕색은 사진 종류로 정한다 — 사진 둘레에 다른 색 띠가 안 보이게. 2026-12-24 에 바깥 주소 사진 138장을 재서 정했다.
 * 비율이 다른 사진이 와도 잘리지 않고 바탕색이 보일 뿐이다.
 */
const BOX =
  "-mx-6 grid shrink-0 grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden md:mx-0 md:aspect-[4/3] md:w-[55%] md:rounded-2xl md:p-10";
/** 저장소 사진: 배경을 지운 옆모습 */
const CUTOUT = "aspect-[5/4] bg-[#f5f5f5]";
/** 발에 신은 사진 126장은 전부 3:2 */
const WORN = "aspect-[3/2] bg-[#f5f5f5]";
/** 나이키 공식 사진은 4:5 이고 바탕이 옅은 회색 */
const TALL = "aspect-[4/5] bg-[#f5f5f5]";
/** 나머지 공식몰 사진은 거의 정사각형 · 흰 바탕 */
const PLAIN = "aspect-square bg-white";

function frameOf(src: string | undefined, cutout: boolean): string {
  if (cutout || !src) return CUTOUT;
  if (src.startsWith("https://cdn.runrepeat.com/")) return WORN;
  if (src.startsWith("https://static.nike.com/")) return TALL;
  return PLAIN;
}

export default function ShoeHeroPhoto({ src, cutout, alt, model }: { src?: string; cutout: boolean; alt: string; model: string }) {
  return (
    <div className={`${BOX} ${frameOf(src, cutout)}`}>
      {/* 첫 화면 사진이라 미루지 않고 먼저 받는다. 실패하면 자체 그림(ShoeThumb 와 같은 규칙) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src || shoePlaceholder(model, 280, 280)}
        alt={alt}
        fetchPriority="high"
        referrerPolicy="no-referrer"
        className="h-full w-full object-contain"
        onError={(e) => {
          const el = e.currentTarget;
          el.onerror = null;
          el.src = shoePlaceholder(model, 280, 280);
        }}
      />
    </div>
  );
}
