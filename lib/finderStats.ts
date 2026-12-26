/**
 * 신발 찾기 통계 (2026-12-03) — 방문자 브라우저에서 Supabase 로 바로 보낸다. GitHub 저장소를 거치지 않는다.
 * 표 구조와 권한: supabase/2026-12-03_finder_stats.sql
 *
 * 보내는 것: 추천기 답의 선택지 값 · 추천된 신발 id · 종류(answered/shared_view). 이후 행동(구매·공유·링크 복사·비교)은 따로.
 * 보내지 않는 것: IP·기기 번호·정확한 시각·자유 입력 글. 날짜는 서버가 일 단위로 채운다.
 *
 * 「통계에 포함하지 않기」(2026-12-03 hyun 님 결정 ⑤): 켜면 Supabase 전송과 **추천기 관련 GA 이벤트**를 둘 다 보내지 않는다.
 *   GA 이벤트는 `finderEvent`(lib/finderOptOut.ts)로만 보낸다. 페이지 방문 기록(GA page_view)은 사이트 전체 설정이라 여기서 끄지 않는다.
 * 전송 실패는 화면에 아무 영향이 없다 — 기다리지 않고, 던지지 않는다.
 * 신발 id 가 사이트 목록에 있는지는 여기서 본다(DB 는 형식만 본다 — hyun 님 결정 ①, 안 A).
 */
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { SHOES } from "@/lib/shoes/data";
import { statsOff } from "@/lib/finderOptOut";

export { finderEvent, setStatsOff, statsOff } from "@/lib/finderOptOut";

const SHOE_IDS = new Set(SHOES.map((s) => s.id));

/** 사이트 목록에 있는 신발만, 중복 없이, 앞에서 4개 */
export function knownShoeIds(ids: readonly string[]): string[] {
  return [...new Set(ids.filter((id) => SHOE_IDS.has(id)))].slice(0, 4);
}

export type FinderRun =
  | {
      kind: "answered";
      use: string; level: string; distance: string; gender: string;
      height_range: string; weight_range: string; foot_width: string; foot_type: string;
      injuries: string[]; budget: number; shoe_ids: string[];
    }
  | { kind: "shared_view"; use: string; shoe_ids: string[] };

function send(table: "finder_runs" | "finder_actions", row: Record<string, unknown>) {
  if (statsOff() || !supabaseConfigured) return;
  try {
    // 기다리지 않는다. 실패(네트워크·거절)는 조용히 버린다 — 추천 화면에 영향이 없어야 한다
    void supabase.from(table).insert(row).then(
      () => undefined,
      () => undefined,
    );
  } catch {
    /* 무시 */
  }
}

/** 추천 한 번에 한 줄. 빈 선택은 칸을 비운다(null) */
export function sendFinderRun(run: FinderRun) {
  const shoe_ids = knownShoeIds(run.shoe_ids);
  if (shoe_ids.length === 0) return;
  const blank = (v: string) => v || null;
  if (run.kind === "shared_view") {
    send("finder_runs", { kind: "shared_view", use: blank(run.use), shoe_ids });
    return;
  }
  send("finder_runs", {
    kind: "answered",
    use: run.use, level: blank(run.level), distance: blank(run.distance), gender: blank(run.gender),
    height_range: blank(run.height_range), weight_range: blank(run.weight_range),
    foot_width: blank(run.foot_width), foot_type: blank(run.foot_type),
    injuries: run.injuries.length ? run.injuries : null,
    budget: run.budget, shoe_ids,
  });
}

/** 이후 행동 — 어느 추천에서 나온 행동인지 잇지 않는다 */
export function sendFinderAction(action: "buy_click" | "compare_add", shoeId: string): void;
export function sendFinderAction(action: "share" | "link_copy"): void;
export function sendFinderAction(action: "buy_click" | "compare_add" | "share" | "link_copy", shoeId?: string) {
  if (action === "buy_click" || action === "compare_add") {
    if (!shoeId || !SHOE_IDS.has(shoeId)) return;
    send("finder_actions", { action, shoe_id: shoeId });
  } else {
    send("finder_actions", { action });
  }
}
