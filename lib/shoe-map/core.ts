/**
 * Shoe Map 규칙 — 거르기 · 영업 시간 붙이기 · 가까운 순 · 쪽 나누기 (2026-12-24)
 *
 * 화면(components/shoe-map)과 떨어진 순수 함수만 둔다. 검사: scripts/check-shoe-map.mjs (가짜 응답).
 * 검사기가 jiti 로 바로 읽으므로 import 는 상대 경로만 쓴다.
 *
 * ⚠️ 카카오 장소 검색 응답(이름·주소·좌표·전화·분류)은 저장할 수 없다(카카오 개발자 포럼 답변, 운영자 확인).
 *    Place 와 MapStore 는 화면이 떠 있는 동안의 메모리에만 둔다. 서버 · localStorage · 쿠키 · GA · 로그로 보내지 않는다.
 *    저장소의 stores.json 은 공공 자료와 회사 공식 안내에서 온 값이라 카카오 응답이 아니다.
 */

export type LatLng = { lat: number; lng: number };
export type Bounds = { south: number; west: number; north: number; east: number };
export type View = { center: LatLng; radius: number; bounds: Bounds };

/** lib/shoe-map/stores.json 의 한 줄 */
export type StoreRow = {
  n: number;
  brand: string;
  /** 화면용으로 다듬은 이름. 완전하지 않다(파일 _주의) — 카카오 이름이 있으면 그쪽 */
  name: string;
  registeredName: string;
  address: string;
  lat?: number;
  lng?: number;
  hours?: string;
  hoursSource?: string;
  hoursAsOf?: string;
  closed?: string;
  closedSource?: string;
  phone?: string;
  phoneSource?: string;
  source: string;
  needsCheck?: boolean;
};

/** 브라우저로 보내는 칸만 추린 줄 */
export type SavedRow = Pick<StoreRow, "n" | "brand" | "address" | "lat" | "lng" | "hours" | "hoursAsOf" | "closed" | "phone"> & {
  name: string;
  /** 아디다스 오리지널스처럼 실시간 검색에서는 빼는 줄 — 영업 시간을 다른 매장에 붙이지 않는다 */
  skipHours?: boolean;
};

/** 카카오 장소 검색 결과 한 곳(쓰는 칸만). 메모리에만 둔다 */
export type Place = {
  id: string;
  place_name: string;
  category_name: string;
  phone: string;
  address_name: string;
  road_address_name: string;
  x: string;
  y: string;
  place_url: string;
};

export type MapStore = {
  key: string;
  brand: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  /** 「10:30~20:00 (2026년 3월 기준)」 */
  hours?: string;
  closed?: string;
  placeUrl?: string;
};

export const SEOUL: LatLng = { lat: 37.5665, lng: 126.978 };
export const PAGE_SIZE = 10;
/** 영업 시간을 붙일 때 두 좌표가 이 거리 안이어야 한다 */
export const SAME_PLACE_M = 75;

// ── 이름 27개 ───────────────────────────────────────────────

export type Name = {
  id: string;
  kind: "brand" | "shop";
  /** 카카오에 보내는 검색어. 대부분 한 개 */
  terms: string[];
  /** 매장 이름에 이 글자가 있어야 한다(소문자. 띄어쓰기를 뺀 것과 안 뺀 것 둘 다 본다) */
  match: RegExp;
  /** 이름이 흔해 다른 가게가 섞이는 것 — 분류가 신발·옷·운동 용품일 때만 받는다 */
  strict?: RegExp;
};

const WEAR = /신발|의류|패션|스포츠용품|스포츠웨어|아웃도어/;
const SHOES_OR_SPORTS = /신발|스포츠/;

/**
 * 온 · SOW 는 이름이 짧다. 카카오 실제 응답을 못 본 채 정한 규칙이다(개발 환경에서 카카오가 막혀 있었다) —
 * 배포 화면에서 빠지거나 섞이는 곳이 보이면 여기 한 줄만 고친다.
 */
