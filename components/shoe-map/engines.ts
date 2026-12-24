/* eslint-disable @typescript-eslint/no-explicit-any -- 카카오맵 SDK 는 타입 정의를 배포하지 않는다. 이 파일 안에서만 any 를 쓴다 */
import { distanceM, type LatLng, type View } from "@/lib/shoe-map/core";
import type { SearchPage } from "@/lib/shoe-map/search";

/**
 * Shoe Map 의 지도 두 벌 — 카카오맵과, 카카오가 안 뜰 때의 Leaflet(OpenStreetMap) (2026-12-24)
 * 화면(ShoeMap.tsx)은 이 모양만 안다. 코스 지도가 카카오가 안 되면 Leaflet 으로 바꾸는 것과 같은 방식이다.
 */
export type Pin = LatLng & { key: string; n: number; label: string; look: "page" | "other" | "open" };
export type MapEngine = {
  view: () => View;
  /** 지금 배율 그대로 부드럽게 옮긴다 */
  panTo: (p: LatLng) => void;
  /** 내 위치로 — 동네가 보이는 배율로 */
  zoomTo: (p: LatLng) => void;
  setPins: (pins: Pin[]) => void;
  setMe: (p: LatLng | null) => void;
  destroy: () => void;
};
export type EngineOptions = { center: LatLng; onIdle: () => void; onPin: (key: string) => void };

const viewOf = (center: LatLng, south: number, west: number, north: number, east: number): View => ({
  center,
  radius: distanceM(center, { lat: north, lng: east }),
  bounds: { south, west, north, east },
});

/** 핀 하나. 누르는 자리(36px)는 보이는 동그라미(26px)보다 크다. 글자는 textContent 로만 넣는다 */
function pinElement(onTap: () => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.tabIndex = -1; // 같은 매장이 아래 목록에 있다 — 키보드로는 목록에서 고른다
  el.style.cssText = "display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;background:transparent;cursor:pointer";
  const dot = document.createElement("span");
  el.appendChild(dot);
  el.addEventListener("click", (e) => { e.stopPropagation(); onTap(); });
  return { el, dot };
}
function paintPin(el: HTMLElement, dot: HTMLElement, p: Pin) {
  const c = p.look === "open" ? ["#007a55", "#fff", "#fff"] : p.look === "page" ? ["#111111", "#fff", "#fff"] : ["#fff", "#111111", "#111111"];
  dot.textContent = String(p.n);
  dot.style.cssText = `display:grid;place-items:center;min-width:26px;height:26px;padding:0 4px;box-sizing:border-box;border-radius:13px;border:1.5px solid ${c[2]};background:${c[0]};color:${c[1]};font:700 12px/1 system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35);${p.look === "open" ? "transform:scale(1.2)" : ""}`;
  el.setAttribute("aria-label", p.label);
}
const zOf = (p: Pin) => (p.look === "open" ? 2000 : p.look === "page" ? 1000 : 500) - Math.min(p.n, 400);
function meElement() {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "내 위치");
  el.style.cssText = "width:18px;height:18px;box-sizing:border-box;border-radius:9px;background:#2563eb;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)";
  return el;
}

/** 있는 핀은 번호와 색만 바꾸고, 없어진 핀만 뗀다 — 쪽을 바꿀 때 핀이 깜빡이지 않는다 */
type PinBox = { set: (p: Pin) => void; remove: () => void };
function pinLayer(add: (p: Pin) => PinBox) {
  const boxes = new Map<string, PinBox>();
  return {
    set(pins: Pin[]) {
      const next = new Set(pins.map((p) => p.key));
      for (const [k, b] of boxes) if (!next.has(k)) { b.remove(); boxes.delete(k); }
      for (const p of pins) {
        const b = boxes.get(p.key) ?? add(p);
        boxes.set(p.key, b);
        b.set(p);
      }
    },
    clear() { for (const b of boxes.values()) b.remove(); boxes.clear(); },
  };
}

// ── 카카오 ──────────────────────────────────────────────────

const kakaoMaps = () => (window as any).kakao?.maps;
export const kakaoLoaded = () => typeof kakaoMaps()?.load === "function";
/** 장소 검색까지 있을 때만 done. 없으면 fail */
export function whenKakaoReady(done: () => void, fail: () => void) {
  try {
    kakaoMaps().load(() => (kakaoMaps()?.services?.Places ? done() : fail()));
  } catch {
    fail();
  }
}

