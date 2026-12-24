/* eslint-disable @typescript-eslint/no-explicit-any -- 카카오맵 SDK 는 타입 정의를 배포하지 않는다. 이 파일 안에서만 any 를 쓴다 */
import { distanceM, type LatLng, type Region, type View } from "@/lib/shoe-map/core";
import type { SearchPage } from "@/lib/shoe-map/search";
import { pinSize, spread, type Box, type Pt } from "@/lib/shoe-map/spread";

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
  /** 내 위치 점과 오차 원. accuracy 는 브라우저가 준 오차(m) */
  setMe: (p: (LatLng & { accuracy: number }) | null) => void;
  destroy: () => void;
};
export type EngineOptions = { center: LatLng; onIdle: () => void; onPin: (key: string) => void };

const viewOf = (center: LatLng, south: number, west: number, north: number, east: number): View => ({
  center,
  radius: distanceM(center, { lat: north, lng: east }),
  bounds: { south, west, north, east },
});

// ── 핀 ─────────────────────────────────────────────────────

const TAP_PX = 8;
/**
 * 누름은 click 이 아니라 pointer 로 본다. 지도 SDK 가 터치를 가로채면 click 이 안 오고, 핀을 잡고 지도를 끌면 click 이 잘못 온다.
 * 손을 뗀 자리가 8px 안이고 다른 손가락이 없을 때만 누름이다.
 */
function onTapOnly(el: HTMLElement, tap: () => void) {
  el.addEventListener("pointerdown", (d) => {
    if (!d.isPrimary || d.button !== 0) return;
    const stop = new AbortController();
    const { signal } = stop;
    window.addEventListener("pointerdown", (e) => { if (e.pointerId !== d.pointerId) stop.abort(); }, { signal, capture: true });
    window.addEventListener("pointercancel", () => stop.abort(), { signal, capture: true });
    window.addEventListener("pointerup", (u) => {
      stop.abort();
      if (Math.hypot(u.clientX - d.clientX, u.clientY - d.clientY) <= TAP_PX) tap();
    }, { signal, capture: true });
  });
  // 화면 읽기 프로그램은 좌표 없는 click 만 보낸다
  el.addEventListener("click", (e) => { if (e.detail === 0) tap(); });
}

/** 크기 0인 자리표. 안의 동그라미와 선을 자리표에서 떨어진 곳에 그린다 */
const anchorElement = () => {
  const a = document.createElement("div");
  a.style.cssText = "position:relative;width:0;height:0";
  return a;
};
const zOf = (p: Pin) => (p.look === "open" ? 2000 : p.look === "page" ? 1000 : 500) - Math.min(p.n, 400);

/** 지도마다 다른 일 — 자리표 하나를 좌표에 얹기 · 좌표를 화면 자리로 바꾸기 */
type Put = (at: LatLng, el: HTMLElement, z: number) => { z: (z: number) => void; remove: () => void };
type PinHost = { box: HTMLElement; put: Put; project: (p: LatLng) => Pt; blocked: () => Box[]; onPin: (key: string) => void };

/**
 * 있는 핀은 번호 · 색 · 자리만 바꾸고 없어진 핀만 뗀다. 쪽을 바꾸면 색만 바뀐다(크기와 자리는 목록 순서로만 정한다).
 * 겹치는 핀은 가장 가까운 빈자리로 옮기고 제자리 점과 선으로 잇는다(lib/shoe-map/spread.ts).
 */