export const NAMES: Name[] = [
  { id: "나이키", kind: "brand", terms: ["나이키"], match: /나이키|nike/ },
  { id: "아디다스", kind: "brand", terms: ["아디다스"], match: /아디다스|adidas/ },
  { id: "뉴발란스", kind: "brand", terms: ["뉴발란스"], match: /뉴발란스|newbalance/ },
  { id: "아식스", kind: "brand", terms: ["아식스"], match: /아식스|asics/ },
  { id: "푸마", kind: "brand", terms: ["푸마"], match: /푸마|puma/, strict: WEAR },
  { id: "미즈노", kind: "brand", terms: ["미즈노"], match: /미즈노|mizuno/ },
  { id: "호카", kind: "brand", terms: ["호카"], match: /호카|hoka/, strict: WEAR },
  { id: "살로몬", kind: "brand", terms: ["살로몬"], match: /살로몬|salomon/ },
  { id: "써코니", kind: "brand", terms: ["써코니"], match: /써코니|saucony/ },
  { id: "브룩스", kind: "brand", terms: ["브룩스"], match: /브룩스|brooks/, strict: WEAR },
  // 「온러닝 …」 「On 스토어 …」 또는 「온 한남」처럼 한 글자 뒤를 띄운 이름. 「온 유어 마크」는 따로 있다
  { id: "온", kind: "brand", terms: ["온러닝", "On 스토어"], match: /^(온|on) ?(러닝|running|스토어|store)|^(온|on)( (?!유어|your)|$)/, strict: SHOES_OR_SPORTS },
  { id: "데카트론", kind: "brand", terms: ["데카트론"], match: /데카트론|decathlon/ },
  { id: "ABC마트", kind: "shop", terms: ["ABC마트"], match: /abc-?마트|abc-?mart|에이비씨마트/ },
  { id: "슈마커", kind: "shop", terms: ["슈마커"], match: /슈마커|shoemarker/ },
  { id: "폴더", kind: "shop", terms: ["폴더"], match: /^(폴더|folder)/, strict: WEAR },
  { id: "무신사 킥스", kind: "shop", terms: ["무신사 킥스"], match: /무신사킥스|musinsakicks/ },
  { id: "무신사 런", kind: "shop", terms: ["무신사 런"], match: /무신사런|musinsarun/ },
  { id: "굿러너컴퍼니", kind: "shop", terms: ["굿러너컴퍼니"], match: /굿러너|goodrunner/ },
  { id: "플릿러너", kind: "shop", terms: ["플릿러너"], match: /플릿러너|fleetrunner/ },
  { id: "레이스먼트", kind: "shop", terms: ["레이스먼트"], match: /레이스먼트|racement/ },
  { id: "온유어마크", kind: "shop", terms: ["온유어마크"], match: /온유어마크|onyourmark/ },
  { id: "러너스클럽", kind: "shop", terms: ["러너스클럽"], match: /러너스클럽|runnersclub/, strict: WEAR },
  { id: "월터워커", kind: "shop", terms: ["월터워커"], match: /월터워커|walterwalker/ },
  { id: "SOW", kind: "shop", terms: ["SOW"], match: /^sow(?![a-z])/, strict: WEAR },
  { id: "37디그리스", kind: "shop", terms: ["37디그리스"], match: /37디그리스|37degrees/ },
  { id: "마브서울", kind: "shop", terms: ["마브서울"], match: /마브서울|mavseoul/ },
  { id: "아웃오브올", kind: "shop", terms: ["아웃오브올"], match: /아웃오브올|outofall/ },
];
export const ALL = "전체";
export const nameOf = (id: string) => NAMES.find((n) => n.id === id);

// ── 거르기 ──────────────────────────────────────────────────

/** 이름에 있으면 뺀다. 브룩스브라더스부터는 이름만 같은 다른 가게로 실제 본 것(운영자) */
const NAME_OUT =
  /골프|golf|키즈|kids|수선|세탁|창고|물류|본사|사무실|사무소|오리지널|originals|오니츠카|onitsuka|스윔|swim|수영|라푸마|lafuma|브룩스브라더스|brooksbrothers|브룩스피자|호카상점|소코니|스키|대여|렌탈/;
