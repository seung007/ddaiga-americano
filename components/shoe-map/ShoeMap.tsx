"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import { ChevronDown, LocateFixed, X } from "lucide-react";
import BrandSheet from "@/components/shoe-map/BrandSheet";
import { kakaoEngine, kakaoLoaded, kakaoRegion, kakaoSearchPage, leafletEngine, whenKakaoReady, type MapEngine } from "@/components/shoe-map/engines";
import { gtagEvent } from "@/lib/gtag";
import {
  ALL, NAMES, PAGE_SIZE, SEOUL, distanceM, distanceText, inSeoul, listNear, nameOf, pageCount, pageOf, pageWindow, placeUrl, routeUrl, savedStores,
  type LatLng, type Listed, type MapStore, type SavedRow, type View,
} from "@/lib/shoe-map/core";
import { KAKAO_KEY, KAKAO_SDK } from "@/lib/shoe-map/kakaoSdk";
import { nearestStore, searchView, type SearchCache } from "@/lib/shoe-map/search";

/**
 * Shoe Map 화면 (2026-12-24) — 위는 지도, 아래는 가까운 매장 목록.
 *
 *   · 매장은 저장해 둔 목록이 아니라 지도를 볼 때 카카오 장소 검색에서 바로 받는다. 받은 값은 이 화면의 메모리(ref·state)에만 있다
 *     (저장 금지: lib/shoe-map/core.ts 머리 주석, 검사: scripts/check-shoe-map.mjs).
 *   · 지도가 멈춘 뒤(idle + 짧은 기다림)에만 찾는다. 찾는 동안 옛 목록을 그대로 두고, 목록 자리는 10줄 높이를 지켜 화면이 튀지 않는다.
 *   · 목록을 눌러 지도가 옮겨 간 것은 「지도를 옮긴 것」으로 치지 않는다. 그러지 않으면 누른 매장이 1번으로 올라가며 번호가 전부 바뀐다.
 *   · 카카오가 안 뜨거나 검색이 다 실패하면 저장소의 예비 목록(좌표가 있는 줄)을 보여 준다. 지도는 카카오가 떴으면 카카오, 아니면 Leaflet.
 *   · 고른 브랜드가 지도에 없으면 가장 가까운 한 곳을 지도 위 상자로 알린다. 지도를 말없이 옮기지 않고, 누르면 간다.
 *   · 내 위치는 서울일 때만 지도를 옮긴다. 받은 동 이름을 보여 줘 틀린 위치를 바로 알아보게 한다. 위치 · 오차 · 동 이름은 메모리에만 있다.
 *   · 바깥으로 나가는 단추는 a 가 아니라 button 이다. GA4 는 바깥으로 가는 a 의 주소를 자동으로 모으는데, 그 주소에 매장 이름·좌표·장소 번호가 있다.
 */

const SDK_TIMEOUT_MS = 10_000;
const SETTLE_MS = 300;
const ACT = "h-11 whitespace-nowrap rounded-xl border border-gray-300 bg-white px-2 text-sm font-semibold text-gray-900 hover:border-gray-500 disabled:border-gray-200 disabled:text-gray-400";
/** 고른 브랜드가 지도에 없을 때 */
type Near = { state: "looking" | "none" | "failed" } | { state: "found"; store: MapStore; distance: number };
const NO_MAP: View = { center: SEOUL, radius: 0, bounds: { south: -90, north: 90, west: -180, east: 180 } };

