/**
 * 「통계에 포함하지 않기」 설정 (2026-12-03) — 켜면 신발 찾기 통계(Supabase)와 추천기 관련 GA 이벤트를 둘 다 보내지 않는다.
 * 신발 목록을 끌어오지 않는 작은 파일로 따로 뒀다 — 홈 추천기 카드도 이 파일만 읽는다. 전송 코드는 lib/finderStats.ts
 */
import { gtagEvent } from "@/lib/gtag";

const OFF_KEY = "ddaiga:noStats";
/** 저장이 막힌 브라우저(비공개 창 등)에서도 이 페이지에 있는 동안은 끈 상태를 지킨다 */
let offInMemory = false;

export function statsOff(): boolean {
  if (offInMemory) return true;
  try {
    return window.localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}

export function setStatsOff(off: boolean) {
  offInMemory = off;
  try {
    if (off) window.localStorage.setItem(OFF_KEY, "1");
    else window.localStorage.removeItem(OFF_KEY);
  } catch {
    /* 저장이 막힌 브라우저 — 이 페이지에서만 꺼진다 */
  }
}

/** 추천기 관련 GA 이벤트. 통계를 끈 브라우저는 보내지 않는다 */
export function finderEvent(name: string, params: Record<string, unknown>) {
  if (statsOff()) return;
  gtagEvent(name, params);
}

