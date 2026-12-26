import COMMON from "./gear.json";
import PHOTOS from "./photos.json";
import type { BandId, GearBand, GearCommon, GearItem, GearProduct, Level } from "./types";

/**
 * 러닝 복장·용품 자료 읽기 (2026-12-26)
 * 자료는 수집기(ddaiga-pipeline, pipeline/gear/export.py)가 쓴다 — 손으로 고치지 않는다. 계약은 gear.contract.json, 검사는 npm run check:gear.
 * 품목 파일은 필요한 것만 그때 읽는다(전부 합쳐 5MB 가까이라 화면마다 다 싣지 않는다).
 */
const G = COMMON as unknown as GearCommon & { files: Record<string, number>; counts: Record<string, Record<"all" | BandId, number>> };
const SHOTS = PHOTOS as Record<string, { src: string; w: number; h: number; checkedAt: string }>;

export const BANDS: GearBand[] = G.bands;
export const LEVEL_KO = G.levels;
export const PER_PAGE = 24;

/** 상품이 하나도 없는 품목(반사 조끼)은 화면에 내지 않는다 */
export const ITEMS: GearItem[] = G.items.filter((i) => G.counts[i.id]?.all);
const ITEM = new Map(ITEMS.map((i) => [i.id, i]));

/** 부위 주소. 이름은 품목 사전의 부위 이름 그대로 */
const PART_SLUG: Record<string, string> = { "상체": "upper-body", "하체": "lower-body", "머리·목": "head-neck", "손·팔": "hands-arms", "발": "feet", "소품": "accessories" };
export const PARTS = Object.keys(PART_SLUG).map((name) => ({ name, slug: PART_SLUG[name], items: ITEMS.filter((i) => i.part === name) }));
export type Part = (typeof PARTS)[number];

export const itemSlug = (id: string) => id.replaceAll("_", "-");
export const itemPath = (id: string) => `/gear/${itemSlug(id)}`;
export const partOf = (slug: string) => PARTS.find((p) => p.slug === slug);
export const itemOf = (slug: string) => ITEM.get(slug.replaceAll("-", "_"));
export const bandOf = (v: string | string[] | undefined) => BANDS.find((b) => b.id === v);
export const itemName = (id: string) => ITEM.get(id)?.nameKo ?? "";
/** 좁은 자리(자리 표시 그림)용 — 괄호 설명을 뺀 이름 */
export const itemShort = (id: string) => itemName(id).replace(/\(.*\)/, "");

export const countOf = (items: GearItem[], band?: BandId) => items.reduce((n, i) => n + G.counts[i.id][band ?? "all"], 0);
export const levelOf = (itemId: string, band?: BandId): Level | undefined => (band ? G.outfit[itemId]?.[band] : undefined);
/** 화면에 나오는 상품 수 */
export const GEAR_COUNT = ITEMS.reduce((n, i) => n + G.counts[i.id].all, 0);
export const photoOf = (id: string) => SHOTS[id];

async function rowsOf(itemId: string): Promise<GearProduct[]> {
  const files = Array.from({ length: G.files[itemId] ?? 0 }, (_, n) => (n ? `${itemId}-${n + 1}` : itemId));
  const packs = await Promise.all(files.map((f) => import(`./products/${f}.json`)));
  return packs.flatMap((m) => m.default as GearProduct[]);
}

/** 사진 있는 상품 → 판매순 순위가 있는 상품(순위대로) → 살 수 있는 상품 → 자료 순서 */
function byShown(a: GearProduct, b: GearProduct) {
  return Number(!!b.photo) - Number(!!a.photo) || (a.listRank ?? Infinity) - (b.listRank ?? Infinity) || Number(a.onSaleKr === false) - Number(b.onSaleKr === false);
}

export async function productsOf(items: GearItem[], band?: BandId): Promise<GearProduct[]> {
  const rows = (await Promise.all(items.map((i) => rowsOf(i.id)))).flat();
  return rows.filter((p) => !band || p.tempBands.includes(band)).sort(byShown);
}

export async function productOf(itemId: string, id: string) {
  return (await rowsOf(itemId)).find((p) => p.id === id);
}

const RANK: Record<string, number> = { need: 0, nice: 1 };
/** 그 기온의 옷차림 표 순서 — 꼭 필요함 → 있으면 좋음 → 표에 없지만 상품이 있는 품목. 기온과 상관없는 품목은 뺀다 */
export function outfitItems(items: GearItem[], band: BandId) {
  return items
    .filter((i) => i.temp && G.counts[i.id][band])
    .map((i) => ({ item: i, level: levelOf(i.id, band) }))
    .sort((a, b) => (RANK[a.level ?? ""] ?? 2) - (RANK[b.level ?? ""] ?? 2));
}
/** 기온과 상관없이 쓰는 품목(양말·선글라스·벨트 등) */
export const anyTempItems = (items: GearItem[], band?: BandId) => items.filter((i) => !i.temp && G.counts[i.id][band ?? "all"]);

/** 10~15도 · 16도 이상 · -2도 이하 · 모든 기온 */
export function tempText(p: GearProduct) {
  if (p.tempBands.length === BANDS.length) return "모든 기온";
  const { tempMinC: lo, tempMaxC: hi } = p;
  if (lo === undefined || hi === undefined) return p.tempBands.map((b) => BANDS.find((x) => x.id === b)!.label).join(" · ");
  if (lo === "open") return p.tempBands.length === 1 ? BANDS.find((b) => b.id === p.tempBands[0])!.label : `${hi}도 이하`;
  return hi === "open" ? `${lo}도 이상` : `${lo}~${hi}도`;
}

/** 이름으로 찾기만 하는 주소(상품 페이지가 아님) — 판매처 수에 세지 않는다 */
const isSearch = (url: string) => /^https:\/\/(kream\.co\.kr\/search|www\.coupang\.com\/np\/search|search\.danawa\.com)/.test(url);
export function sellersOf(p: GearProduct) {
  const links = p.buyLinks ?? [];
  return { shops: links.filter((l) => !isSearch(l.url)), searches: links.filter((l) => isSearch(l.url)) };
}

export const nameOf = (p: GearProduct) => p.nameKo ?? p.model;
export const priceOf = (p: GearProduct) => (p.listPriceKrw ? `${p.listPriceKrw.toLocaleString("ko-KR")}원` : undefined);
export type { BandId, GearBand, GearItem, GearProduct, Level } from "./types";