export default function ShoeMap({ rows }: { rows: SavedRow[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const cacheRef = useRef<SearchCache>(new Map());
  const seqRef = useRef(0);
  const cancelledRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** 우리가 옮긴 지도의 도착점과 배율 — 여기서 멈춘 것은 목록을 바꾸지 않는다 */
  const expectRef = useRef<(LatLng & { radius: number }) | null>(null);
  const brandRef = useRef(ALL);
  const meRef = useRef<LatLng | null>(null);
  const savedRef = useRef(false);
  const reportRef = useRef(true); // 처음과 브랜드를 고른 뒤 한 번만 이벤트를 보낸다

  const [engine, setEngine] = useState<"loading" | "kakao" | "leaflet" | "none">("loading");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState<"" | "limited" | "some">("");
  const [list, setList] = useState<Listed[]>([]);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const [brand, setBrand] = useState(ALL);
  const [sheet, setSheet] = useState(false);
  const [me, setMe] = useState<"off" | "asking" | "on">("off");
  const [meText, setMeText] = useState("");
  const [near, setNear] = useState<Near | null>(null);

  const listRef = useRef<Listed[]>([]);
  const openRef = useRef<string | null>(null);
  const spare = useMemo(() => savedStores(rows), [rows]);

  const openStore = useCallback((key: string | null) => { openRef.current = key; setOpen(key); }, []);

  const show = useCallback((stores: MapStore[], view: View) => {
    const next = listNear(stores, view.bounds, meRef.current ?? view.center);
    listRef.current = next;
    // 펼쳐 둔 매장이 새 목록에도 있으면 그 쪽을 계속 보여 준다
    const at = next.findIndex((s) => s.key === openRef.current);
    if (at < 0) openStore(null);
    setPage(at < 0 ? 1 : pageOf(at));
    setList(next);
    setNear(null);
    setBusy(false);
    if (reportRef.current) {
      reportRef.current = false;
      const count = next.length, picked = brandRef.current;
      gtagEvent("shoe_map_search", { brand: picked, count: count });
    }
    return next.length;
  }, [openStore]);

  const refresh = useCallback(async () => {
    // 지도가 둘 다 안 떴으면 예비 목록 전부를 서울 가운데에서 가까운 순으로
    const view = engineRef.current?.view() ?? (savedRef.current ? NO_MAP : null);
    if (!view) return;
    const mine = ++seqRef.current;
    const stale = () => mine !== seqRef.current || cancelledRef.current;
    const picked = brandRef.current;
    const showSaved = () => {
      setNote("");
      const mineOnly = picked === ALL ? spare : spare.filter((s) => s.brand === picked);
      if (show(mineOnly, view) || picked === ALL) return;
      const to = mineOnly.map((store) => ({ store, distance: distanceM(view.center, store) })).sort((a, b) => a.distance - b.distance)[0];
      setNear(to ? { state: "found", ...to } : { state: "none" });
    };
    if (savedRef.current) return showSaved();
    setBusy(true);
    const names = picked === ALL ? NAMES : [nameOf(picked)!];
    const r = await searchView(names, view, rows, cacheRef.current, kakaoSearchPage, stale);
    if (stale()) return;
    if (r.failed === "all") {
      savedRef.current = true;
      setSaved(true);
      return showSaved();
    }
    setNote(r.failed === "some" ? "some" : r.limited ? "limited" : "");
    if (show(r.stores, view) || picked === ALL) return;
    setNear({ state: "looking" });
    const n = await nearestStore(names[0], view.center, cacheRef.current, kakaoSearchPage, stale);
    if (stale()) return;
    setNear(n.store ? { state: "found", store: n.store, distance: n.distance } : { state: n.failed ? "failed" : "none" });
  }, [rows, show, spare]);

  const schedule = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(refresh, SETTLE_MS);
  }, [refresh]);

  const onIdle = useCallback(() => {
    const to = expectRef.current;
    expectRef.current = null;
    const v = engineRef.current?.view();
    if (to && v && distanceM(to, v.center) < v.radius * 0.03 && Math.abs(to.radius - v.radius) < v.radius * 0.03) return;
    schedule();
  }, [schedule]);

  /** 핀을 누르면 목록에서 그 매장을 펼치고 보이는 자리로 */
  const onPin = useCallback((key: string) => {
    const at = listRef.current.findIndex((s) => s.key === key);
    if (at < 0) return;
    setPage(pageOf(at));
    openStore(key);
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`shoe-map-${key}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })));
  }, [openStore]);

  const startLeaflet = useCallback(async () => {
    if (engineRef.current || cancelledRef.current || !boxRef.current) return;
    savedRef.current = true;
    setSaved(true);
    try {
      const e = await leafletEngine(boxRef.current, { center: SEOUL, onIdle, onPin }, () => cancelledRef.current || !!engineRef.current);
      if (!e) return;
      engineRef.current = e;
      setEngine("leaflet");
      schedule();
    } catch {
      setEngine("none");
      schedule();
    }
  }, [onIdle, onPin, schedule]);

  const startKakao = useCallback(() => {
    whenKakaoReady(() => {
      if (engineRef.current || cancelledRef.current || savedRef.current || !boxRef.current) return;
      try {
        engineRef.current = kakaoEngine(boxRef.current, { center: SEOUL, onIdle, onPin });
        setEngine("kakao");
        schedule();
      } catch {
        boxRef.current.replaceChildren();
        startLeaflet();
      }
    }, startLeaflet);
  }, [onIdle, onPin, schedule, startLeaflet]);

  // 무엇이 잘못돼도 10초 뒤에는 예비 목록이 뜬다. 키가 없으면 기다리지 않는다
  useEffect(() => {
    cancelledRef.current = false;
    const t = setTimeout(startLeaflet, KAKAO_KEY ? SDK_TIMEOUT_MS : 0);
    // next/script 의 onReady 를 믿지 않고 SDK 가 있는지 직접 본다. 코스 페이지에서 지도가 뜨자마자 넘어오면 같은 주소의
    // onReady 가 안 불려, 카카오가 멀쩡한데 10초 뒤 예비 목록이 떴다(2026-12-24 재현: 32번 중 7번)
    const look = setInterval(() => {
      if (!kakaoLoaded()) return;
      clearInterval(look);
      startKakao();
    }, 100);
    return () => {
      cancelledRef.current = true;
      clearInterval(look);
      clearTimeout(t);
      clearTimeout(timerRef.current);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [startKakao, startLeaflet]);

  // 핀 = 목록 전체. 지금 쪽은 검은 핀, 다른 쪽은 흰 핀
  useEffect(() => {
    engineRef.current?.setPins(list.map((s, i) => ({ key: s.key, lat: s.lat, lng: s.lng, n: i + 1, label: `${i + 1}번 ${s.name}`, look: s.key === open ? "open" : pageOf(i) === page ? "page" : "other" })));
  }, [list, page, open, engine]);

  const pickBrand = useCallback((id: string) => {
    setSheet(false);
    if (id === brandRef.current) return;
    brandRef.current = id;
    reportRef.current = true;
    setBrand(id);
    openStore(null);
    refresh();
  }, [openStore, refresh]);
  const closeSheet = useCallback(() => setSheet(false), []);

  const meOff = () => {
    meRef.current = null;
    engineRef.current?.setMe(null);
    setMeText("");
    setMe("off");
    schedule();
  };
  const askMe = () => {
    if (!navigator.geolocation) return setMeText("이 브라우저에서는 내 위치를 쓸 수 없어요. 지도를 옮겨서 찾아보세요.");
    setMeText("내 위치를 찾고 있어요.");
    setMe("asking");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        const region = engine === "kakao" ? await kakaoRegion(p) : null;
        if (cancelledRef.current) return;
        if (!inSeoul(p, region)) {
          setMe("off");
          return setMeText(`받은 위치가 서울 밖이에요${region ? `(${region.name})` : ""}.\n지금은 서울 매장만 보여 드려요.`);
        }
        meRef.current = p;
        expectRef.current = null;
        engineRef.current?.setMe(p);
        engineRef.current?.zoomTo(p);
        setMeText(region ? `지금 위치: ${region.name}` : "내 위치로 옮겼어요.");
        setMe("on");
        openStore(null);
        schedule();
      },
      (err) => {
        setMe("off");
        setMeText(err.code === err.PERMISSION_DENIED ? "위치 권한이 꺼져 있어요. 지도를 옮겨서 찾아보세요." : "내 위치를 못 찾았어요. 지도를 옮겨서 찾아보세요.");
      },
      // 휴대폰은 GPS 를 켜고, 예전 위치를 다시 쓰지 않는다. GPS 가 잡힐 때까지 기다리느라 15초
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };

  /** 지도에 없던 브랜드의 가장 가까운 매장으로. 지도가 멈추면 그 근처 목록이 뜨고 그 매장이 펼쳐진다 */
  const goNear = (s: MapStore) => {
    openStore(s.key);
    expectRef.current = null;
    engineRef.current?.panTo(s);
  };

  const retry = () => {
    savedRef.current = false;
    setSaved(false);
    refresh();
  };

  const tapRow = (s: Listed) => {
    if (open === s.key) return openStore(null);
    openStore(s.key);
    const eng = engineRef.current;
    if (!eng) return;
    expectRef.current = { lat: s.lat, lng: s.lng, radius: eng.view().radius };
    eng.panTo(s);
  };
  const go = (n: number) => { setPage(n); openStore(null); };
  const out = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

  const pages = pageCount(list.length);
  const first = (page - 1) * PAGE_SIZE;
  const ready = engine !== "loading";
  const pill = "flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold";
  const ON = "border-emerald-600 bg-emerald-50 text-emerald-700";
  const OFF = "border-gray-200 bg-white text-gray-700 hover:border-gray-400";

  return (
    <>
      {KAKAO_KEY && <Script src={KAKAO_SDK} strategy="afterInteractive" onError={startLeaflet} />}

      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={`${pill} ${brand === ALL ? OFF : ON}`}>
          {brand === ALL ? "브랜드 전체" : brand}
          <ChevronDown size={16} aria-hidden />
        </button>
        {brand !== ALL && (
          <button type="button" onClick={() => pickBrand(ALL)} aria-label={`${brand} 빼고 전체 보기`} className="grid size-11 place-items-center rounded-full text-gray-600">
            <X size={18} aria-hidden />
          </button>
        )}
        <button type="button" onClick={me === "on" ? meOff : askMe} aria-pressed={me === "on"} disabled={me === "asking" || !ready} className={`${pill} ml-auto disabled:opacity-50 ${me === "on" ? ON : OFF}`}>
          <LocateFixed size={16} aria-hidden />
          {me === "asking" ? "찾는 중" : "내 위치"}
        </button>
      </div>
      {/* 찾는 중 → 결과로 글이 바뀌어도 지도가 밀리지 않게 두 줄 높이를 지킨다 */}
      {meText && (
        <div className="mt-2 flex min-h-11 items-center gap-3">
          <p role="status" className="min-w-0 flex-1 whitespace-pre-line text-sm leading-5 text-gray-700">
            <span className={me === "on" ? "font-semibold text-gray-900" : ""}>{meText}</span>
            {me === "on" && <span className="block">위치가 다르면 끄고 지도를 직접 옮겨 주세요.</span>}
          </p>
          {me === "on" && <button type="button" onClick={meOff} aria-label="내 위치 끄기" className="h-11 shrink-0 px-1 text-sm font-semibold text-gray-900 underline underline-offset-4">끄기</button>}
        </div>
      )}
      {saved && (
        <p role="status" className="mt-2 text-sm text-gray-700">
          지금은 저장해 둔 목록을 보여 드려요.
          {engine === "kakao" && <button type="button" onClick={retry} className="ml-2 font-semibold underline">다시 찾기</button>}
        </p>
      )}

      {/* isolate: 지도 안 요소의 z-index 가 머리글과 고르기 창 위로 올라오지 않게.
          높이(2026-12-24 운영자: 지도가 화면의 중심): 화면 높이의 58%, 넓은 화면은 66%. svh 라 주소창이 숨어도 높이가 안 바뀐다.
          휴대폰은 좌우 여백 없이 꽉 채운다. 지도 위에서는 페이지가 안 밀리므로 아래에 손으로 내릴 자리를 남긴다 */}
      <div className="shoe-map relative isolate -mx-5 mt-3 h-[58svh] max-h-[640px] min-h-[340px] overflow-hidden border-y border-gray-200 bg-gray-50 sm:mx-0 sm:h-[66svh] sm:max-h-[760px] sm:rounded-2xl sm:border-x">
        {/* 지도 전용 — React 는 여기에 자식을 렌더하지 않는다(CourseMapLive 머리 주석) */}
        <div ref={boxRef} className="absolute inset-0" />
        {!ready && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-gray-600">지도를 불러오고 있어요</p>}
        {/* 카카오 로고와 OSM 저작자 표시(아래쪽), 확대 단추(오른쪽)를 가리지 않는 자리 */}
        {near && <NearCard near={near} brand={brand} saved={saved} onGo={goNear} />}
        {engine === "none" && <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-600">지도를 못 불러왔어요. 아래 목록은 볼 수 있어요.</p>}
      </div>

      {/* 높이를 정해 두어 글이 바뀌어도 목록이 움직이지 않는다 */}
      <div className="mt-3 min-h-10" aria-live="polite">
        <h2 className="text-sm font-semibold text-gray-900">
          {busy ? "매장을 찾고 있어요" : `근처 매장 ${list.length}곳`}
          <span className="ml-2 font-normal text-gray-600">{me === "on" ? "내 위치에서 가까운 순" : "지도 가운데에서 가까운 순"}</span>
        </h2>
        <p className="text-xs leading-5 text-gray-600">
          {note === "limited" ? "매장이 많아서 가까운 곳부터 보여요. 확대하면 더 나와요." : note === "some" ? "몇몇 브랜드는 못 불러왔어요. 지도를 조금 옮기면 다시 찾아요." : ""}
        </p>
      </div>

      {/* 10줄(44px)만큼 자리를 늘 비워 둔다 — 결과 수가 달라져도 화면이 위아래로 튀지 않는다 */}
      <div className="min-h-[441px] border-t border-gray-200">
        {!busy && list.length === 0 && (
          <p className="py-10 text-center text-sm leading-6 text-gray-700">
            {brand === ALL && <>지도에 보이는 곳에는 매장이 없어요.<br /></>}
            지도를 옮기거나 축소해 보세요. 서울 매장만 나와요.
          </p>
        )}
        <ol start={first + 1}>
          {list.slice(first, first + PAGE_SIZE).map((s, i) => {
            const on = open === s.key;
            return (
              <li key={s.key} id={`shoe-map-${s.key}`} className="scroll-mb-4 scroll-mt-20 border-b border-gray-100">
                <button type="button" aria-expanded={on} onClick={() => tapRow(s)} className={`flex h-[43px] w-full items-center gap-2 text-left text-sm ${on ? "font-semibold text-emerald-700" : "text-gray-900"}`}>
                  <span className="w-7 shrink-0 tabular-nums">{first + i + 1}.</span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="shrink-0 text-xs font-normal tabular-nums text-gray-600">{distanceText(s.distance)}</span>
                </button>
                {on && <Detail s={s} out={out} />}
              </li>
            );
          })}
        </ol>
      </div>

      {pages > 1 && (
        <nav aria-label="매장 목록 쪽" className="mt-3 flex justify-center">
          <PageButton label="이전 쪽" disabled={page === 1} onClick={() => go(page - 1)}>‹</PageButton>
          {pageWindow(page, pages).map((n) => (
            <PageButton key={n} label={`${n}쪽`} current={n === page} onClick={() => go(n)}>{n}</PageButton>
          ))}
          <PageButton label="다음 쪽" disabled={page === pages} onClick={() => go(page + 1)}>›</PageButton>
        </nav>
      )}

      {sheet && <BrandSheet value={brand} onPick={pickBrand} onClose={closeSheet} />}
    </>
  );
}

function NearCard({ near, brand, saved, onGo }: { near: Near; brand: string; saved: boolean; onGo: (s: MapStore) => void }) {
  return (
    <div role="status" className="absolute left-3 right-16 top-3 rounded-xl bg-white p-3 text-sm leading-5 text-gray-700 shadow-md sm:right-auto sm:w-80" style={{ zIndex: 5000 }}>
      <p>
        {near.state === "none"
          ? saved ? `저장해 둔 목록에서 ${brand} 매장을 못 찾았어요.` : `서울에서 ${brand} 매장을 못 찾았어요.`
          : `지도에 보이는 곳에는 ${brand} 매장이 없어요.`}
        {near.state === "looking" && " 가까운 곳을 찾고 있어요."}
      </p>
      {near.state === "found" && (
        <button type="button" onClick={() => onGo(near.store)} className="mt-2 block min-h-11 w-full rounded-lg bg-gray-900 px-3 py-2 text-left text-white">
          <span className="block font-semibold">{near.store.name}</span>
          <span className="block text-xs leading-5">지도 가운데에서 {distanceText(near.distance)} · 여기로 가기</span>
        </button>
      )}
    </div>
  );
}

function PageButton({ label, current, disabled, onClick, children }: { label: string; current?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-current={current ? "page" : undefined} disabled={disabled} onClick={onClick}
      className={`grid size-11 place-items-center text-sm tabular-nums disabled:text-gray-300 ${current ? "font-bold text-emerald-700 underline underline-offset-4" : "text-gray-700"}`}>
      {children}
    </button>
  );
}

function Detail({ s, out }: { s: Listed; out: (url: string) => void }) {
  const lines: [string, string | undefined][] = [["위치", s.address], ["영업 시간", s.hours], ["매장 번호", s.phone], ["휴무일", s.closed]];
  return (
    <div className="pb-4 pl-9">
      <dl className="space-y-1.5 text-sm leading-5">
        {lines.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-16 shrink-0 text-gray-600">{k}</dt>
            <dd className={`min-w-0 break-keep ${v ? "text-gray-900" : "text-gray-600"}`}>{v || "미확인"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 grid grid-cols-[auto_auto_1fr] gap-2 sm:max-w-md">
        <button type="button" disabled={!s.phone} onClick={() => { window.location.href = `tel:${s.phone!.replace(/[^\d+]/g, "")}`; }} className={`${ACT} px-4`}>전화</button>
        <button type="button" onClick={() => out(routeUrl(s))} className={`${ACT} px-4`}>길찾기</button>
        <button type="button" onClick={() => out(placeUrl(s))} className={ACT}>카카오맵에서 보기</button>
      </div>
    </div>
  );
}
