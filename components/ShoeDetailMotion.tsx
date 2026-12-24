"use client";

import type { MouseEvent, ReactNode } from "react";
import css from "./ShoeDetailMotion.module.css";

/**
 * 신발 상세의 움직임 두 가지 (2026-12-24): 버튼 눌림 150ms(옆의 .module.css), 화면 안 구역 이동 250ms.
 * 화면 전체를 감싸 두어 구역 탭 · 아래 구매 버튼 어느 쪽이 없어도 그대로 동작한다.
 *
 * 브라우저의 scroll-behavior: smooth 는 걸리는 시간을 정할 수 없어 직접 옮긴다.
 * 움직임 줄이기 설정이거나 키보드로 누르면(detail 0) 손대지 않는다 — 브라우저가 바로 옮기고 초점도 같이 옮긴다.
 */
const MOVE_MS = 250;

function onClick(e: MouseEvent<HTMLElement>) {
  if (e.defaultPrevented || e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const hash = (e.target as Element).closest('a[href^="#"]')?.getAttribute("href");
  const to = hash && document.getElementById(hash.slice(1));
  if (!to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault();
  if (window.location.hash !== hash) window.history.pushState(null, "", hash);

  const from = window.scrollY;
  const margin = parseFloat(getComputedStyle(to).scrollMarginTop);
  const start = performance.now();
  // 옮기는 중에 손가락이나 휠로 움직이면 바로 멈춘다
  const stop = new AbortController();
  for (const type of ["touchstart", "wheel"]) window.addEventListener(type, () => stop.abort(), { passive: true, signal: stop.signal });
  const step = (now: number) => {
    if (stop.signal.aborted) return;
    const t = Math.min(1, Math.max(0, now - start) / MOVE_MS);
    // 옮기는 사이 사진이 늦게 떠 화면이 밀릴 수 있어 목적지를 매번 다시 잰다
    const goal = window.scrollY + to.getBoundingClientRect().top - margin;
    window.scrollTo(0, from + (goal - from) * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
    else stop.abort();
  };
  requestAnimationFrame(step);
}

export default function ShoeDetailMotion({ children }: { children: ReactNode }) {
  return (
    <div className={css.motion} onClick={onClick}>
      {children}
    </div>
  );
}