const CATEGORY_OUT = /골프|키즈|아동|유아|수선|세탁|물류|창고|제조업|기업|수영|스키|대여|렌탈/;
/** 브랜드 이름을 쓴 음식점·꽃집. 모아 파는 곳은 커피를 함께 파는 데가 있어 분류만으로 빼지 않는다 */
const BRAND_CATEGORY_OUT = /음식점|카페|꽃/;

const squeeze = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** 이 검색어로 받은 한 곳을 보여 줄지 */
export function keepPlace(name: Name, p: Place): boolean {
  if (!/^서울/.test(p.road_address_name || p.address_name)) return false;
  const raw = p.place_name.trim().toLowerCase();
  const tight = squeeze(p.place_name);
  if (NAME_OUT.test(tight)) return false;
  // 온 · SOW 는 띄어쓰기가 뜻을 가르므로 원래 글자로만 본다
  if (!(name.match.test(raw) || (!name.match.source.startsWith("^") && name.match.test(tight)))) return false;
  const cat = p.category_name ?? "";
  if (CATEGORY_OUT.test(cat)) return false;
  if (name.kind === "brand" && BRAND_CATEGORY_OUT.test(cat)) return false;
  if (name.strict && !name.strict.test(cat)) return false;
  return Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)) && !!p.x && !!p.y;
}

// ── 거리 ────────────────────────────────────────────────────

export function distanceM(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const s =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(s));
}

export const distanceText = (m: number) => (m < 995 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);

// ── 영업 시간 붙이기 ─────────────────────────────────────────

/** 「서울 강남구 도곡로 401」 · 「서울특별시 강남구 도곡로 401 7층」 → 「강남구 도곡로 401」. 도로명이 없으면 null */
export function roadKey(address: string): string | null {
  const gu = address.match(/(?:^|\s)([가-힣]+구)(?=\s)/)?.[1];
  const m = address.match(/(?:^|\s)([^\s]+(?:로|길))\s*(지하)?\s*(\d+(?:-\d+)?)(?![\d가-힣]*길)/);
  return gu && m ? `${gu} ${m[1]} ${m[2] ?? ""}${m[3]}` : null;
}

/** 파일의 brand 는 「월터워커 · 시다스」처럼 둘을 적은 줄이 있다 */
export const rowBrand = (b: string) => b.split(" · ")[0];

export function hoursText(r: Pick<StoreRow, "hours" | "hoursAsOf">): string | undefined {
  if (!r.hours) return undefined;
  const h = r.hours.replace(/(\d)\s*-\s*(\d)/g, "$1~$2");
  const m = r.hoursAsOf?.match(/^(\d{4})-(\d{2})/);
  return m ? `${h} (${m[1]}년 ${Number(m[2])}월 기준)` : h;
}

/**
 * 카카오 매장 목록에 파일의 영업 시간 · 휴무일을 붙인다.
 * 브랜드 + 도로명 + 건물번호가 같고, 파일에 좌표가 있으면 75m 안일 때만. 어느 쪽이든 후보가 둘 이상이면 붙이지 않는다
 * (같은 건물에 같은 브랜드 매장이 둘이면 어느 쪽 시간인지 알 수 없다).
 */
export function attachHours(stores: MapStore[], rows: SavedRow[]): MapStore[] {
  const byKey = new Map<string, SavedRow[]>();
  for (const r of rows) {
    const k = roadKey(r.address);
    if (!k || r.skipHours) continue;
    const id = `${rowBrand(r.brand)}|${k}`;
    byKey.set(id, [...(byKey.get(id) ?? []), r]);
  }
  const picked = stores.map((s) => {
    const k = roadKey(s.address);
    const c = (k ? (byKey.get(`${s.brand}|${k}`) ?? []) : []).filter(
      (r) => r.lat == null || r.lng == null || distanceM(s, { lat: r.lat, lng: r.lng }) <= SAME_PLACE_M,
    );
    return c.length === 1 ? c[0] : undefined;
  });
  const claims = new Map<SavedRow, number>();
  for (const r of picked) if (r) claims.set(r, (claims.get(r) ?? 0) + 1);
  return stores.map((s, i) => {
    const r = picked[i];
    if (!r || claims.get(r) !== 1) return s;
    return { ...s, hours: hoursText(r), closed: r.closed, phone: s.phone ?? r.phone };
  });
}

