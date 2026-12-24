/**
 * Shoe Map 실시간 검색 — 부르는 횟수를 줄이는 자리 (2026-12-24)
 *
 *   · 검색어마다 마지막으로 받은 범위를 메모리에 들고 있다가, 지금 보이는 범위가 그 안이면 다시 부르지 않는다
 *     (조금 옮긴 것, 확대한 것, 쪽을 바꾼 것). 보이는 범위보다 20% 넓게 부른다.
 *   · 카카오는 검색 하나에 최대 45곳(15곳씩 3쪽)이고 가까운 순으로 준다. 다음 쪽은 보이는 범위가 아직 안 찼을 때만 부른다.
 *     45곳에 걸리면 마지막 곳까지의 거리만 「다 본 범위」로 친다.
 *   · 받은 결과는 SearchCache(메모리)에만 있다. 화면을 떠나면 함께 사라진다. 저장하지 않는다(core.ts 머리 주석).
 */
import { attachHours, distanceM, keepPlace, toStore, type LatLng, type MapStore, type Name, type Place, type SavedRow, type View } from "./core";

export type PageResult = { ok: true; places: Place[]; hasNext: boolean } | { ok: false };
export type SearchPage = (term: string, center: LatLng, radius: number, page: number) => Promise<PageResult>;

type Entry = { center: LatLng; asked: number; covered: number; limited: boolean; places: Place[] };
export type SearchCache = Map<string, Entry[]>;

const PAD = 1.2;
const MAX_RADIUS = 20_000; // 카카오 radius 상한
const MAX_PAGES = 3;
const PARALLEL = 6;
const KEEP_PER_TERM = 6;
/** 하나도 성공하지 못한 채 이만큼 실패하면 나머지를 부르지 않는다 */
const GIVE_UP_AFTER = 3;

function reusable(e: Entry, v: View): boolean {
  const moved = distanceM(e.center, v.center);
  if (moved + v.radius <= e.covered) return true;
  // 45곳에 걸린 검색어는 위 조건을 영영 못 채운다 — 같은 배율에서 조금 움직인 것은 다시 부르지 않는다
  const view = e.asked / PAD;
  return moved <= v.radius * 0.15 && v.radius >= view * 0.95 && v.radius <= view * 1.05;
}

export type SearchOutcome = {
  stores: MapStore[];
  /** 이번에 카카오를 부른 횟수(쪽마다 1) */
  calls: number;
  /** 45곳 한도 때문에 보이는 범위를 다 못 채운 이름이 있다 */
  limited: boolean;
  failed: "none" | "some" | "all";
};

export async function searchView(
  names: Name[],
  view: View,
  rows: SavedRow[],
  cache: SearchCache,
  searchPage: SearchPage,
  stale: () => boolean = () => false,
): Promise<SearchOutcome> {
  const jobs = names.flatMap((name) => name.terms.map((term) => ({ name, term })));
  const got = new Map<string, Entry>();
  let calls = 0, good = 0, bad = 0;

  const one = async (term: string) => {
    const hit = (cache.get(term) ?? []).find((e) => reusable(e, view));
    if (hit) { got.set(term, hit); return; }
    if (bad >= GIVE_UP_AFTER && good === 0) { bad++; return; }
    const asked = Math.min(MAX_RADIUS, Math.ceil(view.radius * PAD));
    const places: Place[] = [];
    let far = 0, more = true, page = 0;
    while (more && page < MAX_PAGES && !(page > 0 && far >= view.radius)) {
      if (stale()) return;
      page++; calls++;
      const r = await searchPage(term, view.center, asked, page);
      if (!r.ok) { bad++; return; }
      places.push(...r.places);
      for (const p of r.places) far = Math.max(far, distanceM(view.center, { lat: Number(p.y), lng: Number(p.x) }));
      more = r.hasNext && r.places.length > 0;
    }
    good++;
    const covered = more ? Math.min(far, asked) : asked;
    const entry: Entry = { center: view.center, asked, covered, limited: covered < view.radius, places };
    cache.set(term, [entry, ...(cache.get(term) ?? [])].slice(0, KEEP_PER_TERM));
    got.set(term, entry);
  };

  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < jobs.length && !stale()) await one(jobs[next++].term);
  }));

  const seen = new Set<string>();
  const stores: MapStore[] = [];
  for (const { name, term } of jobs) {
    for (const p of got.get(term)?.places ?? []) {
      if (seen.has(p.id) || !keepPlace(name, p)) continue;
      seen.add(p.id);
      stores.push(toStore(name, p));
    }
  }
  return {
    stores: attachHours(stores, rows),
    calls,
    limited: [...got.values()].some((e) => e.limited),
    failed: bad === 0 ? "none" : got.size === 0 ? "all" : "some",
  };
}