function pinLayer(host: PinHost) {
  type One = { pin: Pin; dot: HTMLElement; head: ReturnType<Put>; tail?: { line: HTMLElement; el: ReturnType<Put> } };
  const all = new Map<string, One>();
  let order: One[] = [];

  const make = (p: Pin): One => {
    const a = anchorElement();
    const dot = document.createElement("button");
    dot.type = "button";
    dot.tabIndex = -1; // 같은 매장이 아래 목록에 있다 — 키보드로는 목록에서 고른다
    a.appendChild(dot);
    onTapOnly(dot, () => host.onPin(p.key));
    return { pin: p, dot, head: host.put(p, a, zOf(p)) };
  };
  const layout = () => {
    const size = pinSize(order.length);
    const from = order.map((o) => host.project(o.pin));
    const to = spread(from, size, host.box.clientWidth, host.box.clientHeight, host.blocked());
    order.forEach((o, i) => {
      const dx = Math.round(to[i].x - from[i].x), dy = Math.round(to[i].y - from[i].y), { pin } = o;
      const [bg, fg, edge] = pin.look === "open" ? ["#007a55", "#fff", "#fff"] : pin.look === "page" ? ["#111111", "#fff", "#fff"] : ["#fff", "#111111", "#111111"];
      const text = String(pin.n);
      o.dot.textContent = text;
      o.dot.setAttribute("aria-label", pin.label);
      o.dot.style.cssText = `position:absolute;left:${dx - size / 2}px;top:${dy - size / 2}px;display:grid;place-items:center;width:${size}px;height:${size}px;min-height:0;padding:0;box-sizing:border-box;border-radius:50%;border:1.5px solid ${edge};background:${bg};color:${fg};font:700 ${Math.round(size * (text.length > 2 ? 0.4 : 0.48))}px/1 system-ui,sans-serif;letter-spacing:${text.length > 2 ? "-.5px" : "0"};box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:pointer;pointer-events:auto;${pin.look === "open" ? "transform:scale(1.15)" : ""}`;
      o.head.z(zOf(pin));
      const len = Math.hypot(dx, dy);
      if (len < 4) { o.tail?.el.remove(); o.tail = undefined; return; }
      if (!o.tail) {
        const a = anchorElement(), line = document.createElement("div"), spot = document.createElement("div");
        a.style.pointerEvents = "none";
        spot.style.cssText = "position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:#111111";
        a.append(line, spot);
        o.tail = { line, el: host.put(pin, a, 1) };
      }
      o.tail.line.style.cssText = `position:absolute;left:0;top:-.75px;width:${len}px;height:1.5px;background:#111111;opacity:.55;transform-origin:0 50%;transform:rotate(${Math.atan2(dy, dx)}rad)`;
    });
  };
  const drop = (o: One) => { o.head.remove(); o.tail?.el.remove(); };
  return {
    set(pins: Pin[]) {
      const next = new Set(pins.map((p) => p.key));
      for (const [k, o] of all) if (!next.has(k)) { drop(o); all.delete(k); }
      order = pins.map((p) => {
        const o = all.get(p.key) ?? make(p);
        o.pin = p;
        all.set(p.key, o);
        return o;
      });
      layout();
    },
    layout,
    clear() { for (const o of all.values()) drop(o); all.clear(); order = []; },
  };
}
/**
 * 오차 원 — 카카오맵 휴대폰(m.map.kakao.com, 2026-12-24 잼)처럼 점과 같은 색, 투명도 15%, 테두리 없음.
 * 카카오맵 원은 오차와 상관없이 30px 이지만, 여기서는 위치가 틀릴 수 있다는 걸 알리려고 반지름을 실제 오차로 한다
 */
const ME = "#2563eb";
const ME_FILL = 0.15;
function meElement() {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "내 위치");
  el.style.cssText = `width:18px;height:18px;box-sizing:border-box;border-radius:9px;background:${ME};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)`;
  return el;
}
const boxIn = (el: Element | null, box: HTMLElement): Box[] => {
  if (!el) return [];
  const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  return a.width ? [{ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }] : [];
};

// ── 줌은 지도만 ─────────────────────────────────────────────

/**
 * 지도 위의 휠 · 트랙패드 · 두 손가락 줌이 페이지를 움직이거나 키우지 않게 막는다 (2026-12-24 운영자: 줌할 때 지도만 줌).
 *   · 휠: 더 확대할 수 없는 배율에서도 페이지가 밀리지 않는다. 확대는 카카오는 SDK 가, 예비 지도는 여기서 한다
 *     (Leaflet 의 휠 확대는 아무리 작은 움직임도 한 단계로 올려서 트랙패드로 밀면 여러 단계가 튄다)
 *   · 트랙패드 두 손가락 벌리기: 크롬은 ctrl 이 붙은 휠, 사파리는 gesture 이벤트로 온다. SDK 마다 다루는 법이 달라 둘 다 여기서 한 단계씩 넘긴다
 *   · 휴대폰 두 손가락: 확대는 SDK 가 하고 여기서는 페이지 확대만 막는다. 한 손가락은 지도를 옮긴다
 */
