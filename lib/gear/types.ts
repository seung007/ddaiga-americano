/** 러닝 복장·용품 자료의 모양 — 칸 목록은 lib/gear/gear.contract.json, 검사는 scripts/check-gear.mjs (2026-12-26) */
export type BandId = "b16" | "b10" | "b4" | "bm1" | "bm7" | "bmx";
export type Level = "need" | "nice";

export type GearProduct = {
  id: string;
  brand: string;
  model: string;
  nameKo?: string;
  itemId: string;
  part?: string;
  gender?: "m" | "w" | "u";
  tempBands: BandId[];
  /** 숫자(도) 또는 끝이 없으면 "open". 구간이 떨어져 있으면 칸이 없다 */
  tempMinC?: number | "open";
  tempMaxC?: number | "open";
  tempBasis?: string;
  listPriceKrw?: number;
  tags?: string[];
  material?: string;
  photo?: string;
  buyLinks?: { label: string; url: string; isOfficial: boolean }[];
  officialUrl?: string;
  onSaleKr?: boolean;
  firstSeen?: string;
  listed?: boolean;
  listRank?: number;
};

export type GearItem = { id: string; nameKo: string; part: string; layer?: string; temp: boolean };
export type GearBand = { id: BandId; label: string; minC: number | null; maxC: number | null; seasons: string[] };

export type GearCommon = {
  updated: string;
  bands: GearBand[];
  seasons: { id: string; nameKo: string; minC: number | null; maxC: number | null }[];
  levels: Record<Level, string>;
  items: GearItem[];
  outfit: Record<string, Partial<Record<BandId, Level>>>;
};
