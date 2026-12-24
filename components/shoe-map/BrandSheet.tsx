"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { ALL, NAMES } from "@/lib/shoe-map/core";

/**
 * 브랜드 고르기 창 (2026-12-24) — 이름 27개를 하나도 접지 않고 두 묶음으로 보여 준다.
 * 가로로 미는 칩 줄은 뒤쪽 이름이 화면 밖에 숨고, 지도 위에 펼치면 지도를 아래로 민다. 그래서 러닝화 목록 필터
 * (ShoesBrowser)와 같은 「아래에서 올라오는 창」을 쓴다. 근거: docs/조사/벤치마킹_2026-09-12.md 「추가 측정 — 매장 지도의 브랜드 고르기」
 */
export default function BrandSheet({ value, onPick, onClose }: { value: string; onPick: (id: string) => void; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = boxRef.current;
    box?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !box) return;
      const all = [...box.querySelectorAll<HTMLElement>("button")];
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const chip = (id: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={value === id}
      onClick={() => onPick(id)}
      className={`h-11 whitespace-nowrap rounded-xl border px-1 text-sm ${value === id ? "border-emerald-600 bg-emerald-50 font-semibold text-emerald-700" : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"}`}
    >
      {id}
    </button>
  );
  return (
    // z 는 머리글(1100)보다 위여야 한다 — 창이 머리글 밑으로 들어가면 닫기가 안 눌린다
    <div className="fixed inset-0 z-[1200]" role="dialog" aria-modal="true" aria-labelledby="shoe-map-brand-h">
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={onClose} className="sheet-fade absolute inset-0 bg-black/40" />
      <div ref={boxRef} className="sheet-up absolute inset-x-0 bottom-0 mx-auto flex max-h-[85vh] max-w-xl flex-col rounded-t-3xl bg-white">
        <div className="flex items-center justify-between pl-5 pr-3 pt-3">
          <h2 id="shoe-map-brand-h" className="text-xl font-bold text-gray-900">어떤 매장을 볼까요</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="grid size-11 place-items-center">
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-1">
          <div className="grid grid-cols-3 gap-2">{chip(ALL)}</div>
          <h3 className="mb-2 mt-4 text-sm font-semibold text-gray-900">브랜드</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{NAMES.filter((n) => n.kind === "brand").map((n) => chip(n.id))}</div>
          <h3 className="mb-2 mt-4 text-sm font-semibold text-gray-900">여러 브랜드를 파는 곳</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{NAMES.filter((n) => n.kind === "shop").map((n) => chip(n.id))}</div>
        </div>
      </div>
    </div>
  );
}