function keepZoomInside(box: HTMLElement, sdkWheel: boolean, zoomBy: (step: 1 | -1, at: Pt) => void): () => void {
  const stop = new AbortController();
  const on = (type: string, f: (e: Event) => void) => box.addEventListener(type, f, { passive: false, capture: true, signal: stop.signal });
  const step = (dir: 1 | -1, e: { clientX: number; clientY: number }) => {
    const r = box.getBoundingClientRect();
    zoomBy(dir, { x: e.clientX - r.left, y: e.clientY - r.top });
  };
  box.style.touchAction = "none";
  let sum = 0, last = 0, stepped = 0;
  on("wheel", (ev) => {
    const e = ev as WheelEvent;
    e.preventDefault();
    if (sdkWheel && !e.ctrlKey) return;
    e.stopImmediatePropagation();
    const now = performance.now();
    const d = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1);
    if (now - last > 250 || Math.sign(d) !== Math.sign(sum)) sum = 0; // 새 동작이거나 방향을 바꿨다
    last = now;
    if (now - stepped < 180) return; // 앞 단계가 움직이는 중
    sum += d;
    if (Math.abs(sum) < (e.ctrlKey ? 25 : 50)) return;
    stepped = now;
    step(sum < 0 ? 1 : -1, e);
    sum = 0;
  });
  on("touchmove", (e) => { if ((e as TouchEvent).touches.length > 1) e.preventDefault(); });
  let base = 1;
  on("gesturestart", (e) => { e.preventDefault(); base = 1; });
  on("gesturechange", (ev) => {
    ev.preventDefault();
    if (navigator.maxTouchPoints > 0) return; // 아이폰 · 아이패드는 SDK 가 손가락을 직접 본다
    const e = ev as Event & { scale: number; clientX: number; clientY: number };
    if (e.scale / base > 1.35) { base = e.scale; step(1, e); }
    else if (e.scale / base < 0.74) { base = e.scale; step(-1, e); }
  });
  on("gestureend", (e) => e.preventDefault());
  return () => { stop.abort(); box.style.touchAction = ""; };
}

/**
 * 가장 멀리 볼 수 있는 배율(화소당 30m 남짓). 휴대폰 너비에 12km 쯤 들어온다.
 * 매장마다 번호를 달기 때문에 더 멀어지면 핀이 제자리에서 너무 밀려 지도로 읽히지 않는다
 * (저장한 126곳으로 재 보니 이 배율은 밀린 거리의 가운뎃값이 29px, 두 단계 더 멀면 75px).
 */
const FAR = 8;
const FAR_LEAFLET = 12;

/** 넓은 화면에서는 한 단계 가까이 — 같은 배율이면 지도가 넓은 만큼 핀이 너무 많다 */
const isWide = (box: HTMLElement) => box.clientWidth >= 700;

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
  // 7 = 휴대폰 너비에 서울 한복판 몇 동네가 들어오는 배율
  const map = new k.Map(box, { center: LL(center), level: isWide(box) ? 6 : 7, scrollwheel: true });
  map.setMaxLevel(FAR);
  // 확대 단추가 차지하는 자리를 알아 두려고 붙이기 전후의 자식을 비교한다(코스 지도와 같은 방법)
  const before = new Set(Array.from(box.children));
  map.addControl(new k.ZoomControl(), k.ControlPosition.RIGHT);
  const zoomEl = Array.from(box.children).find((c) => !before.has(c)) ?? null;

  const pins = pinLayer({
    box,
    onPin,
    put(at, el, z) {
      const o = new k.CustomOverlay({ map, position: LL(at), content: el, xAnchor: 0.5, yAnchor: 0.5, zIndex: z });
      return { z: (v) => o.setZIndex(v), remove: () => o.setMap(null) };
    },
    project: (p) => map.getProjection().containerPointFromCoords(LL(p)),
    // 왼쪽 아래 카카오 로고는 가리지 않는다. SDK 가 그려 크기를 알 수 없어 넉넉히 잡는다
    blocked: () => [...boxIn(zoomEl, box), { x: 0, y: box.clientHeight - 26, w: 90, h: 26 }],
  });
  let level = map.getLevel();
  k.event.addListener(map, "idle", () => {
    if (map.getLevel() !== level) { level = map.getLevel(); pins.layout(); }
    onIdle();
  });
  // 카카오는 숫자가 작을수록 가깝다. 손가락(커서)이 있는 자리를 붙잡고 확대한다
  const release = keepZoomInside(box, true, (n, at) => {
    const to = map.getLevel() - n;
    if (to >= 1 && to <= FAR) map.setLevel(to, { animate: true, anchor: map.getProjection().coordsFromContainerPoint(new k.Point(at.x, at.y)) });
  });
  let me: any = null, around: any = null;
  const ro = new ResizeObserver(() => { map.relayout(); pins.layout(); });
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
      around?.setMap(null);
      around = p ? new k.Circle({ map, center: LL(p), radius: p.accuracy, strokeWeight: 0, strokeOpacity: 0, fillColor: ME, fillOpacity: ME_FILL }) : null;
      me = p ? new k.CustomOverlay({ map, position: LL(p), content: meElement(), xAnchor: 0.5, yAnchor: 0.5, zIndex: 3000 }) : null;
    },
    destroy() { release(); ro.disconnect(); pins.clear(); me?.setMap(null); around?.setMap(null); box.replaceChildren(); },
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

