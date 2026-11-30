"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

/**
 * 러닝화 두께 비교 — 고르는 칸 두 개 (2026-11-30)
 * 고르면 주소를 ?s=a,b 로 바꾸고, 비교 화면은 서버가 그 주소로 다시 그린다(page.tsx). 링크를 보내면 같은 비교가 열린다.
 * 칸 색은 확정 비교 화면(ShoeCompareSpecs)과 옆모습 그림의 순서 색과 같다 — 첫째 초록, 둘째 남색.
 */

type Item = { id: string; brand: string; model: string };
const DOTS = ["bg-emerald-600", "bg-indigo-600"];

export default function ShoeSidePicker({ catalog, ids }: { catalog: Item[]; ids: string[] }) {
  const router = useRouter();
  const byBrand = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const s of [...catalog].sort((a, b) => (a.brand + a.model).localeCompare(b.brand + b.model))) {
      if (!m.has(s.brand)) m.set(s.brand, []);
      m.get(s.brand)!.push(s);
    }
    return [...m.entries()];
  }, [catalog]);

  function pick(slot: number, id: string) {
    const next = [...ids];
    next[slot] = id;
    router.replace(`/tools/shoe-side?s=${next.join(",")}`, { scroll: false });
    const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
    if (typeof g === "function") g("event", "shoe_side_change", { shoes: next.join(",") });
  }

  return (
    <div className="mb-6 grid grid-cols-2 gap-3">
      {[0, 1].map((slot) => (
        <label key={slot} className="block min-w-0">
          <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-gray-700">
            <span className={`inline-block h-2 w-2 rounded-full ${DOTS[slot]}`} />
            신발 {slot + 1}
          </span>
          <select
            value={ids[slot]}
            onChange={(e) => pick(slot, e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            {byBrand.map(([brand, list]) => (
              <optgroup key={brand} label={brand}>
                {list.map((s) => (
                  // 다른 칸에서 고른 신발은 막는다(같은 신발 두 켤레는 비교가 아니다)
                  <option key={s.id} value={s.id} disabled={s.id === ids[1 - slot]}>
                    {s.model}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