export function toStore(name: Name, p: Place): MapStore {
  return {
    key: p.id,
    brand: name.id,
    name: p.place_name,
    address: p.road_address_name || p.address_name,
    lat: Number(p.y),
    lng: Number(p.x),
    phone: p.phone || undefined,
    placeUrl: /^https?:\/\/place\.map\.kakao\.com\//.test(p.place_url) ? p.place_url.replace(/^http:/, "https:") : undefined,
  };
}

// ── 예비 목록 ───────────────────────────────────────────────

/**
 * 파일의 name 에는 「노량진점」처럼 브랜드가 빠졌거나 「업종은 행사 대행으로 등록됨」처럼 메모가 들어간 줄이 있다.
 * 브랜드 글자가 없으면 등록된 이름, 그것도 없으면 브랜드를 앞에 붙인다. 브랜드만 있는 이름은 구를 붙여 서로 갈리게 한다.
 */
export function savedName(r: Pick<StoreRow, "brand" | "name" | "registeredName" | "address">): string {
  const brand = rowBrand(r.brand);
  const m = nameOf(brand)?.match;
  const has = (s: string) => !!m && (m.test(s.toLowerCase()) || m.test(squeeze(s)));
  const first = (s: string) => s.split(" / ")[0].trim();
  const base = (has(r.name) ? first(r.name) : has(r.registeredName) ? first(r.registeredName) : `${brand} ${first(r.name)}`).replace(/^무신사무신사/, "무신사 ");
  const gu = r.address.match(/([가-힣]+구)\s/)?.[1];
  return base === brand && gu ? `${brand} (${gu})` : base;
}

export function slimRows(rows: StoreRow[]): SavedRow[] {
  return rows.map((r) => ({
    n: r.n,
    brand: rowBrand(r.brand),
    name: savedName(r),
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    hours: r.hours,
    hoursAsOf: r.hoursAsOf,
    closed: r.closed,
    phone: r.phone,
    ...(NAME_OUT.test(squeeze(`${r.name}${r.registeredName}`)) ? { skipHours: true } : {}),
  }));
}

/** 카카오가 안 될 때 보여 줄 목록 — 좌표가 있는 줄만 */
export function savedStores(rows: SavedRow[]): MapStore[] {
  return rows.flatMap((r) =>
    r.lat == null || r.lng == null
      ? []
      : [{ key: `s${r.n}`, brand: r.brand, name: r.name, address: r.address, lat: r.lat, lng: r.lng, phone: r.phone, hours: hoursText(r), closed: r.closed }],
  );
}

// ── 화면에 보일 목록 ─────────────────────────────────────────

export type Listed = MapStore & { distance: number };

/** 지도에 보이는 범위 안의 매장을 기준점에서 가까운 순으로. 번호 = 이 배열의 자리 + 1 */
export function listNear(stores: MapStore[], bounds: Bounds, origin: LatLng): Listed[] {
  return stores
    .filter((s) => s.lat >= bounds.south && s.lat <= bounds.north && s.lng >= bounds.west && s.lng <= bounds.east)
    .map((s) => ({ ...s, distance: distanceM(origin, s) }))
    .sort((a, b) => a.distance - b.distance || a.key.localeCompare(b.key));
}

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));
export const pageOf = (index: number) => Math.floor(index / PAGE_SIZE) + 1;
/** 쪽 번호는 다섯 개까지 — 지금 쪽이 가운데 오게 */
export function pageWindow(page: number, pages: number): number[] {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  return Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
}

// ── 바깥으로 나가는 주소 ──────────────────────────────────────

const linkName = (s: string) => encodeURIComponent(s.replace(/,/g, " "));
export const routeUrl = (s: MapStore) => `https://map.kakao.com/link/to/${linkName(s.name)},${s.lat},${s.lng}`;
/** place_url 이 없는 예비 목록은 이름과 좌표로 연다 */
export const placeUrl = (s: MapStore) => s.placeUrl ?? `https://map.kakao.com/link/map/${linkName(s.name)},${s.lat},${s.lng}`;