const REGION_TIMEOUT_MS = 3_000;
/** 좌표가 있는 행정동(카카오맵이 보여 주는 이름과 같은 것). 못 받으면 null. 돌려줄 뿐 어디에도 남기지 않는다 */
export const kakaoRegion = (p: LatLng): Promise<Region | null> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), REGION_TIMEOUT_MS);
    const end = (r: Region | null) => { clearTimeout(timer); resolve(r); };
    try {
      const s = kakaoMaps().services;
      new s.Geocoder().coord2RegionCode(p.lng, p.lat, (data: any, status: any) => {
        const r = status === s.Status.OK ? (data.find((x: any) => x.region_type === "H") ?? data[0]) : null;
        end(r ? { city: r.region_1depth_name, name: `${r.region_2depth_name} ${r.region_3depth_name}`.trim() } : null);
      });
    } catch {
      end(null);
    }
  });

// ── Leaflet (카카오가 안 될 때) ───────────────────────────────

export async function leafletEngine(box: HTMLElement, { center, onIdle, onPin }: EngineOptions, cancelled: () => boolean): Promise<MapEngine | null> {
  const L = await import("leaflet");
  if (cancelled()) return null;
  const map = L.map(box, { scrollWheelZoom: false, /* 휠은 keepZoomInside 가 한다 */ center: [center.lat, center.lng], zoom: isWide(box) ? 14 : 13, minZoom: FAR_LEAFLET, zoomControl: false });
  L.control.zoom({ position: "topright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    className: "shoe-map-tiles", // 조각 묶음에 붙는 이름. 조각 사이 흰 줄을 없애는 규칙이 붙는다(app/globals.css)
    // OSM 타일 정책상 저작자 표시는 의무다. 지우지 마라.
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
  }).addTo(map);

  const icon = (el: HTMLElement, size: number) => L.divIcon({ html: el, className: "", iconSize: [size, size] });
  const pins = pinLayer({
    box,
    onPin,
    put(at, el, z) {
      const m = L.marker([at.lat, at.lng], { icon: icon(el, 0), keyboard: false, interactive: false, zIndexOffset: z * 10 }).addTo(map);
      return { z: (v) => m.setZIndexOffset(v * 10), remove: () => m.remove() };
    },
    project: (p) => map.latLngToContainerPoint([p.lat, p.lng]),
    blocked: () => [".leaflet-control-zoom", ".leaflet-control-attribution"].flatMap((q) => boxIn(box.querySelector(q), box)),
  });
  map.on("zoomend", pins.layout);
  map.on("moveend", onIdle);
  const release = keepZoomInside(box, false, (n, at) => map.setZoomAround(L.point(at.x, at.y), map.getZoom() + n));
  let me: import("leaflet").Marker | null = null, around: import("leaflet").Circle | null = null;
  const ro = new ResizeObserver(() => { map.invalidateSize({ pan: false }); pins.layout(); });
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
      around?.remove();
      around = p ? L.circle([p.lat, p.lng], { radius: p.accuracy, stroke: false, fillColor: ME, fillOpacity: ME_FILL, interactive: false }).addTo(map) : null;
      me = p ? L.marker([p.lat, p.lng], { icon: icon(meElement(), 18), keyboard: false, interactive: false, zIndexOffset: 40_000 }).addTo(map) : null;
    },
    destroy() { release(); ro.disconnect(); pins.clear(); map.remove(); },
  };
}