export function kakaoEngine(box: HTMLElement, { center, onIdle, onPin }: EngineOptions): MapEngine {
  const k = kakaoMaps();
  const LL = (p: LatLng) => new k.LatLng(p.lat, p.lng);
  // 7 = 휴대폰 너비에 서울 한복판 몇 동네가 들어오는 배율. scrollwheel 은 코스 지도와 같은 이유로 끈다
  const map = new k.Map(box, { center: LL(center), level: 7, scrollwheel: false });
  map.setMaxLevel(10);
  map.addControl(new k.ZoomControl(), k.ControlPosition.RIGHT);
  k.event.addListener(map, "idle", onIdle);

  const pins = pinLayer((p) => {
    const { el, dot } = pinElement(() => onPin(p.key));
    const o = new k.CustomOverlay({ map, position: LL(p), content: el, xAnchor: 0.5, yAnchor: 0.5, clickable: true, zIndex: zOf(p) });
    return { set: (q) => { paintPin(el, dot, q); o.setZIndex(zOf(q)); }, remove: () => o.setMap(null) };
  });
  let me: any = null;
  const ro = new ResizeObserver(() => map.relayout());
  ro.observe(box);
  return {
    view() {
      const c = map.getCenter(), b = map.getBounds(), sw = b.getSouthWest(), ne = b.getNorthEast();
      return viewOf({ lat: c.getLat(), lng: c.getLng() }, sw.getLat(), sw.getLng(), ne.getLat(), ne.getLng());
    },
    panTo: (p) => map.panTo(LL(p)),
    zoomTo: (p) => { map.setLevel(5); map.setCenter(LL(p)); },
    setPins: pins.set,
    setMe(p) {
      me?.setMap(null);
      me = p ? new k.CustomOverlay({ map, position: LL(p), content: meElement(), xAnchor: 0.5, yAnchor: 0.5, zIndex: 3000 }) : null;
    },
    destroy() { ro.disconnect(); pins.clear(); me?.setMap(null); box.replaceChildren(); },
  };
}

const SEARCH_TIMEOUT_MS = 8_000;
/** 장소 검색 한 쪽. 응답은 돌려줄 뿐 어디에도 남기지 않는다 */
export const kakaoSearchPage: SearchPage = (term, center, radius, page) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ ok: false }), SEARCH_TIMEOUT_MS);
    const end = (r: Awaited<ReturnType<SearchPage>>) => { clearTimeout(timer); resolve(r); };
    try {
      const s = kakaoMaps().services;
      new s.Places().keywordSearch(
        term,
        (data: any, status: any, pagination: any) => {
          if (status === s.Status.OK) end({ ok: true, places: data, hasNext: !!pagination?.hasNextPage || (page === 3 && (pagination?.totalCount ?? 0) > 45) });
          else end(status === s.Status.ZERO_RESULT ? { ok: true, places: [], hasNext: false } : { ok: false });
        },
        { location: new (kakaoMaps().LatLng)(center.lat, center.lng), radius, sort: s.SortBy.DISTANCE, size: 15, page },
      );
    } catch {
      end({ ok: false });
    }
  });

// ── Leaflet (카카오가 안 될 때) ───────────────────────────────

export async function leafletEngine(box: HTMLElement, { center, onIdle, onPin }: EngineOptions, cancelled: () => boolean): Promise<MapEngine | null> {
  const L = await import("leaflet");
  if (cancelled()) return null;
  const map = L.map(box, { scrollWheelZoom: false, center: [center.lat, center.lng], zoom: 13, minZoom: 10, zoomControl: false });
  L.control.zoom({ position: "topright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    // OSM 타일 정책상 저작자 표시는 의무다. 지우지 마라.
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
  }).addTo(map);
  map.on("moveend", onIdle);

  const icon = (el: HTMLElement, size: number) => L.divIcon({ html: el, className: "", iconSize: [size, size] });
  const pins = pinLayer((p) => {
    const { el, dot } = pinElement(() => onPin(p.key));
    const m = L.marker([p.lat, p.lng], { icon: icon(el, 36), keyboard: false }).addTo(map);
    return { set: (q) => { paintPin(el, dot, q); m.setZIndexOffset(zOf(q) * 10); }, remove: () => m.remove() };
  });
  let me: import("leaflet").Marker | null = null;
  const ro = new ResizeObserver(() => map.invalidateSize({ pan: false }));
  ro.observe(box);
  return {
    view() {
      const c = map.getCenter(), b = map.getBounds();
      return viewOf({ lat: c.lat, lng: c.lng }, b.getSouth(), b.getWest(), b.getNorth(), b.getEast());
    },
    panTo: (p) => map.panTo([p.lat, p.lng]),
    zoomTo: (p) => map.setView([p.lat, p.lng], 15),
    setPins: pins.set,
    setMe(p) {
      me?.remove();
      me = p ? L.marker([p.lat, p.lng], { icon: icon(meElement(), 18), keyboard: false, interactive: false, zIndexOffset: 40_000 }).addTo(map) : null;
    },
    destroy() { ro.disconnect(); pins.clear(); map.remove(); },
  };
}
