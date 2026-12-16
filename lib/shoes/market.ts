import MARKET from "./market.json";
import { officialOf } from "./official";

/**
 * 판매처 가격·판매 여부 (2026-12-16)
 *
 * `market.json` 은 비공개 저장소 ddaiga-pipeline 의 수집기만 쓴다. 사람이 고치지 않는다.
 * 공식몰 기록이 없는 브랜드(Hoka · Adidas · Brooks 등)를 판매처 목록(KREAM · 그랜드스테이지 등)에서 읽은 값이다.
 * 계약: `market.contract.json`, 검사: `scripts/check-market.mjs`. 화면에 출처·날짜는 쓰지 않는다(12-16 hyun 님).
 *   listPriceKrw — 판매처가 「정가·정상가」로 적은 값만
 *   salePriceKrw — 즉시구매가·판매가(「약」으로만 보인다)
 *   available    — false 면 수집기가 단종으로 판정한 것(판정 규칙은 수집기 쪽, 근거는 수집기 사건 기록)
 */
export type MarketEntry = {
  /** 2026-12-17 온유어마크 추가 — 호카를 읽는 곳(수집기 PR #37 시험: robots 전체 허용, 「소비자가」가 글자로 적힘) */
  source: "KREAM" | "무신사" | "그랜드스테이지" | "아디다스 공식몰" | "온유어마크";
  url: string;
  listPriceKrw?: number;
  salePriceKrw?: number;
  soldOut?: boolean;
  available: boolean;
  firstSeen: string;
  lastSeen: string;
  checkedAt: string;
};

export function marketOf(id: string): MarketEntry | null {
  return (MARKET as unknown as Record<string, MarketEntry>)[id] ?? null;
}

/**
 * 단종 — 지우지 않고 모든 곳에서 맨 뒤로 보낸다(소프트 딜리트, 2026-12-16 hyun 님:
 * 「단종은 다시 출시가 안 되어 살 수 없으니 모든 것에서 제일 후순위, 정보만 볼 수 있게. 우리 데이터 자산이니까 소프트 딜리트」)
 *   · 공식몰 기록이 있으면 그것만 본다 — listed === false 면 단종(official.json, 「2일 연속 안 보였다」)
 *   · 공식몰 기록이 없으면 판매처 기록 — available === false 면 단종
 *   · 둘 다 없으면 단종 아님. 모르는 것을 단종으로 치지 않는다
 * 화면에는 표시하지 않는다(2026-12-16 hyun 님: 수집기가 자동으로 확인하니 내부 판정으로만) — 순서·추천 제외·공식몰 버튼 숨김에만 쓴다
 */
export function isDiscontinued(id: string): boolean {
  const o = officialOf(id);
  if (o) return o.listed === false;
  return marketOf(id)?.available === false;
}

/** 단종을 뒤로 — 같은 묶음 안의 순서는 그대로(안정 정렬). 이미 정렬한 배열 뒤에 붙여 쓴다 */
export function discontinuedLast<T>(list: readonly T[], idOf: (x: T) => string): T[] {
  return [...list.filter((x) => !isDiscontinued(idOf(x))), ...list.filter((x) => isDiscontinued(idOf(x)))];
}
